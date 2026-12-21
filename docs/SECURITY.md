# Security
- Secrets only in secure vault / chmod-600 locked files; never repo/chat/memory.
- Membership gate @mamadeve on all bot paths incl. inline; bridge validates
  Telegram initData server-side; handoff tokens user-bound, 24h expiry.
- Uploads: validate type/size/dimensions/pages/duration; ZIP traversal/bomb
  guards; never execute uploaded code/macros/HTML; temp files deleted.
- Secure-local tools (passwords/keys/TOTP) never leave device; guidance only in bot.
- Secret scan before release: tracked files + history filenames; rotate any
  credential ever committed (none found in v1.0.0-beta.1 audit; one false
  positive: SSH key generator label in miniapp/files-studio.js).
- Report issues privately to owner; do not open public issues with secrets.
