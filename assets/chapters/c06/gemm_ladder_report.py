#!/usr/bin/env python3
"""Summarize measured CUDA GEMM ladder samples without inventing timings."""

import argparse
import json
import math
import statistics
from pathlib import Path

STAGES = (
    "naive",
    "register_tiling",
    "shared_memory",
    "double_buffer",
    "vectorized",
    "cluster",
)
ENVIRONMENT_FIELDS = ("gpu", "driver", "cuda", "compiler", "profiler")
RESOURCE_FIELDS = (
    "registers_per_thread",
    "shared_memory_bytes_per_cta",
    "spill_bytes",
    "dram_bytes",
)


def is_finite_number(value: object) -> bool:
    return not isinstance(value, bool) and isinstance(value, (int, float)) and math.isfinite(value)


def template() -> dict:
    return {
        "schemaVersion": 1,
        "environment": {field: "FILL_FROM_TARGET_SYSTEM" for field in ENVIRONMENT_FIELDS},
        "workload": {
            "M": 1024,
            "N": 1024,
            "K": 1024,
            "dtype": "fp32",
            "peak_tflops": None,
            "timing_boundary": "FILL_IN; keep identical across all six stages",
        },
        "stages": [
            {
                "name": name,
                "samples_ms": [],
                "correctness_passed": False,
                "attribution": "FILL_WITH_EVIDENCE; distinguish hypothesis from measured evidence",
                "resources": {
                    "registers_per_thread": None,
                    "shared_memory_bytes_per_cta": None,
                    "spill_bytes": None,
                    "dram_bytes": None,
                },
            }
            for name in STAGES
        ],
    }


def require(condition: bool, message: str) -> None:
    if not condition:
        raise ValueError(message)


def validate(report: object) -> tuple[dict, list[dict]]:
    require(isinstance(report, dict), "root must be a JSON object")
    require(report.get("schemaVersion") == 1, "schemaVersion must be 1")
    environment = report.get("environment")
    require(isinstance(environment, dict), "environment must be an object")
    for field in ENVIRONMENT_FIELDS:
        require(
            isinstance(environment.get(field), str) and environment[field].strip(),
            f"environment.{field} must identify the tested system",
        )

    workload = report.get("workload")
    require(isinstance(workload, dict), "workload must be an object")
    for dim in ("M", "N", "K"):
        require(type(workload.get(dim)) is int and workload[dim] > 0, f"workload.{dim} must be a positive integer")
    require(isinstance(workload.get("dtype"), str) and workload["dtype"].strip(), "workload.dtype is required")
    require(
        isinstance(workload.get("timing_boundary"), str) and workload["timing_boundary"].strip(),
        "workload.timing_boundary is required",
    )
    peak = workload.get("peak_tflops")
    require(peak is None or (is_finite_number(peak) and peak > 0), "peak_tflops must be null or positive")

    stages = report.get("stages")
    require(isinstance(stages, list) and len(stages) == len(STAGES), "stages must contain exactly six entries")
    by_name = {}
    for stage in stages:
        require(isinstance(stage, dict), "each stage must be an object")
        name = stage.get("name")
        require(name in STAGES and name not in by_name, f"unexpected or duplicate stage name: {name}")
        require(type(stage.get("correctness_passed")) is bool, f"{name}: correctness_passed must be boolean")
        require(
            isinstance(stage.get("attribution"), str) and stage["attribution"].strip(),
            f"{name}: provide an attribution or explicitly state what remains unknown",
        )
        samples = stage.get("samples_ms")
        require(isinstance(samples, list) and len(samples) >= 3, f"{name}: provide at least three measured samples_ms")
        require(
            all(is_finite_number(value) and value > 0 for value in samples),
            f"{name}: sample times must be finite positive milliseconds",
        )
        resources = stage.get("resources")
        require(isinstance(resources, dict), f"{name}: resources must be an object")
        for field in RESOURCE_FIELDS:
            value = resources.get(field)
            require(
                value is None
                or (
                    is_finite_number(value)
                    and value >= 0
                    and (field == "dram_bytes" or type(value) is int)
                ),
                f"{name}: resources.{field} must be null or a non-negative "
                + ("number" if field == "dram_bytes" else "integer"),
            )
        by_name[name] = stage
    require(set(by_name) == set(STAGES), "all six named stages are required")
    return workload, [by_name[name] for name in STAGES]


def render(report: dict, workload: dict, stages: list[dict]) -> str:
    m, n, k = (workload[key] for key in ("M", "N", "K"))
    flops = 2 * m * n * k
    medians = [statistics.median(stage["samples_ms"]) for stage in stages]
    lines = [
        f"# GEMM ladder results: {m} × {n} × {k}, {workload['dtype']}",
        "",
        f"- Device: {report['environment']['gpu']}",
        f"- Driver / CUDA / compiler / profiler: {report['environment']['driver']} / {report['environment']['cuda']} / {report['environment']['compiler']} / {report['environment']['profiler']}",
        f"- Timing boundary: {workload['timing_boundary']}",
        f"- Work: {flops:,} FLOPs (2MNK; state any extra epilogue work separately)",
        "- Values below summarize user-supplied samples; this tool does not run kernels or certify that samples are comparable.",
        "",
        "| Stage | Correctness | Samples | Median (ms) | Speedup vs naive | Change vs prior | Effective TFLOP/s | % of stated peak |",
        "|---|---:|---:|---:|---:|---:|---:|---:|",
    ]
    for index, (stage, median_ms) in enumerate(zip(stages, medians)):
        speedup = medians[0] / median_ms
        change = "—" if index == 0 else f"{(medians[index - 1] - median_ms) / medians[index - 1] * 100:.2f}%"
        tflops = flops / (median_ms * 1e9)
        peak = workload.get("peak_tflops")
        peak_text = f"{tflops / peak * 100:.2f}%" if peak else "—"
        lines.append(
            f"| {stage['name']} | {'pass' if stage['correctness_passed'] else '**FAIL**'} "
            f"| {len(stage['samples_ms'])} | {median_ms:.6f} | {speedup:.3f}× "
            f"| {change} | {tflops:.4f} | {peak_text} |"
        )
    lines.extend(["", "## Attribution notes", ""])
    for stage in stages:
        lines.append(f"- **{stage['name']}** — {stage['attribution']}")
    lines.extend(
        [
            "",
            "## Resource and traffic observations",
            "",
            "| Stage | Registers/thread | Shared memory/CTA (bytes) | Spill (bytes) | DRAM bytes |",
            "|---|---:|---:|---:|---:|",
        ]
    )
    for stage in stages:
        resources = stage["resources"]
        values = [resources.get(field) for field in RESOURCE_FIELDS]
        formatted = [f"{value:,}" if value is not None else "not measured" for value in values]
        lines.append(f"| {stage['name']} | " + " | ".join(formatted) + " |")
    lines.extend(
        [
            "",
            "## Interpretation boundary",
            "",
            "Median time is computed from the supplied samples. Speedup and percent change are arithmetic comparisons, not causal explanations. A stage that fails correctness is not an accepted optimization even if its timing is lower. Confirm identical inputs, warmup, synchronization, output boundary, clock/power policy, and contention before comparing stages. Peak percentage is meaningful only when the stated peak matches the device, dtype, math mode, and FLOP-count convention.",
            "",
        ]
    )
    return "\n".join(lines)


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--template", action="store_true", help="print a blank six-stage JSON input template")
    parser.add_argument("--input", type=Path, help="JSON file containing target-device measured samples")
    parser.add_argument("--output", type=Path, help="write the Markdown report to this path")
    args = parser.parse_args()
    if args.template:
        print(json.dumps(template(), indent=2))
        return
    if args.input is None:
        parser.error("provide --input or --template")

    report = json.loads(args.input.read_text(encoding="utf-8"))
    workload, stages = validate(report)
    markdown = render(report, workload, stages)
    if args.output:
        args.output.write_text(markdown, encoding="utf-8")
    else:
        print(markdown)


if __name__ == "__main__":
    main()
