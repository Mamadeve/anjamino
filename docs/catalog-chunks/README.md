# Catalog chunks for Astra (Arena paste protocol)

Paste `catalog-1-of-7.txt` … `catalog-7-of-7.txt` one message each, in order,
after the rebuild prompt. Astra must acknowledge each with the running total;
after 7/7 total = 552. If counts mismatch, stop — never invent tool IDs.
This also makes the pack resumable: if Arena hits its limit mid-way, continue
from the next chunk number on another account with the same prompt.

Row format: `id|category|input|surface|bot` (`bot` `-` = no bot engine).
Source: `miniapp/catalog.json` (id/category/surface, omitted surface =
worker); `input` + `bot` joined by id from the aligned gateway mirror
`tgcloud/lib/catalog.js`. Regenerate: `python3 docs/catalog-chunks/generate.py`

Verified 2026-12-19: 552 unique ids, chunk rows 79/79/79/79/79/79/78,
categories image 88, pdf 63, data 25, developer 91, text 61, design 33,
file 12, utilities 79, business 23, social 17, security 20, media 40.
Surface: worker 462, both 51, miniapp 15, excluded 13, secure-local 11.
Bot mapped 530, unmapped 22 (note: rebuild prompt §4 says 532/20 — actual
mirror count is 530/22; trust the chunks).
