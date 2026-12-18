"""Stable error codes and user-facing messages for worker results."""

from __future__ import annotations

from typing import Any

INVALID_INPUT = "INVALID_INPUT"
UNSUPPORTED_FORMAT = "UNSUPPORTED_FORMAT"
LIMIT_EXCEEDED = "LIMIT_EXCEEDED"
PASSWORD_REQUIRED = "PASSWORD_REQUIRED"
WRONG_PASSWORD = "WRONG_PASSWORD"
NO_IMPROVEMENT = "NO_IMPROVEMENT"
PROCESSING_FAILED = "PROCESSING_FAILED"

ERROR_CODES: frozenset[str] = frozenset(
    {
        INVALID_INPUT,
        UNSUPPORTED_FORMAT,
        LIMIT_EXCEEDED,
        PASSWORD_REQUIRED,
        WRONG_PASSWORD,
        NO_IMPROVEMENT,
        PROCESSING_FAILED,
    }
)

DEFAULT_MESSAGES_FA: dict[str, str] = {
    INVALID_INPUT: "فایل ورودی معتبر نیست.",
    UNSUPPORTED_FORMAT: "این فرمت پشتیبانی نمی‌شود.",
    LIMIT_EXCEEDED: "محدودیت پردازش بیش از حد مجاز است.",
    PASSWORD_REQUIRED: "این فایل رمز دارد؛ لطفاً رمز را وارد کنید.",
    WRONG_PASSWORD: "رمز واردشده درست نیست.",
    NO_IMPROVEMENT: "خروجی بهتر از فایل ورودی نیست؛ فایل جدیدی ساخته نشد.",
    PROCESSING_FAILED: "پردازش فایل با خطا روبه‌رو شد.",
}


class WorkerError(Exception):
    """An expected worker failure with a stable code and Persian message."""

    def __init__(
        self,
        code: str,
        message_fa: str | None = None,
        details: dict[str, Any] | None = None,
    ) -> None:
        if code not in ERROR_CODES:
            code = PROCESSING_FAILED
        self.code = code
        self.message_fa = message_fa or DEFAULT_MESSAGES_FA[code]
        self.details: dict[str, Any] = details or {}
        super().__init__(self.message_fa)
