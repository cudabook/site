#!/usr/bin/env python3
"""Check RMSNorm forward/backward on CPU or a registered PyTorch device backend."""

import argparse
import importlib
import json
import math


BACKENDS = ("cpu", "cuda", "npu", "mlu", "tpu", "xpu")
PLUGIN_MODULES = {"npu": "torch_npu", "mlu": "torch_mlu"}


def resolve_device(torch, backend: str, index: int):
    if backend == "cpu":
        return torch.device("cpu")

    if backend in PLUGIN_MODULES:
        try:
            importlib.import_module(PLUGIN_MODULES[backend])
        except ModuleNotFoundError as error:
            if error.name == PLUGIN_MODULES[backend]:
                raise RuntimeError(
                    f"{backend} backend requires the matching "
                    f"{PLUGIN_MODULES[backend]} package and vendor runtime"
                ) from error
            raise

    if backend == "tpu":
        return torch.device("tpu")

    device_api = getattr(torch, backend, None)
    if device_api is None or not hasattr(device_api, "is_available"):
        raise RuntimeError(f"this PyTorch build does not expose the {backend} device API")
    if not device_api.is_available():
        raise RuntimeError(f"the {backend} backend is unavailable in this environment")
    return torch.device(f"{backend}:{index}")


def rmsnorm(torch, value, weight, epsilon: float):
    mean_square = torch.mean(value * value, dim=-1, keepdim=True)
    return value * torch.rsqrt(mean_square + epsilon) * weight


def error_metrics(torch, actual, expected, denominator_floor: float) -> dict:
    difference = (actual - expected).abs()
    relative = difference / expected.abs().clamp_min(denominator_floor)
    return {
        "max_absolute_error": difference.max().item(),
        "max_relative_error": relative.max().item(),
    }


def run_case(torch, device, width: int, strided: bool, seed: int, epsilon: float,
             atol: float, rtol: float, mark_step=None) -> dict:
    generator = torch.Generator(device="cpu").manual_seed(seed + width)
    columns = width * 2 if strided else width
    host_base = torch.randn((4, columns), generator=generator, dtype=torch.float32)
    host_value = host_base[:, ::2] if strided else host_base
    device_value = host_base.to(device)
    if strided:
        device_value = device_value[:, ::2]

    host_value.requires_grad_(True)
    device_value.requires_grad_(True)
    host_weight = torch.ones(width, dtype=torch.float32, requires_grad=True)
    device_weight = torch.ones(width, dtype=torch.float32, device=device, requires_grad=True)

    expected = rmsnorm(torch, host_value, host_weight, epsilon)
    actual = rmsnorm(torch, device_value, device_weight, epsilon)
    expected.square().mean().backward()
    actual.square().mean().backward()
    if mark_step is not None:
        mark_step()

    actual_cpu = actual.detach().cpu()
    input_gradient_cpu = device_value.grad.detach().cpu()
    weight_gradient_cpu = device_weight.grad.detach().cpu()
    torch.testing.assert_close(actual_cpu, expected.detach(), atol=atol, rtol=rtol)
    torch.testing.assert_close(input_gradient_cpu, host_value.grad, atol=atol, rtol=rtol)
    torch.testing.assert_close(weight_gradient_cpu, host_weight.grad, atol=atol, rtol=rtol)

    if not bool(torch.isfinite(actual_cpu).all()):
        raise AssertionError("forward result contains NaN or infinity")
    if not bool(torch.isfinite(input_gradient_cpu).all()):
        raise AssertionError("input gradient contains NaN or infinity")

    return {
        "shape": [4, width],
        "host_input_strided": strided,
        "device_input_contiguous": device_value.is_contiguous(),
        "output_errors": error_metrics(torch, actual_cpu, expected.detach(), atol),
        "input_gradient_errors": error_metrics(torch, input_gradient_cpu, host_value.grad, atol),
        "weight_gradient_errors": error_metrics(torch, weight_gradient_cpu, host_weight.grad, atol),
    }


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--backend", choices=BACKENDS, default="cpu")
    parser.add_argument(
        "--device-index",
        type=int,
        default=0,
        help="device index for cuda/npu/mlu/xpu; TPU selection is managed by TorchTPU",
    )
    parser.add_argument("--seed", type=int, default=2026)
    parser.add_argument("--epsilon", type=float, default=1e-6)
    parser.add_argument("--atol", type=float, default=1e-5)
    parser.add_argument("--rtol", type=float, default=1e-4)
    args = parser.parse_args()
    if args.device_index < 0:
        parser.error("--device-index must be non-negative")
    if args.backend == "tpu" and args.device_index != 0:
        parser.error("TPU device selection is managed by TorchTPU; --device-index is not used")
    if (
        not math.isfinite(args.epsilon)
        or not math.isfinite(args.atol)
        or not math.isfinite(args.rtol)
        or args.epsilon <= 0
        or args.atol <= 0
        or args.rtol < 0
    ):
        parser.error("epsilon and atol must be positive; rtol must be non-negative")

    try:
        import torch
    except ModuleNotFoundError as error:
        if error.name == "torch":
            parser.error("PyTorch is required; install the version matched to the target backend")
        raise

    device = resolve_device(torch, args.backend, args.device_index)
    cases = [
        run_case(torch, device, 128, False, args.seed, args.epsilon, args.atol, args.rtol),
        run_case(torch, device, 37, True, args.seed, args.epsilon, args.atol, args.rtol),
    ]
    result = {
        "status": "correctness-smoke-passed",
        "scope": "Framework dispatch and RMSNorm correctness only; not a native-kernel or performance claim.",
        "backend": args.backend,
        "device": str(device),
        "torch_version": torch.__version__,
        "cuda_build": torch.version.cuda,
        "hip_build": getattr(torch.version, "hip", None),
        "dtype": "float32",
        "epsilon": args.epsilon,
        "atol": args.atol,
        "rtol": args.rtol,
        "cases": cases,
    }
    print(json.dumps(result, indent=2))


if __name__ == "__main__":
    main()
