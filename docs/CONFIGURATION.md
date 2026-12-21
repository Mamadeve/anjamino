# Configuration (names only)
| Name | Where | Purpose |
|---|---|---|
| Bot token | locked `worker/.bot-token` (600), secure vault | Bot API + MTProto login |
| Worker secret | settings table + locked file | gateway↔worker auth |
| MTProto api_id/api_hash | locked credentials file (600) | large files ≤2GB |
| MTProto session | locked session file | Telethon login |
| tgcloud CLI token | secure vault | gateway deploy |
| Cloudflare account | owner login | Pages deploy |
| PUBLIC_ACCESS | miniapp flag | public guest testing vs Telegram-only |
| MODEL_API_ENABLED | design flag (dark) | dynamic model engine router |
| MAINTENANCE | tgcloud/lib/maintenance.js | maintenance reply mode |
Never commit values. `.gitignore` excludes tokens/secrets/sessions/venv/logs.
