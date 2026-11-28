#!/usr/bin/env python3
"""Trace synthetic top-k expert dispatch and weighted combine on CPU."""

import argparse
import json
import math
from typing import Union


def parse_float_rows(text: str) -> list[list[float]]:
    try:
        rows = [[float(value.strip()) for value in row.split(",")] for row in text.split(";")]
    except ValueError as error:
        raise argparse.ArgumentTypeError(str(error)) from error
    if not rows or any(not row for row in rows):
        raise argparse.ArgumentTypeError("provide non-empty semicolon-separated rows")
    if any(not math.isfinite(value) for row in rows for value in row):
        raise argparse.ArgumentTypeError("all values must be finite")
    return rows


def parse_expert_rows(text: str) -> list[list[int]]:
    try:
        rows = [[int(value.strip()) for value in row.split(",")] for row in text.split(";")]
    except ValueError as error:
        raise argparse.ArgumentTypeError("expert ids must be integers") from error
    if not rows or any(not row for row in rows):
        raise argparse.ArgumentTypeError("provide non-empty semicolon-separated rows")
    return rows


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--inputs", type=parse_float_rows, default=parse_float_rows("1;2;3"))
    parser.add_argument("--routes", type=parse_expert_rows, default=parse_expert_rows("0,1;1,2;0,2"))
    parser.add_argument("--gates", type=parse_float_rows, default=parse_float_rows("0.75,0.25;0.6,0.4;0.2,0.8"))
    parser.add_argument("--experts", type=int, default=3)
    args = parser.parse_args()
    token_count = len(args.inputs)
    if args.experts < 1 or len(args.routes) != token_count or len(args.gates) != token_count:
        parser.error("experts must be positive; inputs, routes, and gates need equal token counts")
    widths = {len(row) for row in args.routes}
    if len(widths) != 1 or any(len(route) != len(gate) for route, gate in zip(args.routes, args.gates)):
        parser.error("each token needs matching, fixed-width route and gate rows")
    for route, gate in zip(args.routes, args.gates):
        if len(set(route)) != len(route) or any(expert < 0 or expert >= args.experts for expert in route):
            parser.error("expert ids must be unique within a token and in [0, experts)")
        if any(weight < 0 for weight in gate) or not math.isclose(sum(gate), 1.0, abs_tol=1e-9):
            parser.error("gate weights must be non-negative and sum to 1 for each token")

    dispatch: list[list[dict[str, Union[float, int]]]] = [[] for _ in range(args.experts)]
    for token_id, (value_row, route) in enumerate(zip(args.inputs, args.routes)):
        if len(value_row) != 1:
            parser.error("this scalar demonstration expects one input value per token")
        for expert in route:
            dispatch[expert].append({"token_id": token_id, "value": value_row[0]})

    # A deliberately simple expert function makes routing effects inspectable.
    expert_results: list[dict[int, float]] = []
    for expert, assignments in enumerate(dispatch):
        expert_results.append(
            {item["token_id"]: (expert + 1) * float(item["value"]) for item in assignments}
        )
    outputs = []
    for token_id, route in enumerate(args.routes):
        outputs.append(
            sum(
                gate * expert_results[expert][token_id]
                for expert, gate in zip(route, args.gates[token_id])
            )
        )
    print(
        json.dumps(
            {
                "expert_assignment_counts": [len(items) for items in dispatch],
                "dispatch": dispatch,
                "combined_outputs": outputs,
                "scope": "synthetic scalar experts; no distributed communication or performance claim",
            },
            indent=2,
        )
    )


if __name__ == "__main__":
    main()
