#!/usr/bin/env python3
"""Compare direct and blockwise online-softmax weighted sums on CPU."""

import argparse
import json
import math


def parse_values(text: str) -> list[float]:
    try:
        values = [float(item.strip()) for item in text.split(",")]
    except ValueError as error:
        raise argparse.ArgumentTypeError(str(error)) from error
    if not values or not all(math.isfinite(value) for value in values):
        raise argparse.ArgumentTypeError("values must be a non-empty list of finite numbers")
    return values


def direct(scores: list[float], values: list[float]) -> float:
    maximum = max(scores)
    weights = [math.exp(score - maximum) for score in scores]
    return sum(weight * value for weight, value in zip(weights, values)) / sum(weights)


def online(scores: list[float], values: list[float], block_size: int) -> float:
    maximum = -math.inf
    denominator = 0.0
    numerator = 0.0
    for start in range(0, len(scores), block_size):
        score_block = scores[start : start + block_size]
        value_block = values[start : start + block_size]
        block_maximum = max(score_block)
        next_maximum = max(maximum, block_maximum)
        old_scale = math.exp(maximum - next_maximum) if denominator else 0.0
        block_scale = math.exp(block_maximum - next_maximum)
        denominator = (
            denominator * old_scale
            + sum(math.exp(score - block_maximum) for score in score_block) * block_scale
        )
        numerator = (
            numerator * old_scale
            + sum(
                math.exp(score - block_maximum) * value
                for score, value in zip(score_block, value_block)
            )
            * block_scale
        )
        maximum = next_maximum
    return numerator / denominator


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--scores", type=parse_values, default=parse_values("1,2,-1,3"))
    parser.add_argument("--values", type=parse_values, default=parse_values("10,20,5,7"))
    parser.add_argument("--block-size", type=int, default=2)
    parser.add_argument("--tolerance", type=float, default=1e-12)
    args = parser.parse_args()
    if len(args.scores) != len(args.values):
        parser.error("--scores and --values must have the same number of elements")
    if args.block_size < 1:
        parser.error("--block-size must be positive")
    if not math.isfinite(args.tolerance) or args.tolerance < 0:
        parser.error("--tolerance must be finite and non-negative")

    reference = direct(args.scores, args.values)
    tiled = online(args.scores, args.values, args.block_size)
    error = abs(reference - tiled)
    print(
        json.dumps(
            {
                "scores": args.scores,
                "values": args.values,
                "block_size": args.block_size,
                "direct_result": reference,
                "online_result": tiled,
                "absolute_error": error,
                "passes_tolerance": error <= args.tolerance,
                "scope": "scalar CPU reference; not a GPU kernel or benchmark",
            },
            indent=2,
        )
    )
    if error > args.tolerance:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
