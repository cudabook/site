#!/usr/bin/env python3
"""Calculate a tensor element's storage and byte offset from size and stride."""

import argparse
import json


def parse_ints(text: str) -> list[int]:
    try:
        values = [int(item.strip()) for item in text.split(",")]
    except ValueError as error:
        raise argparse.ArgumentTypeError(str(error)) from error
    if not values:
        raise argparse.ArgumentTypeError("provide at least one integer")
    return values


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--shape", type=parse_ints, default=parse_ints("3,2"))
    parser.add_argument("--strides", type=parse_ints, default=parse_ints("1,3"))
    parser.add_argument("--index", type=parse_ints, default=parse_ints("2,1"))
    parser.add_argument("--storage-offset", type=int, default=0)
    parser.add_argument("--element-bytes", type=int, default=4)
    args = parser.parse_args()
    if not (len(args.shape) == len(args.strides) == len(args.index)):
        parser.error("shape, strides, and index must have equal rank")
    if any(size < 0 for size in args.shape) or any(stride < 0 for stride in args.strides):
        parser.error("this demonstration accepts only non-negative sizes and strides")
    if any(index < 0 or index >= size for index, size in zip(args.index, args.shape)):
        parser.error("index is outside the logical shape")
    if args.storage_offset < 0 or args.element_bytes <= 0:
        parser.error("storage offset must be non-negative and element size positive")

    element_offset = args.storage_offset + sum(
        index * stride for index, stride in zip(args.index, args.strides)
    )
    print(
        json.dumps(
            {
                "shape": args.shape,
                "strides_in_elements": args.strides,
                "index": args.index,
                "element_offset": element_offset,
                "byte_offset_from_storage_start": element_offset * args.element_bytes,
                "scope": "address arithmetic only; does not validate backing-storage capacity",
            },
            indent=2,
        )
    )


if __name__ == "__main__":
    main()
