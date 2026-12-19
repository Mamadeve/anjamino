#!/usr/bin/env python3
"""Generate CATALOG 1/7..7/7 chunks for Astra (Arena paste protocol).

Source: miniapp/catalog.json (id, category, surface; omitted surface = worker).
input + bot tool id are joined by id from tgcloud/lib/catalog.js, the gateway
mirror aligned to catalog.json (same 552 ids/order). Row format, one per line:
  id|category|input|surface|bot
bot '-' = no bot engine (honest Mini-App-only / excluded / secure-local).
"""
import collections, json, pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
OUT = pathlib.Path(__file__).resolve().parent
CAT = {"Image tools":"image","PDF tools":"pdf","Data tools":"data",
 "Developer tools":"developer","Text tools":"text","Design tools":"design",
 "File tools":"file","Utilities":"utilities","Business tools":"business",
 "Social media tools":"social","Privacy & security":"security","Media tools":"media"}
EXPECTED = {"image":88,"pdf":63,"data":25,"developer":91,"text":61,"design":33,
 "file":12,"utilities":79,"business":23,"social":17,"security":20,"media":40}

catalog = json.loads((ROOT/"miniapp/catalog.json").read_text(encoding="utf-8"))
tools = catalog["tools"]
assert catalog["total"] == len(tools) == 552, len(tools)
assert len({t["id"] for t in tools}) == 552, "duplicate ids"

mirror = {}
for line in (ROOT/"tgcloud/lib/catalog.js").read_text(encoding="utf-8").splitlines():
    line = line.strip().rstrip(",")
    if line.startswith('["'):
        row = json.loads(line)
        mirror[row[0]] = row  # id, categoryFa, inputKind, botToolId, titleEn, status
assert len(mirror) == 552, len(mirror)
assert [t["id"] for t in tools] == list(mirror), "catalog/mirror order mismatch"

rows = []
for t in tools:
    m = mirror[t["id"]]
    assert m[4] == t["title"] and m[1] == t["categoryFa"], t["id"]
    rows.append("|".join([t["id"], CAT[t["category"]], m[2],
                          t.get("surface", "worker"), m[3] or "-"]))

cats = collections.Counter(r.split("|")[1] for r in rows)
assert dict(cats) == EXPECTED, cats
sizes = [79]*6 + [78]
assert sum(sizes) == 552
pos = 0
for i, n in enumerate(sizes, 1):
    chunk = rows[pos:pos+n]; pos += n
    header = (f"CATALOG {i}/7 ({n} tools, running total {pos}/552)\n"
              "Format: id|category|input|surface|bot  (bot '-' = no bot engine)\n")
    (OUT/f"catalog-{i}-of-7.txt").write_text(header + "\n".join(chunk) + "\n", encoding="utf-8")
    print(f"catalog-{i}-of-7.txt rows={n} running={pos}")

surf = collections.Counter(r.split("|")[3] for r in rows)
inp = collections.Counter(r.split("|")[2] for r in rows)
bot = sum(1 for r in rows if not r.endswith("|-"))
print("categories", dict(cats)); print("surface", dict(surf))
print("input", dict(inp)); print(f"bot mapped={bot} unmapped={552-bot} total=552 OK")
