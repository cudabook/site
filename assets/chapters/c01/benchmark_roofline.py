#!/usr/bin/env python3
"""Reproducible PyTorch CUDA microbenchmarks for a vector add and dense GEMM.

The reported byte counts are algorithmic estimates, not DRAM counter values.
Run on an otherwise idle GPU and retain the complete JSON output.
"""

from __future__ import annotations

import argparse
import json
import math
import statistics
import sys
import time
from typing import Callable

def load_torch():
    try:
        import torch
    except ImportError as error:
        raise RuntimeError(
            "PyTorch is required to run benchmarks; --help works without installing it."
        ) from error
    return torch


def percentile_nearest_rank(samples: list[float], percentile: float) -> float:
    ordered = sorted(samples)
    index = max(0, math.ceil(percentile * len(ordered)) - 1)
    return ordered[index]


def measure_events(
    operation: Callable[[], None],
    warmup: int,
    repeats: int,
    iterations: int,
) -> dict[str, object]:
    torch = load_torch()
    for _ in range(warmup):
        operation()
    torch.cuda.synchronize()

    start = torch.cuda.Event(enable_timing=True)
    stop = torch.cuda.Event(enable_timing=True)
    samples_ms = []
    for _ in range(repeats):
        start.record()
        for _ in range(iterations):
            operation()
        stop.record()
        stop.synchronize()
        samples_ms.append(start.elapsed_time(stop) / iterations)

    sample_means_ms = samples_ms
    median_ms = statistics.median(sample_means_ms)
    sample_stddev_ms = statistics.stdev(sample_means_ms) if len(sample_means_ms) > 1 else None
    return {
        "timer": "CUDA Event on the current stream; repeated eager submissions",
        "sample_unit": "mean device time per call within one batch; not per-call tail latency",
        "iterations_per_sample": iterations,
        "batch_mean_samples_ms": sample_means_ms,
        "median_batch_mean_ms": median_ms,
        "p95_batch_mean_ms_nearest_rank": percentile_nearest_rank(sample_means_ms, 0.95),
        "stdev_batch_mean_ms": sample_stddev_ms,
        "coefficient_of_variation": (
            sample_stddev_ms / median_ms if sample_stddev_ms is not None and median_ms > 0 else None
        ),
        "min_batch_mean_ms": min(sample_means_ms),
        "max_batch_mean_ms": max(sample_means_ms),
    }


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--n", type=int, default=1 << 20, help="Vector length")
    parser.add_argument("--m", type=int, default=1024, help="GEMM M dimension")
    parser.add_argument("--k", type=int, default=1024, help="GEMM K dimension")
    parser.add_argument("--n-out", type=int, default=1024, help="GEMM N dimension")
    parser.add_argument("--dtype", choices=("fp32", "fp16", "bf16"), default="fp32")
    parser.add_argument("--warmup", type=int, default=10)
    parser.add_argument("--repeats", type=int, default=25)
    parser.add_argument("--iterations", type=int, default=50)
    parser.add_argument("--seed", type=int, default=2026)
    parser.add_argument("--output", default="-", help="JSON path, or '-' for stdout")
    args = parser.parse_args()

    try:
        torch = load_torch()
    except RuntimeError as error:
        parser.error(str(error))

    if not torch.cuda.is_available():
        parser.error("CUDA is unavailable; this script requires a CUDA-enabled PyTorch build and GPU")
    if min(args.n, args.m, args.k, args.n_out, args.repeats, args.iterations) <= 0:
        parser.error("dimensions, repeats, and iterations must be positive")
    if args.warmup < 0:
        parser.error("--warmup must be non-negative")
    dtypes = {
        "fp32": torch.float32,
        "fp16": torch.float16,
        "bf16": torch.bfloat16,
    }
    if args.dtype == "bf16" and not torch.cuda.is_bf16_supported():
        parser.error("the selected CUDA device does not report BF16 support")

    dtype = dtypes[args.dtype]
    device = torch.device("cuda", torch.cuda.current_device())
    properties = torch.cuda.get_device_properties(device)
    torch.manual_seed(args.seed)
    torch.cuda.manual_seed_all(args.seed)
    element_bytes = torch.empty((), dtype=dtype).element_size()

    vector_a = torch.randn(args.n, device=device, dtype=dtype)
    vector_b = torch.randn_like(vector_a)
    vector_out = torch.empty_like(vector_a)
    vector_operation = lambda: torch.add(vector_a, vector_b, out=vector_out)
    vector_operation()
    vector_reference = vector_a.float() + vector_b.float()
    vector_tolerance = {"fp32": (1e-5, 1e-6), "fp16": (1e-2, 1e-2), "bf16": (3e-2, 3e-2)}[args.dtype]
    torch.testing.assert_close(
        vector_out.float(),
        vector_reference,
        rtol=vector_tolerance[0],
        atol=vector_tolerance[1],
    )
    vector_timing = measure_events(vector_operation, args.warmup, args.repeats, args.iterations)
    vector_bytes = 3 * args.n * element_bytes
    vector_seconds = float(vector_timing["median_ms"]) / 1000
    vector_timing.update(
        {
            "algorithmic_flops_per_call": args.n,
            "algorithmic_bytes_per_call": vector_bytes,
            "arithmetic_intensity_flop_per_byte": args.n / vector_bytes,
            "effective_gflop_per_s": args.n / vector_seconds / 1e9,
            "effective_gb_per_s_decimal": vector_bytes / vector_seconds / 1e9,
        }
    )

    matrix_a = torch.randn((args.m, args.k), device=device, dtype=dtype)
    matrix_b = torch.randn((args.k, args.n_out), device=device, dtype=dtype)
    matrix_out = torch.empty((args.m, args.n_out), device=device, dtype=dtype)
    matrix_operation = lambda: torch.mm(matrix_a, matrix_b, out=matrix_out)
    matrix_operation()
    matrix_reference = matrix_a.float() @ matrix_b.float()
    torch.testing.assert_close(
        matrix_out.float(),
        matrix_reference,
        rtol=vector_tolerance[0],
        atol=vector_tolerance[1],
    )
    matrix_timing = measure_events(matrix_operation, args.warmup, args.repeats, args.iterations)
    matrix_flops = 2 * args.m * args.n_out * args.k
    matrix_bytes = element_bytes * (
        args.m * args.k + args.k * args.n_out + args.m * args.n_out
    )
    matrix_seconds = float(matrix_timing["median_ms"]) / 1000
    matrix_timing.update(
        {
            "algorithmic_flops_per_call": matrix_flops,
            "algorithmic_bytes_per_call": matrix_bytes,
            "arithmetic_intensity_flop_per_byte": matrix_flops / matrix_bytes,
            "effective_tflop_per_s": matrix_flops / matrix_seconds / 1e12,
            "effective_gb_per_s_decimal": matrix_bytes / matrix_seconds / 1e9,
        }
    )

    report = {
        "measurement_kind": "PyTorch eager-call path measured with CUDA Events",
        "warning": (
            "Algorithmic bytes are not measured DRAM traffic. Cache reuse, physical transactions, "
            "launch gaps, clocks, and concurrent work can change observed performance."
        ),
        "environment": {
            "device": properties.name,
            "compute_capability": f"{properties.major}.{properties.minor}",
            "torch": torch.__version__,
            "torch_cuda": torch.version.cuda,
            "dtype": args.dtype,
            "warmup_calls_per_operation": args.warmup,
            "repeats": args.repeats,
            "iterations_per_sample": args.iterations,
            "seed": args.seed,
            "timestamp_unix": time.time(),
        },
        "vector_add": vector_timing,
        "gemm": {
            "shape": [args.m, args.k, args.n_out],
            **matrix_timing,
        },
    }
    output = json.dumps(report, indent=2, sort_keys=True)
    if args.output == "-":
        print(output)
    else:
        with open(args.output, "w", encoding="utf-8") as report_file:
            report_file.write(output)
            report_file.write("\n")
        print(f"Wrote {args.output}", file=sys.stderr)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
