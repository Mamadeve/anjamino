# Testing
```bash
PYTHONPATH=src python3 -m unittest discover -s tests -v
worker/.venv/bin/python -m pytest worker-pack1/tests -q
for f in tgcloud/schema.js tgcloud/lib/*.js tgcloud/handlers/*.js tgcloud/endpoints/*.js miniapp/*.js; do node --check "$f"; done
for f in astra-rebuild/extracted/*.cjs; do node --check "$f"; done
```
Audit: `audit/` jsdom render-all (552 fa+en). Rule: test every button
end-to-end with real files before announcing live; builder syntax check alone
does not prove generated modules — execute builders and check outputs.
