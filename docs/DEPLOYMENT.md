# Deployment
> Maintenance ON: do not deploy/restart until owner says so.
## Gateway (Telegram Serverless / tgcloud)
- App id in project config; CLI helper in custom connector `custom.tgcloud-anjamino`.
- Manifest lists modules without `.js`; deploy with changed_sources +
  expected-revision; schema migrate-apply/status.
- New module: add to changed_sources AND runner load_sources or claim fails.
- Current deployed: rev48 (maintenance).
## Worker (VM)
- `worker/runner.py`, venv in `worker/.venv` (not in repo), watchdog cron 5min
  (currently disabled). ensure-worker.sh starts it. Never promise always-on.
## Mini App (Cloudflare Pages)
- Build catalog: `python3 miniapp/build_catalog.py`; deploy `miniapp/` to
  Pages project `anjamino` → https://anjamino.pages.dev/
- `_worker.js` proxies `/api/bridge` to gateway bridge endpoint.
## GitHub (pending owner choice public/private)
Suggested repo: `Mamadeve/anjamino`
```bash
git remote add origin https://github.com/Mamadeve/anjamino.git
git push -u origin main --tags
```
