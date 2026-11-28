#!/usr/bin/env python3
"""Model unique byte sectors touched by a warp-shaped set of lane accesses."""

import argparse
import json


def model_access(
    lanes: int,
    element_bytes: int,
    stride_elements: int,
    base_offset_bytes: int,
    sector_bytes: int,
    active_lanes: list[int] | None = None,
) -> dict:
    if type(lanes) is not int or lanes <= 0:
        raise ValueError("lanes must be a positive integer")
    if type(element_bytes) is not int or element_bytes <= 0:
        raise ValueError("element_bytes must be a positive integer")
    if type(stride_elements) is not int or stride_elements == 0:
        raise ValueError("stride_elements must be a non-zero integer")
    if type(base_offset_bytes) is not int or base_offset_bytes < 0:
        raise ValueError("base_offset_bytes must be a non-negative integer")
    if type(sector_bytes) is not int or sector_bytes <= 0:
        raise ValueError("sector_bytes must be a positive integer")
    lane_ids = list(range(lanes)) if active_lanes is None else active_lanes
    if not lane_ids or any(type(lane) is not int or not 0 <= lane < lanes for lane in lane_ids):
        raise ValueError("active_lanes must contain valid lane indices")
    if len(set(lane_ids)) != len(lane_ids):
        raise ValueError("active_lanes must not contain duplicates")

    addresses = {
        lane: base_offset_bytes + lane * stride_elements * element_bytes
        for lane in lane_ids
    }
    if any(address < 0 for address in addresses.values()):
        raise ValueError("an active lane address is negative")
    touched = set()
    for address in addresses.values():
        first = address // sector_bytes
        last = (address + element_bytes - 1) // sector_bytes
        touched.update(range(first, last + 1))

    logical_bytes = len(lane_ids) * element_bytes
    covered_bytes = len(touched) * sector_bytes
    return {
        "active_lanes": lane_ids,
        "byte_addresses": addresses,
        "logical_bytes": logical_bytes,
        "unique_sectors": len(touched),
        "sector_coverage_bytes": covered_bytes,
        "logical_byte_utilization": logical_bytes / covered_bytes,
        "sector_indices": sorted(touched),
        "scope": (
            "Address-coverage model only. Sector size is an explicit input; "
            "this is not a hardware transaction counter or DRAM-byte measurement."
        ),
    }


def parse_lanes(value: str | None, count: int) -> list[int] | None:
    if value is None:
        return None
    try:
        lanes = [int(item.strip()) for item in value.split(",") if item.strip()]
    except ValueError as error:
        raise argparse.ArgumentTypeError("active lanes must be comma-separated integers") from error
    if not lanes or any(lane < 0 or lane >= count for lane in lanes):
        raise argparse.ArgumentTypeError("active lane index is outside the configured lane count")
    if len(set(lanes)) != len(lanes):
        raise argparse.ArgumentTypeError("active lane indices must be unique")
    return lanes


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--lanes", type=int, default=32)
    parser.add_argument("--element-bytes", type=int, default=4)
    parser.add_argument("--stride-elements", type=int, default=1)
    parser.add_argument("--base-offset-bytes", type=int, default=0)
    parser.add_argument("--sector-bytes", type=int, default=32)
    parser.add_argument("--active-lanes", help="optional comma-separated lane indices")
    args = parser.parse_args()
    active_lanes = parse_lanes(args.active_lanes, args.lanes)
    try:
        result = model_access(
            args.lanes,
            args.element_bytes,
            args.stride_elements,
            args.base_offset_bytes,
            args.sector_bytes,
            active_lanes,
        )
    except ValueError as error:
        parser.error(str(error))
    print(json.dumps(result, indent=2))


if __name__ == "__main__":
    main()
