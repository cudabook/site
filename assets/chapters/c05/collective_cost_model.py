#!/usr/bin/env python3
"""Compare idealized ring and recursive-doubling AllReduce costs."""

import argparse
import json
import math
from fractions import Fraction


def estimate(
    ranks: int,
    payload_bytes: int,
    alpha_us: float,
    bandwidth_gbps: float,
) -> list[dict]:
    if type(ranks) is not int or ranks < 2:
        raise ValueError("ranks must be an integer >= 2")
    if type(payload_bytes) is not int or payload_bytes <= 0:
        raise ValueError("payload_bytes must be a positive integer")
    if (
        isinstance(alpha_us, bool)
        or not isinstance(alpha_us, (int, float))
        or not math.isfinite(alpha_us)
        or alpha_us < 0
    ):
        raise ValueError("alpha_us must be finite and non-negative")
    if (
        isinstance(bandwidth_gbps, bool)
        or not isinstance(bandwidth_gbps, (int, float))
        or not math.isfinite(bandwidth_gbps)
        or bandwidth_gbps <= 0
    ):
        raise ValueError("bandwidth_gbps must be finite and positive")
    if ranks & (ranks - 1):
        raise ValueError("recursive doubling requires a power-of-two rank count")

    ring_steps = 2 * (ranks - 1)
    ring_bytes = Fraction(2 * (ranks - 1), ranks) * payload_bytes
    tree_steps = ranks.bit_length() - 1
    tree_bytes = tree_steps * payload_bytes
    bytes_per_us = bandwidth_gbps * 1000.0
    return [
        {
            "algorithm_model": "ring_reduce_scatter_all_gather",
            "stages": ring_steps,
            "sent_bytes_per_rank": float(ring_bytes),
            "sent_bytes_per_rank_exact": (
                f"{ring_bytes.numerator}/{ring_bytes.denominator}"
            ),
            "latency_us": ring_steps * alpha_us,
            "transfer_us": float(ring_bytes) / bytes_per_us,
            "estimated_us": ring_steps * alpha_us + float(ring_bytes) / bytes_per_us,
            "formula": "2(P-1) alpha + [2(P-1)/P] S/B",
        },
        {
            "algorithm_model": "recursive_doubling_full_buffer",
            "stages": tree_steps,
            "sent_bytes_per_rank": tree_bytes,
            "latency_us": tree_steps * alpha_us,
            "transfer_us": tree_bytes / bytes_per_us,
            "estimated_us": tree_steps * alpha_us + tree_bytes / bytes_per_us,
            "formula": "log2(P) alpha + log2(P) S/B",
        },
    ]


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--ranks", type=int, required=True)
    parser.add_argument("--bytes", dest="payload_bytes", type=int, required=True)
    parser.add_argument("--alpha-us", type=float, required=True)
    parser.add_argument("--bandwidth-gbps", type=float, required=True)
    args = parser.parse_args()
    try:
        estimates = estimate(
            args.ranks, args.payload_bytes, args.alpha_us, args.bandwidth_gbps
        )
    except ValueError as error:
        parser.error(str(error))
    print(json.dumps({
        "inputs": {
            "ranks": args.ranks,
            "payload_bytes_per_rank": args.payload_bytes,
            "alpha_us_per_stage": args.alpha_us,
            "effective_per_rank_send_bandwidth_GBps": args.bandwidth_gbps,
        },
        "scope": (
            "Analytical comparison only; assumes additive stage latency and a fixed "
            "per-rank send bandwidth. It is not NCCL algorithm selection, physical "
            "link traffic, or a benchmark."
        ),
        "models": estimates,
    }, indent=2))


if __name__ == "__main__":
    main()
