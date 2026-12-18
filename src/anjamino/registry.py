from __future__ import annotations

from .models import Artifact, InputKind, ToolSpec


class ToolRegistry:
    def __init__(self) -> None:
        self._tools: dict[str, ToolSpec] = {}

    def register(self, spec: ToolSpec) -> ToolSpec:
        if spec.id in self._tools:
            raise ValueError(f"duplicate tool id: {spec.id}")
        self._tools[spec.id] = spec
        return spec

    def get(self, tool_id: str) -> ToolSpec:
        try:
            return self._tools[tool_id]
        except KeyError as exc:
            raise KeyError(f"unknown tool: {tool_id}") from exc

    def all(self) -> list[ToolSpec]:
        return sorted(self._tools.values(), key=lambda t: (t.category, t.id))

    def for_kind(self, kind: InputKind) -> list[ToolSpec]:
        exact = [t for t in self.all() if kind in t.inputs]
        generic = [
            t for t in self.all() if kind not in t.inputs and InputKind.FILE in t.inputs
        ]
        return exact + generic

    def search(self, query: str) -> list[ToolSpec]:
        q = query.strip().lower()
        if not q:
            return self.all()
        return [
            t
            for t in self.all()
            if q in t.id.lower()
            or q in t.title.lower()
            or q in t.title_fa
            or any(q in alias.lower() for alias in t.aliases)
        ]

    def run(self, tool_id: str, artifact: Artifact, params: dict | None = None) -> Artifact:
        spec = self.get(tool_id)
        if not spec.accepts(artifact.kind):
            raise ValueError(
                f"{tool_id} accepts {[k.value for k in spec.inputs]}, "
                f"got {artifact.kind.value}"
            )
        return spec.handler(artifact, params or {})
