---
license: mit
viewer: false
---

# `quran-md` — MCP Server & CLI Plugin

An installable `npm` / `npx` plugin that grounds AI agents (Claude Desktop, Cursor, Windsurf, etc.) in the canonical, cross-sectarian **`quran.md`** knowledge base (`bravesigma/quran-md-data`).

## Usage

### 1. As an MCP Server
Add to your MCP client config:
```json
{
  "mcpServers": {
    "quran-md": {
      "command": "npx",
      "args": ["-y", "quran-md", "mcp"]
    }
  }
}
```

### 2. As a CLI
```bash
npx quran-md init       # Download root quran.md manifest
npx quran-md 6:74       # Fetch canonical JSON for Surah 6, Ayah 74
npx quran-md verify 36:5   # Live-verify every stored citation for a verse (exit 1 on any FAIL)
```


## v0.3.5 — Al-Mizan reaches al-An'am

Dataset-driven update (2026-12-07, session 10): Al-Mizan filled its al-An'am gap —
surah 6 range 74–90 ingested from eshia book 12016 vol 7 pp.165–267 (span located
by a 6:74→6:91 anchor bracket walk; vol 6 of the same book was proven to be
Baqarah 2:120–242 by deterministic host-text identification — the earlier
locator's vol-6 return was a cross-reference bisect boundary, not a surah head).
`list_coverage` now reports **al-mizan 17/17 for surah 6** — all 17 target verses
bracketed-anchored, zero merged flags (cleanest full-range extraction after
al-Mulk). Surah-6 asserts added: ayyashi 11 with the honest anchor-ceiling gap
[80,81,83,86,87,88] asserted as deepEqual, and kenz 0 with the honest work-scope
comment (the hosted 1407 print covers surahs 1–4 only). 9/9 tests PASS.

## v0.3.4 — Al-Mizan reaches Al-Fatihah

The dataset extended the Al-Mizan ingestion to surah 1 (2026-12-05): 7 more units,
so Al-Fatihah is now the first surah where **all six works** carry units (Tabari,
Ibn Kathir, Qurtubi, Majma', Qummi 5/7 with the documented 1:2/1:5 honest gaps, and
Al-Mizan 7/7 — the Ismailian print titles the section "سورة الحمد", vol 1 pp.
15–42, 3/7 bracketed-anchored + 4 merged-segment flags). `list_coverage` coverage
asserts extended accordingly; 9/9 tests PASS.

## v0.3.3 — Al-Mizan in the manifest

The dataset moved `tafsir_al_mizan` from `exclude_until_resolved` to
`use_with_notice` (2026-12-05): the Arabic original was ingested as a third Imami
witness under a jurisdiction-limited public-domain analysis (US public domain via
no-restoration; protected in Iran until 2031). The `sources` tool now reports the
new state; the English translation (`tafsir_al_mizan_translation_en`) stays
`exclude_entirely`. Test updated accordingly; 9/9 PASS.

## v0.3.0 — verify_quote: anti-hallucination as a tool

`verify_quote` (MCP tool) / `verify <surah:ayah>` (CLI) re-verifies every stored
commentary unit for a verse against the **same contract the dataset build enforces**
(`verify.py` G1/G2): `quote_ar` must be a verbatim substring of its cited substrate
file, and the substrate file's sha256 must still match the ingest-time stamp.
Per-unit PASS/FAIL verdicts; CLI exits 1 on any FAIL so it can gate CI or agent
pipelines. This turns the dataset's anti-fabrication guarantee into a live check any
agent can run before citing a passage.

## v0.2.0 — Phase 7 tools

| Tool | What it returns | Grounding |
|---|---|---|
| `get_verse` | canonical verse record | provenance block on every response |
| `compare_traditions` | Sunni/Imami side-by-side + positions[] + data_flags | consensus_level per claim; verification states |
| `get_roots` | word-level morphology (form/lemma/root/POS) + lexical edges | corpus-verified (Quranic Arabic Corpus v0.4, sha256) |
| `get_xrefs` | cross-reference edges (lexical IDF-weighted; exegetical citation edges) | relations from closed set; `review_status` exposed — 'queue' = NOT human-approved |
| `get_commentary` | tafsir commentary units (verbatim quote_ar + sha256) | Imami note when units pending (Al-Mizan license-blocked) |
| `audit_hadith` | isnad/matn audits per criteria set (never one score) | ghayb rule + 'ard 'ala al-Quran shared test; `unresolved` is a valid result |
| `list_coverage` | ingested surahs/verses, per-source unit counts, per-source honest gaps | call before citing an unconfirmed verse |
| `verify_quote` | per-unit PASS/FAIL: quote verbatim in sha256-pinned substrate + stamp match | same contract as dataset verify.py G1/G2 |
| `sources` (CLI) | license manifest per source | states: use / use_with_notice / exclude_until_resolved / exclude_entirely |

## About `viewer: false`

This repo is code, not a dataset. `viewer: false` stops the Hugging Face dataset
viewer from guessing train/test splits out of this repo — the `tests/*.mjs` files
(previously mis-parsed as data rows with incompatible shapes) are source code and
are not intended to be rendered as a dataset.

Tests: `npm test` (node:test; needs `npm run build` first and `QURAN_MD_LOCAL_DIR` pointing at a data checkout for offline runs).
