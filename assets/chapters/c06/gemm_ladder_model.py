#!/usr/bin/env python3
"""Reproduce the chapter's idealized GEMM traffic ledger; no GPU is used."""

import argparse
import json
from fractions import Fraction


def build_ledger(m: int, n: int, k: int, element_bytes: int = 4) -> list[dict]:
    if any(type(value) is not int or value <= 0 for value in (m, n, k, element_bytes)):
        raise ValueError("M, N, K, and element_bytes must be positive integers")
    if m % 64 or n % 64:
        raise ValueError("M and N must be multiples of 64 for these idealized tile formulas")

    flops = 2 * m * n * k
    c_write_elements = m * n
    input_elements = {
        "naive": 2 * m * n * k,
        "register_2x2": m * n * k,
        "shared_32x32": 2 * m * n * k // 32,
        "double_buffer": 2 * m * n * k // 32,
        "vectorized": 2 * m * n * k // 32,
        "cluster_2x2_ideal": 2 * m * n * k // 64,
    }
    assumptions = {
        "naive": "Each output independently loads K elements from A and K from B.",
        "register_2x2": "Each 2x2 output group reuses two A and two B values per K.",
        "shared_32x32": "Each 32x32 CTA tile loads its A/B K tiles once.",
        "double_buffer": "Same logical loads as shared_32x32; buffering alone does not reduce bytes.",
        "vectorized": "Same logical loads as shared_32x32; vector width does not change elements.",
        "cluster_2x2_ideal": "Four CTAs ideally share A/B loads for a 64x64 output region.",
    }

    ledger = []
    for stage, loaded_elements in input_elements.items():
        total_bytes = (loaded_elements + c_write_elements) * element_bytes
        ai = Fraction(flops, total_bytes)
        ledger.append({
            "stage": stage,
            "input_load_elements": loaded_elements,
            "output_store_bytes": c_write_elements * element_bytes,
            "ideal_logical_bytes": total_bytes,
            "flops": flops,
            "arithmetic_intensity_fraction": f"{ai.numerator}/{ai.denominator}",
            "arithmetic_intensity_flop_per_byte": float(ai),
            "assumption": assumptions[stage],
        })
    return ledger


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--m", type=int, default=1024)
    parser.add_argument("--n", type=int, default=1024)
    parser.add_argument("--k", type=int, default=1024)
    parser.add_argument("--element-bytes", type=int, default=4)
    args = parser.parse_args()
    try:
        ledger = build_ledger(args.m, args.n, args.k, args.element_bytes)
    except ValueError as error:
        parser.error(str(error))
    print(json.dumps({
        "scope": "ideal algorithm-level logical loads plus one C write; not measured HBM/L2 traffic",
        "shape": {"M": args.m, "N": args.n, "K": args.k},
        "dtype_bytes": args.element_bytes,
        "stages": ledger,
    }, indent=2))


if __name__ == "__main__":
    main()
