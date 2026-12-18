from __future__ import annotations

from .models import InputKind, Surface, ToolSpec
from .registry import ToolRegistry
from .tools import developer, files, images, text

CHAT = (Surface.CHAT, Surface.INLINE)
CHAT_WORKER = (Surface.CHAT, Surface.WORKER)
TEXT = (InputKind.TEXT, InputKind.JSON, InputKind.URL)
ANY_FILE = (InputKind.FILE,)


def build_registry() -> ToolRegistry:
    registry = ToolRegistry()
    specs = [
        # Text
        ToolSpec("text.clean", "Clean text", "پاک‌سازی متن", "text", TEXT,
                 InputKind.TEXT, CHAT, text.clean, ("تمیز کردن متن",)),
        ToolSpec("text.dedupe_lines", "Remove duplicate lines", "حذف خط تکراری",
                 "text", TEXT, InputKind.TEXT, CHAT, text.dedupe_lines),
        ToolSpec("text.sort_lines", "Sort lines", "مرتب‌سازی خط‌ها", "text", TEXT,
                 InputKind.TEXT, CHAT, text.sort_lines),
        ToolSpec("text.extract", "Extract from text", "استخراج از متن", "text", TEXT,
                 InputKind.TEXT, CHAT, text.extract,
                 ("لینک", "ایمیل", "هشتگ", "منشن")),
        ToolSpec("text.case", "Convert case", "تبدیل حروف", "text", TEXT,
                 InputKind.TEXT, CHAT, text.convert_case,
                 ("camelCase", "snake_case", "kebab-case")),
        ToolSpec("text.slug", "Slug generator", "ساخت اسلاگ", "text", TEXT,
                 InputKind.TEXT, CHAT, text.slug),
        ToolSpec("text.word_count", "Word counter", "شمارش کلمه", "text", TEXT,
                 InputKind.TEXT, CHAT, text.word_count, ("تعداد کلمه",)),
        ToolSpec("text.find_replace", "Find and replace", "جستجو و جایگزینی",
                 "text", TEXT, InputKind.TEXT, CHAT, text.find_replace),
        # Developer
        ToolSpec("dev.json_format", "JSON formatter", "قالب‌بندی JSON", "developer",
                 (InputKind.JSON, InputKind.TEXT), InputKind.JSON, CHAT,
                 developer.json_format, ("json", "مینیفای")),
        ToolSpec("dev.json_validate", "JSON validator", "اعتبارسنجی JSON",
                 "developer", (InputKind.JSON, InputKind.TEXT), InputKind.TEXT,
                 CHAT, developer.json_validate),
        ToolSpec("dev.base64_encode", "Base64 encode", "رمزگذاری Base64",
                 "developer", TEXT + ANY_FILE, InputKind.TEXT, CHAT,
                 developer.base64_encode),
        ToolSpec("dev.base64_decode", "Base64 decode", "رمزگشایی Base64",
                 "developer", (InputKind.TEXT,), InputKind.TEXT, CHAT,
                 developer.base64_decode),
        ToolSpec("dev.url_encode", "URL encode", "رمزگذاری لینک", "developer",
                 TEXT, InputKind.TEXT, CHAT, developer.url_encode),
        ToolSpec("dev.url_decode", "URL decode", "رمزگشایی لینک", "developer",
                 TEXT, InputKind.TEXT, CHAT, developer.url_decode),
        ToolSpec("dev.url_clean", "Clean tracking URL", "پاک‌سازی لینک تبلیغاتی",
                 "developer", (InputKind.URL, InputKind.TEXT), InputKind.URL, CHAT,
                 developer.url_clean, ("utm", "حذف utm")),
        ToolSpec("dev.hash", "Hash generator", "ساخت هش", "developer",
                 TEXT + ANY_FILE, InputKind.TEXT, CHAT, developer.hash_text,
                 ("sha256", "checksum")),
        ToolSpec("dev.uuid", "UUID generator", "ساخت UUID", "developer",
                 (InputKind.NONE, InputKind.TEXT), InputKind.TEXT, CHAT,
                 developer.uuid_generate),
        ToolSpec("dev.jwt_decode", "JWT decoder", "رمزگشایی JWT", "developer",
                 (InputKind.TEXT,), InputKind.JSON, CHAT, developer.jwt_decode),
        ToolSpec("dev.timestamp", "Timestamp converter", "تبدیل تایم‌استمپ",
                 "developer", (InputKind.TEXT,), InputKind.TEXT, CHAT,
                 developer.timestamp_convert, ("epoch", "unix time")),
        # Files
        ToolSpec("file.inspect", "File inspector", "بررسی فایل", "files", ANY_FILE,
                 InputKind.TEXT, CHAT_WORKER, files.inspect_file,
                 ("اطلاعات فایل", "نوع فایل")),
        ToolSpec("file.hash", "File hash", "هش فایل", "files", ANY_FILE,
                 InputKind.TEXT, CHAT_WORKER, files.hash_file, ("checksum",)),
        ToolSpec("file.zip_create", "Create ZIP", "ساخت ZIP", "files", ANY_FILE,
                 InputKind.ARCHIVE, CHAT_WORKER, files.zip_create, ("زیپ",)),
        ToolSpec("file.zip_list", "List ZIP contents", "مشاهده داخل ZIP", "files",
                 (InputKind.ARCHIVE,), InputKind.TEXT, CHAT_WORKER, files.zip_list),
        ToolSpec("file.zip_extract", "Extract from ZIP", "استخراج از ZIP", "files",
                 (InputKind.ARCHIVE,), InputKind.FILE, CHAT_WORKER,
                 files.zip_extract, ("آنزیپ",)),
        ToolSpec("file.rename", "Rename file", "تغییر نام فایل", "files", ANY_FILE,
                 InputKind.FILE, CHAT, files.rename_file),
        # Images
        ToolSpec("image.inspect", "Image inspector", "بررسی عکس", "image",
                 (InputKind.IMAGE,), InputKind.TEXT, CHAT_WORKER,
                 images.inspect_image, ("اطلاعات عکس", "ابعاد عکس")),
        ToolSpec("image.convert", "Convert image", "تبدیل فرمت عکس", "image",
                 (InputKind.IMAGE,), InputKind.IMAGE, CHAT_WORKER,
                 images.convert_image, ("jpg", "png", "webp", "تبدیل عکس")),
        ToolSpec("image.resize", "Resize image", "تغییر اندازه عکس", "image",
                 (InputKind.IMAGE,), InputKind.IMAGE, CHAT_WORKER,
                 images.resize_image, ("ریسایز",)),
        ToolSpec("image.compress", "Compress image", "فشرده‌سازی عکس", "image",
                 (InputKind.IMAGE,), InputKind.IMAGE, CHAT_WORKER,
                 images.compress_image, ("کم کردن حجم عکس",)),
        ToolSpec("image.transform", "Transform image", "چرخش و افکت عکس", "image",
                 (InputKind.IMAGE,), InputKind.IMAGE, CHAT_WORKER,
                 images.transform_image, ("سیاه سفید", "چرخش عکس")),
        ToolSpec("image.strip_metadata", "Remove image metadata",
                 "حذف متادیتای عکس", "image", (InputKind.IMAGE,), InputKind.IMAGE,
                 CHAT_WORKER, images.strip_metadata, ("exif", "حذف لوکیشن عکس")),
    ]
    for spec in specs:
        registry.register(spec)
    return registry
