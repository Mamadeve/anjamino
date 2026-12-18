from __future__ import annotations

import argparse
import json
from pathlib import Path

from .catalog import build_registry
from .router import artifact_from_bytes, artifact_from_text


def main() -> None:
    parser = argparse.ArgumentParser(prog="anjamino")
    sub = parser.add_subparsers(dest="command", required=True)
    sub.add_parser("list")
    suggest = sub.add_parser("suggest")
    suggest.add_argument("path")
    run = sub.add_parser("run")
    run.add_argument("tool_id")
    run.add_argument("text")
    run.add_argument("--params", default="{}")
    args = parser.parse_args()

    registry = build_registry()
    if args.command == "list":
        for tool in registry.all():
            print(f"{tool.id:28} {tool.title_fa} / {tool.title}")
    elif args.command == "suggest":
        path = Path(args.path)
        artifact = artifact_from_bytes(path.read_bytes(), path.name)
        print(f"detected: {artifact.kind.value}")
        for tool in registry.for_kind(artifact.kind):
            print(f"- {tool.id}: {tool.title_fa}")
    elif args.command == "run":
        artifact = artifact_from_text(args.text)
        result = registry.run(args.tool_id, artifact, json.loads(args.params))
        print(result.data if isinstance(result.data, str) else f"<{len(result.data)} bytes>")


if __name__ == "__main__":
    main()
