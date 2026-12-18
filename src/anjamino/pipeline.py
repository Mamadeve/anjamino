from __future__ import annotations

from .models import Artifact, PipelineStep
from .registry import ToolRegistry


def run_pipeline(
    registry: ToolRegistry, artifact: Artifact, steps: list[PipelineStep]
) -> Artifact:
    """Run registered tools in sequence; each output feeds the next step."""
    current = artifact
    for step in steps:
        current = registry.run(step.tool_id, current, step.params)
    return current
