# Mini App audit (jsdom)
- `render-all.cjs`: renders all 552 catalog tools via primary studio (fa), checks handled/crash/empty/duplicate ids/unnamed buttons/bad text, clicks up to 6 safe buttons/tool.
- `deep.cjs`: English render of all 552, fresh-render button-effect pass (max 8/tool), real app-shell route pass for all 552.
Needs `jsdom` resolvable by Node (e.g. `NODE_PATH=/tmp/anj-audit/node_modules`). Canvas/audio/media are stubbed; file-upload flows and visual layout are NOT covered — cloud-browser/phone checks still needed.
