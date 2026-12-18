from __future__ import annotations

from dataclasses import dataclass, field
from enum import Enum
from typing import Any, Callable


class InputKind(str, Enum):
    TEXT = "text"
    JSON = "json"
    URL = "url"
    IMAGE = "image"
    PDF = "pdf"
    AUDIO = "audio"
    VIDEO = "video"
    ARCHIVE = "archive"
    DATA = "data"
    FILE = "file"
    NONE = "none"


class Surface(str, Enum):
    CHAT = "chat"
    MINI_APP = "mini_app"
    INLINE = "inline"
    WORKER = "worker"


@dataclass(frozen=True)
class Artifact:
    """One unit flowing through tools and pipelines."""

    kind: InputKind
    data: Any
    filename: str | None = None
    metadata: dict[str, Any] = field(default_factory=dict)


@dataclass(frozen=True)
class ToolSpec:
    id: str
    title: str
    title_fa: str
    category: str
    inputs: tuple[InputKind, ...]
    output: InputKind
    surfaces: tuple[Surface, ...]
    handler: Callable[[Artifact, dict[str, Any]], Artifact]
    aliases: tuple[str, ...] = ()
    description: str = ""

    def accepts(self, kind: InputKind) -> bool:
        return kind in self.inputs or InputKind.FILE in self.inputs


@dataclass(frozen=True)
class PipelineStep:
    tool_id: str
    params: dict[str, Any] = field(default_factory=dict)
