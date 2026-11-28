#!/usr/bin/env python3
"""Show symmetric integer quantization, clipping, and dequantization error."""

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


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--values", type=parse_values, default=parse_values("-1.10,0.62,2.10"))
    parser.add_argument("--scale", type=float, default=0.25)
    parser.add_argument("--qmin", type=int, default=-8)
    parser.add_argument("--qmax", type=int, default=7)
    args = parser.parse_args()
    if not math.isfinite(args.scale) or args.scale <= 0:
        parser.error("--scale must be finite and positive")
    if args.qmin >= args.qmax:
        parser.error("--qmin must be less than --qmax")

    encoded = []
    saturated = []
    for value in args.values:
        rounded = round(value / args.scale)  # Python's round uses ties-to-even.
        saturated.append(rounded < args.qmin or rounded > args.qmax)
        encoded.append(max(args.qmin, min(args.qmax, rounded)))
    dequantized = [args.scale * code for code in encoded]
    errors = [decoded - original for decoded, original in zip(dequantized, args.values)]
    print(
        json.dumps(
            {
                "values": args.values,
                "scale": args.scale,
                "integer_range": [args.qmin, args.qmax],
                "rounding": "nearest, ties-to-even",
                "codes": encoded,
                "dequantized": dequantized,
                "errors": errors,
                "max_absolute_error": max(abs(error) for error in errors),
                "saturated_count": sum(saturated),
                "scope": "symmetric integer reference; not an FP8/FP4 encoder",
            },
            indent=2,
        )
    )


if __name__ == "__main__":
    main()
