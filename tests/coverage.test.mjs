#!/usr/bin/env node
/** Phase 8: list_coverage tool — honest coverage disclosure (surahs, per-source
 * unit counts, verses_without_unit gaps). Runs the built plugin over stdio. */
import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import * as path from "node:path";

const PLUGIN_ROOT = path.resolve(import.meta.dirname, "..");
const DATA_DIR = process.env.QURAN_MD_LOCAL_DIR || path.resolve(PLUGIN_ROOT, "../hf-quran-md-data");

function rpcLine(msg) { return JSON.stringify(msg) + "\n"; }

test("list_coverage reports the dataset's true coverage + honest gaps + provenance", async () => {
  const child = spawn(process.execPath, [path.join(PLUGIN_ROOT, "dist", "index.js"), "mcp"], {
    env: { ...process.env, QURAN_MD_LOCAL_DIR: DATA_DIR },
    stdio: ["pipe", "pipe", "pipe"],
  });
  const chunks = [];
  child.stdout.on("data", (d) => chunks.push(d.toString()));
  child.stderr.on("data", () => {});
  const send = (m) => new Promise((res) => child.stdin.write(rpcLine(m), res));
  async function readUntil(id, timeoutMs = 60000) {
    const start = Date.now();
    while (Date.now() - start < timeoutMs) {
      const lines = chunks.join("").split("\n").filter((l) => l.trim());
      for (const line of lines) {
        try {
          const j = JSON.parse(line);
          if (j.id === id) return j;
        } catch {}
      }
      await new Promise((r) => setTimeout(r, 200));
    }
    throw new Error("timeout waiting for id " + id);
  }
  try {
    await send({ jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2024-11-05", capabilities: {}, clientInfo: { name: "smoke", version: "0.0.1" } } });
    await readUntil(1);
    await send({ jsonrpc: "2.0", method: "notifications/initialized" });
    await send({ jsonrpc: "2.0", id: 2, method: "tools/list" });
    const list = await readUntil(2);
    const names = list.result.tools.map((t) => t.name);
    assert.ok(names.includes("list_coverage"), "list_coverage tool registered");
    await send({ jsonrpc: "2.0", id: 3, method: "tools/call", params: { name: "list_coverage", arguments: {} } });
    const resp = await readUntil(3);
    const payload = JSON.parse(resp.result.content[0].text);
    // ground truth: the shipped coverage summary itself (grows with the dataset;
    // hardcoded historical counts here caused a stale-test failure on 2026-12-05)
    const cov = JSON.parse((await import("node:fs")).readFileSync(
      path.join(DATA_DIR, "data", "coverage_summary.json"), "utf8"));
    assert.equal(payload.verse_count, cov.verse_count, "verse_count matches coverage_summary");
    const surahs = Object.keys(payload.surahs);
    assert.deepEqual([...surahs].sort((a, b) => a - b),
      Object.keys(cov.surahs).sort((a, b) => a - b),
      "surah keys match coverage_summary (order-insensitive)");
    // Al-Mizan on al-An'am (2026-12-07, session 10): surah-6 range 74-90 filled
    // via eshia 12016 vol 7 pp.165-267 — span located by a 6:74->6:91 anchor
    // bracket walk; vol 6 of the same book proven = Baqarah 2:120-242 by
    // deterministic host-text identification (the earlier locator's vol-6 return
    // was a cross-reference bisect boundary, not a head). Cleanest full-range
    // extraction after al-Mulk: all 17 target verses bracketed-anchored, zero
    // merged flags.
    assert.ok(surahs.includes("6"), "al-An'am (6) present after the 2026-12-07 Al-Mizan fill");
    const s6 = payload.surahs["6"];
    assert.equal(s6.name_en, "Al-An'am");
    assert.equal(s6.ayahs.length, 17);
    assert.equal(s6.units_per_work.tafsir_al_mizan, 17, "al-mizan 17 (vol 7 pp.165-267, all bracketed-anchored, zero merged flags)");
    assert.equal(s6.units_per_work.tafsir_al_ayyashi, 11, "ayyashi 11 (anchor-match ceiling on 6 verses)");
    assert.deepEqual([...s6.verses_without_unit.tafsir_al_ayyashi].sort((a, b) => a - b), [80, 81, 83, 86, 87, 88], "ayyashi honest gap [80,81,83,86,87,88]");
    assert.equal(s6.units_per_work.tafsir_kenz_al_daqaiq, 0, "kenz 0 (hosted 1407 print covers surahs 1-4 only — honest work gap)");
    assert.ok(surahs.includes("72"), "al-Jinn (72) present after the 2026-12-05 expansion");
    const s72 = payload.surahs["72"];
    assert.equal(s72.name_en, "Al-Jinn");
    assert.equal(s72.ayahs.length, 28);
    assert.equal(s72.units_per_work.tafsir_tabari, 27, "tabari 27 (upstream 404 on 72:2)");
    assert.equal(s72.units_per_work.tafsir_ibn_kathir_ar, 28);
    assert.equal(s72.units_per_work.tafsir_qurtubi, 28);
    assert.equal(s72.units_per_work.tafsir_majma_albayan, 28, "majma 28 (vol 10 pp. 550-564)");
    assert.equal(s72.units_per_work.tafsir_al_qummi, 27, "qummi 27 after phase4c recovery (5 merged pericope-bounded units, honest merged flags); 72:5 no TOC pericope = the only gap");
    assert.ok(s72.verses_without_unit.tafsir_al_qummi.length === 1, "qummi honest gap 1 (72:5 no pericope)");
    assert.ok(surahs.includes("71"), "an-Nuh (71) present after the 2026-12-05 expansion");
    const s71 = payload.surahs["71"];
    assert.equal(s71.name_en, "Nuh");
    assert.equal(s71.ayahs.length, 28);
    assert.equal(s71.units_per_work.tafsir_majma_albayan, 28);
    assert.equal(s71.units_per_work.tafsir_al_qummi, 27, "qummi 27 after phase4c recovery (14 merged pericope-bounded units); 71:16 no TOC pericope = the only gap");
    assert.ok(s71.verses_without_unit.tafsir_al_qummi.length === 1, "qummi honest gap 1 (71:16 no pericope)");
    const s55 = payload.surahs["55"];
    assert.equal(s55.name_en, "Ar-Rahman");
    assert.equal(s55.ayahs.length, 78);
    assert.equal(s55.units_per_work.tafsir_ibn_kathir_ar, 78);
    assert.equal(s55.units_per_work.tafsir_tabari, 75, "tabari 75 (3 upstream-404 verses)");
    assert.ok(s55.verses_without_unit.tafsir_al_qummi.length === 2, "qummi honest gap 2 after phase4c recovery (55:14/15 no TOC pericope)");
    assert.ok(Array.isArray(s55.known_upstream_gaps) && s55.known_upstream_gaps.length > 0, "upstream gap note present");
    // Al-Mizan on Al-Fatihah (2026-12-05): the Ismailian print titles the section
    // 'سورة الحمد'; all six works now carry units for surah 1, Qummi honest gap 1:2/1:5
    assert.ok(surahs.includes("1"), "Al-Fatihah (1) present");
    const s1 = payload.surahs["1"];
    assert.equal(s1.name_en, "Al-Fatihah");
    assert.equal(s1.ayahs.length, 7);
    assert.equal(s1.units_per_work.tafsir_al_mizan, 7, "al-mizan 7 (surah الحمد vol 1 pp.15-42, 3/7 bracketed anchors + 4 merged flags)");
    assert.equal(s1.units_per_work.tafsir_tabari, 7);
    assert.equal(s1.units_per_work.tafsir_ibn_kathir_ar, 7);
    assert.equal(s1.units_per_work.tafsir_qurtubi, 7);
    assert.equal(s1.units_per_work.tafsir_majma_albayan, 7);
    assert.equal(s1.units_per_work.tafsir_al_qummi, 5, "qummi 5 (honest gaps 1:2 + 1:5 — no TOC pericope, recovery does not apply)");
    assert.deepEqual([...s1.verses_without_unit.tafsir_al_qummi].sort((a, b) => a - b), [2, 5], "qummi honest gap [2,5]");
    // Surah 76 (Al-Insan) onboarded 2026-12-09 (session 18): first surah beyond
    // the hosted Kenz scope; all works except Kenz/Ayyashi carry it. The Ismailian
    // print titles the section 'سورة الدهر' (ad-Dahr) — head verified vol 20 p.119,
    // Mursalat head p.144 pins the end; Majma vol 10 pp.608-626 probe-walked.
    assert.ok(surahs.includes("76"), "Al-Insan (76) present after session-18 onboarding");
    const s76 = payload.surahs["76"];
    assert.equal(s76.name_en, "Al-Insan");
    assert.equal(s76.ayahs.length, 31);
    assert.equal(s76.units_per_work.tafsir_tabari, 31, "tabari 31/31 (api.quran.com)");
    assert.equal(s76.units_per_work.tafsir_ibn_kathir_ar, 31);
    assert.equal(s76.units_per_work.tafsir_qurtubi, 31);
    assert.equal(s76.units_per_work.tafsir_majma_albayan, 31, "majma 31/31 (23 anchored + 8 merged-with-neighbor, vol 10 pp.608-626)");
    assert.equal(s76.units_per_work.tafsir_al_qummi, 23, "qummi 23 (16 anchored + 7 merged recoveries; 8 no-TOC-pericope honest gaps)");
    assert.ok(s76.verses_without_unit.tafsir_al_qummi.length === 8, "qummi honest gap 8 (76:4,9,10,11,12,29,30,31)");
    assert.equal(s76.units_per_work.tafsir_al_mizan, 30, "al-mizan 30/31 (vol 20 pp.119-143, head-verified سورة الدهر; honest gap 76:16)");
    assert.ok(s76.verses_without_unit.tafsir_al_mizan.length === 1, "al-mizan honest gap 1 (76:16)");
    assert.equal(s76.units_per_work.tafsir_kenz_al_daqaiq, 0, "kenz work-scope gap (1407 print hosts surahs 1-4 only)");
    assert.equal(s76.units_per_work.tafsir_al_ayyashi, 0, "ayyashi work-scope gap (print covers surahs 1-18 only)");
    // Surah 77 (Al-Mursalat) onboarded 2026-12-09 (session 19): span starts
    // evidence-adjacent to session-18 boundaries (Mizan Mursalat head p.144;
    // Majma 77 opens p.628 after the p.627 divider). Qummi = single-page
    // pericope vol 2 p.400 (TOC-pinned, 78 opens 401): 19 anchored + 30
    // phase4c merged recoveries, honest gap 77:13. Sunni 404s honest.
    assert.ok(surahs.includes("77"), "Al-Mursalat (77) present after session-19 onboarding");
    const s77 = payload.surahs["77"];
    assert.equal(s77.name_en, "Al-Mursalat");
    assert.equal(s77.ayahs.length, 50);
    assert.equal(s77.units_per_work.tafsir_tabari, 48, "tabari 48/50 (upstream 404s 77:16, 77:17 retried live twice, honest)");
    assert.equal(s77.units_per_work.tafsir_ibn_kathir_ar, 47, "ibn kathir 47/50 (upstream 404s 77:14, 77:18, 77:23, honest)");
    assert.equal(s77.units_per_work.tafsir_qurtubi, 50, "qurtubi 50/50");
    assert.equal(s77.units_per_work.tafsir_majma_albayan, 50, "majma 50/50 (27 anchored + 23 merged-with-neighbor, vol 10 pp.628-636, 78 head p.637)");
    assert.equal(s77.units_per_work.tafsir_al_qummi, 49, "qummi 49/50 (19 anchored + 30 merged recoveries; vol 2 p.400 single-page pericope)");
    assert.deepEqual([...s77.verses_without_unit.tafsir_al_qummi].sort((a, b) => a - b), [13], "qummi honest gap [13]");
    assert.equal(s77.units_per_work.tafsir_al_mizan, 50, "al-mizan 50/50 (43 anchored + 7 merged, vol 20 pp.144-157, head p.144 verified; 78:1 first refs p.158)");
    assert.equal(s77.units_per_work.tafsir_kenz_al_daqaiq, 0, "kenz work-scope gap (1407 print hosts surahs 1-4 only)");
    assert.equal(s77.units_per_work.tafsir_al_ayyashi, 0, "ayyashi work-scope gap (print covers surahs 1-18 only)");
    // Surah 78 (An-Naba) onboarded 2026-12-09 (session 20): spans probe-walked
    // BEFORE fetch (diag_walk_s78.py) — Majma vol 10 pp.637-648 (78 head p.637,
    // 40 ayat matching Tanzil; 79 head p.649), Mizan vol 20 pp.158-178 (first
    // 79:1 refs p.179). Qummi needed the new opt-in QUMMI_SPAN_OVERRIDES:
    // TOC plan alone = 401-401 (12/40); override extends to 401-402 with the
    // codepoint-escaped An-Nazi'at head-line cut needle (commentary flows onto
    // p.402: the الأحقاب riwaya continues the 78:22 variant quoted p.401 tail)
    // -> 18 anchored + 19 merged recoveries = 37/40, honest gaps 78:4/5/22.
    // Sunni fill zero new 404s; Ayyashi/Kenz unchanged = honest work-scope.
    assert.ok(surahs.includes("78"), "An-Naba (78) present after session-20 onboarding");
    const s78 = payload.surahs["78"];
    assert.equal(s78.name_en, "An-Naba");
    assert.equal(s78.ayahs.length, 40);
    assert.equal(s78.units_per_work.tafsir_tabari, 40, "tabari 40/40 (no new upstream 404s)");
    assert.equal(s78.units_per_work.tafsir_ibn_kathir_ar, 40, "ibn kathir 40/40 (no new upstream 404s)");
    assert.equal(s78.units_per_work.tafsir_qurtubi, 40, "qurtubi 40/40");
    assert.equal(s78.units_per_work.tafsir_majma_albayan, 40, "majma 40/40 (22 anchored + merged flags, vol 10 pp.637-648, 79 head p.649)");
    assert.equal(s78.units_per_work.tafsir_al_qummi, 37, "qummi 37/40 (18 anchored + 19 merged recoveries; span override 401-402, head-line cut mid-p.402)");
    assert.deepEqual([...s78.verses_without_unit.tafsir_al_qummi].sort((a, b) => a - b), [4, 5, 22], "qummi honest gaps [4, 5, 22]");
    assert.equal(s78.units_per_work.tafsir_al_mizan, 40, "al-mizan 40/40 (37 anchored + 3 merged, vol 20 pp.158-178, first 79:1 refs p.179)");
    assert.equal(s78.units_per_work.tafsir_kenz_al_daqaiq, 0, "kenz work-scope gap (1407 print hosts surahs 1-4 only)");
    assert.equal(s78.units_per_work.tafsir_al_ayyashi, 0, "ayyashi work-scope gap (print covers surahs 1-18 only)");
    // Surah 79 (An-Nazi'at) onboarded 2026-12-10 (session 21): spans probe-walked
    // BEFORE fetch (diag_walk_s78.py reused) — Majma vol 10 pp.649-660 (79 head
    // TOP p.649, 46 ayat matching Tanzil; Abasa head TOP p.661), Mizan vol 20
    // pp.179-198 (first 79:1 refs p.179; Abasa head at char 2 of p.199, print
    // count 42 vs Tanzil 40 noted honestly), Qummi span override 402-404 with
    // the PROGRAMMATICALLY-extracted Abasa head-line cut needle mid-p.404
    // (diacritic-order trap: the typed spelling does not match the served page)
    // -> 25 anchored + 9 merged recoveries = 34/46, 12 honest gaps. Sunni fill
    // 46x3 with zero new 404s; Ayyashi/Kenz unchanged = honest work-scope.
    assert.ok(surahs.includes("79"), "An-Nazi'at (79) present after session-21 onboarding");
    const s79 = payload.surahs["79"];
    assert.equal(s79.name_en, "An-Nazi'at");
    assert.equal(s79.ayahs.length, 46);
    assert.equal(s79.units_per_work.tafsir_tabari, 46, "tabari 46/46 (no new upstream 404s)");
    assert.equal(s79.units_per_work.tafsir_ibn_kathir_ar, 46, "ibn kathir 46/46 (no new upstream 404s)");
    assert.equal(s79.units_per_work.tafsir_qurtubi, 46, "qurtubi 46/46");
    assert.equal(s79.units_per_work.tafsir_majma_albayan, 46, "majma 46/46 (24 anchored + merged flags, vol 10 pp.649-660, Abasa head p.661)");
    assert.equal(s79.units_per_work.tafsir_al_qummi, 34, "qummi 34/46 (25 anchored + 9 merged recoveries; span override 402-404, head-line cut mid-p.404)");
    assert.deepEqual([...s79.verses_without_unit.tafsir_al_qummi].sort((a, b) => a - b), [5, 15, 17, 18, 19, 20, 21, 22, 31, 37, 38, 39], "qummi honest gaps [5,15,17-22,31,37-39]");
    assert.equal(s79.units_per_work.tafsir_al_mizan, 46, "al-mizan 46/46 (39 anchored + 7 merged, vol 20 pp.179-198, Abasa head p.199)");
    assert.equal(s79.units_per_work.tafsir_kenz_al_daqaiq, 0, "kenz work-scope gap (1407 print hosts surahs 1-4 only)");
    assert.equal(s79.units_per_work.tafsir_al_ayyashi, 0, "ayyashi work-scope gap (print covers surahs 1-18 only)");
    // Surah 80 (Abasa) onboarded 2026-12-10 (session 22): spans probe-walked
    // BEFORE fetch (diag_walk_s78.py reused) — Majma vol 10 pp.661-669 (Abasa
    // head TOP p.661, print count 42; Takwir head TOP p.670), Mizan vol 20
    // pp.199-212 (Abasa head TOP p.199; Takwir head MID-p.212 char 1013 ->
    // END_CUT '( سورة التكوير' keeps the 80 tail), Qummi span override 404-407
    // with the PROGRAMMATICALLY-extracted Takwir head-line cut needle at p.407
    // char 0 — spelled سِورَةُ التَّكْوِيرُ (kasra on س, damma-ending, NO '81 '
    // print marker; diacritic-order trap again) -> 20 anchored + 21 merged
    // recoveries = 41/42, honest gap 80:18. SUBSTRATE CORRECTION (session 22):
    // the sha256-anchored Tanzil uthmani substrate has 42 ayat for surah 80
    // (ووجوه يومئذ عليها غبرة / ترهقها قترة = ayat 40+41 separate, Kufan
    // count) — the classical prints' '42' MATCHES the substrate; the
    // session-21 'print 42 vs Tanzil 40' note described the standard Hafs
    // mushaf count from memory, not the substrate; scaffold gate 42/42 zero
    // mismatches. Sunni fill 42x3 with zero new 404s; Ayyashi/Kenz unchanged
    // = honest work-scope.
    assert.ok(surahs.includes("80"), "Abasa (80) present after session-22 onboarding");
    const s80 = payload.surahs["80"];
    assert.equal(s80.name_en, "'Abasa");
    assert.equal(s80.ayahs.length, 42);
    assert.equal(s80.units_per_work.tafsir_tabari, 42, "tabari 42/42 (no new upstream 404s)");
    assert.equal(s80.units_per_work.tafsir_ibn_kathir_ar, 42, "ibn kathir 42/42 (no new upstream 404s)");
    assert.equal(s80.units_per_work.tafsir_qurtubi, 42, "qurtubi 42/42");
    assert.equal(s80.units_per_work.tafsir_majma_albayan, 42, "majma 42/42 (24 anchored + merged flags, vol 10 pp.661-669, Takwir head p.670)");
    assert.equal(s80.units_per_work.tafsir_al_qummi, 41, "qummi 41/42 (20 anchored + 21 merged recoveries; span override 404-407, Takwir head-line cut top-p.407 kasra/damma spelling)");
    assert.deepEqual([...s80.verses_without_unit.tafsir_al_qummi].sort((a, b) => a - b), [18], "qummi honest gap [18]");
    assert.equal(s80.units_per_work.tafsir_al_mizan, 41, "al-mizan 41/42 (31 anchored + 10 merged, vol 20 pp.199-212, END_CUT at Takwir head mid-p.212)");
    assert.deepEqual([...s80.verses_without_unit.tafsir_al_mizan].sort((a, b) => a - b), [16], "mizan honest gap [16]");
    assert.equal(s80.units_per_work.tafsir_kenz_al_daqaiq, 0, "kenz work-scope gap (1407 print hosts surahs 1-4 only)");
    assert.equal(s80.units_per_work.tafsir_al_ayyashi, 0, "ayyashi work-scope gap (print covers surahs 1-18 only)");
    // Surah 81 (At-Takwir) onboarded 2026-12-10 (session 23): ayah count derived
    // from the pinned Tanzil substrate FIRST (sura index=81 -> 29 ayat; surah 82
    // -> 19) — all three print heads agree (Qummi 'تسع و عشرون 29' p.407 char 0,
    // Majma 'تسع و عش' TOP p.670, Mizan 'تسع وعشرون آية' char 1013 MID-p.212);
    // scaffold 29/29 fold-verified zero mismatches. Spans probe-walked BEFORE
    // fetch: Qummi TOC hi=408 would have truncated 81:22-29 (commentary runs
    // through p.409) -> span override 407-409, Infitar head-line cut needle
    // extracted PROGRAMMATICALLY from served p.409 ('82 سُورَةُ الْإِنْفِطَارِ
    // مَكِّيَّةٌ', folded-coordinate detection + fold_with_map back-mapping);
    // Majma vol 10 pp.670-678 page-aligned end (Infitar head opens p.679); Mizan
    // vol 20 pp.212-222 with HEAD_CUT '( سورة التكوير' (same needle as
    // END_CUT[80], one line two roles) + END_CUT '( سورة الانفطار' on p.222 (NO
    // head on p.223 — it opens with the Takwir closing formula then 82:1
    // directly). Tabari 81:9 upstream by_ayah 404 = recorded honest gap.
    assert.ok(surahs.includes("81"), "At-Takwir (81) present after session-23 onboarding");
    const s81 = payload.surahs["81"];
    assert.equal(s81.name_en, "At-Takwir");
    assert.equal(s81.ayahs.length, 29);
    assert.equal(s81.units_per_work.tafsir_tabari, 28, "tabari 28/29 (81:9 upstream by_ayah 404, retried + direct API confirmed, recorded honest gap)");
    assert.deepEqual([...s81.verses_without_unit.tafsir_tabari].sort((a, b) => a - b), [9], "tabari honest gap [9]");
    assert.equal(s81.units_per_work.tafsir_ibn_kathir_ar, 29, "ibn kathir 29/29");
    assert.equal(s81.units_per_work.tafsir_qurtubi, 29, "qurtubi 29/29");
    assert.equal(s81.units_per_work.tafsir_majma_albayan, 29, "majma 29/29 (8 anchored + merged flags, vol 10 pp.670-678, Infitar head opens p.679)");
    assert.equal(s81.units_per_work.tafsir_al_qummi, 27, "qummi 27/29 (21 anchored + 6 merged recoveries; span override 407-409, TOC hi=408 would have truncated 81:22-29)");
    assert.deepEqual([...s81.verses_without_unit.tafsir_al_qummi].sort((a, b) => a - b), [14, 26], "qummi honest gaps [14 (no TOC pericope), 26]");
    assert.equal(s81.units_per_work.tafsir_al_mizan, 27, "al-mizan 27/29 (24 anchored + 3 merged 81:9/19/21, vol 20 pp.212-222, HEAD_CUT + END_CUT at Infitar head p.222)");
    assert.deepEqual([...s81.verses_without_unit.tafsir_al_mizan].sort((a, b) => a - b), [8, 29], "mizan honest gaps [8, 29 (apparatus-split)]");
    assert.equal(s81.units_per_work.tafsir_kenz_al_daqaiq, 0, "kenz work-scope gap (1407 print hosts surahs 1-4 only)");
    assert.equal(s81.units_per_work.tafsir_al_ayyashi, 0, "ayyashi work-scope gap (print covers surahs 1-18 only)");
    // Surah 82 (Al-Infitar) onboarded 2026-12-10 (session 24): ayah count derived
    // from the pinned Tanzil substrate FIRST (sura index=82 -> 19 ayat) — all
    // three print heads agree (Qummi '82' marker + 'سُورَةُ الْإِنْفِطَارِ
    // مَكِّيَّةٌ وَ آيَاتُهَا تِسْعَ عَشْرَةَ 19' MID-p.409 via folded-coordinate
    // extraction — bare/typed forms do not match served diacritics; Majma
    // 'انفطرت مكية و آياتها تسع عشرة' TOP p.679; Mizan '( سورة الانفطار مكية وهي
    // تسع عشرة آية )' char 185 MID-p.222); scaffold 19/19 fold-verified zero
    // mismatches. Spans probe-walked BEFORE fetch: Qummi TOC plan (409,409) exact
    // but the 81:29 tail precedes the head on p.409 -> NEW session-24 "head" cut
    // (keep-FROM-needle-onward, mirroring the Mizan HEAD_CUT class; same needle as
    // OVERRIDES[81]["cut"], one line two roles); Majma vol 10 pp.679-683 (head TOP
    // p.679, p.684 205-byte divider excluded per session-18 precedent, Mutaffifin
    // head p.685); Mizan vol 20 pp.222-229 (HEAD_CUT '( سورة الانفطار' — same
    // needle as END_CUT[81] one line two roles; END_CUT '( سورة المطففين' char 547
    // of p.229, print count 36 = Tanzil surah-83 count; NEXT_OPENER (83,1); both
    // needles count=1 pre-fetch gate PASS). Tabari 82:2 upstream by_ayah 404
    // (retried + direct API confirmed twice) = recorded honest gap; Qummi honest
    // gap 82:11 (no anchorable window in-span).
    assert.ok(surahs.includes("82"), "Al-Infitar (82) present after session-24 onboarding");
    const s82 = payload.surahs["82"];
    assert.equal(s82.name_en, "Al-Infitar");
    assert.equal(s82.ayahs.length, 19);
    assert.equal(s82.units_per_work.tafsir_tabari, 18, "tabari 18/19 (82:2 upstream by_ayah 404, retried + direct API confirmed twice, recorded honest gap)");
    assert.deepEqual([...s82.verses_without_unit.tafsir_tabari].sort((a, b) => a - b), [2], "tabari honest gap [2]");
    assert.equal(s82.units_per_work.tafsir_ibn_kathir_ar, 19, "ibn kathir 19/19");
    assert.equal(s82.units_per_work.tafsir_qurtubi, 19, "qurtubi 19/19");
    assert.equal(s82.units_per_work.tafsir_majma_albayan, 19, "majma 19/19 (8 anchored + merged flags, vol 10 pp.679-683, Mutaffifin head opens p.685)");
    assert.equal(s82.units_per_work.tafsir_al_qummi, 18, "qummi 18/19 (16 anchored + 2 merged recoveries; session-24 head-cut machinery — Infitar head MID-p.409 after the 81:29 tail)");
    assert.deepEqual([...s82.verses_without_unit.tafsir_al_qummi].sort((a, b) => a - b), [11], "qummi honest gap [11]");
    assert.equal(s82.units_per_work.tafsir_al_mizan, 19, "al-mizan 19/19 (17 anchored + 2 merged, vol 20 pp.222-229, HEAD_CUT at Infitar head p.222 + END_CUT at Mutaffifin head p.229)");
    assert.equal(s82.units_per_work.tafsir_kenz_al_daqaiq, 0, "kenz work-scope gap (1407 print hosts surahs 1-4 only)");
    assert.equal(s82.units_per_work.tafsir_al_ayyashi, 0, "ayyashi work-scope gap (print covers surahs 1-18 only)");
    // Surah 83 (Al-Mutaffifin) onboarded 2026-12-10 (session 25): ayah count derived
    // from the pinned Tanzil substrate FIRST (sura index=83 -> 36 ayat) — all three
    // print heads agree (Qummi '83' marker + 'سُورَةُ الْمُطَفِّفِينَ مَكِّيَّةٌ
    // [1] آيَاتُهَا سِتٌّ وَ ثَلَاثُونَ 36' MID-p.410 via folded-coordinate
    // extraction — typed forms count=0, the diacritic-order trap; Majma 'المطففين
    // مكية و آياتها ست و ثل' TOP p.685; Mizan '( سورة المطففين مكية أو مدنية وهي
    // ست وثلاثون آية )' char 547 MID-p.229); scaffold 36/36 fold-verified zero
    // mismatches, mushaf pages 587-589. Spans probe-walked BEFORE fetch: Qummi TOC
    // plan (410,411) overridden by TWO served-text facts — the 82 theology tail
    // precedes the 83 head MID-p.410 -> head-cut needle (keep-FROM-needle-onward),
    // AND 83 commentary runs onto p.412 (the هَلْ جُوزِيَ الْكُفَّارُ بحث tail)
    // before the Inshiqaq head at char 895 -> hi=412 + cut needle (keep-BEFORE);
    // BOTH needles extracted programmatically via folded-coordinate back-mapping,
    // count=1 pre-fetch gate PASS; Majma vol 10 pp.685-694 (head TOP p.685, 83:36
    // the LAST ayah on p.694, Inshiqaq head opens p.695 — no cut); Mizan vol 20
    // pp.229-240 (HEAD_CUT '( سورة المطففين' — same needle as END_CUT[82] one line
    // two roles; END_CUT '( سورة الانشقاق' char 1241 of p.240, print count 25 =
    // Tanzil surah-84 count; NEXT_OPENER (84,1)). Sunni fill 108 fetches with ZERO
    // new 404s; Qummi 24 anchored + 12 merged recoveries = 36/36 ZERO honest gaps
    // (first full-Qummi surah since 4); Mizan honest gaps 83:5 (no >=2-word
    // printable run) + 83:16 (non-contiguous).
    assert.ok(surahs.includes("83"), "Al-Mutaffifin (83) present after session-25 onboarding");
    const s83 = payload.surahs["83"];
    assert.equal(s83.name_en, "Al-Mutaffifin");
    assert.equal(s83.ayahs.length, 36);
    assert.equal(s83.units_per_work.tafsir_tabari, 36, "tabari 36/36 (zero new upstream 404s)");
    assert.equal(s83.units_per_work.tafsir_ibn_kathir_ar, 36, "ibn kathir 36/36");
    assert.equal(s83.units_per_work.tafsir_qurtubi, 36, "qurtubi 36/36");
    assert.equal(s83.units_per_work.tafsir_majma_albayan, 36, "majma 36/36 (23 anchored + 13 merged, vol 10 pp.685-694, head TOP p.685, Inshiqaq head opens p.695)");
    assert.equal(s83.units_per_work.tafsir_al_qummi, 36, "qummi 36/36 (24 anchored + 12 pericope-bounded merged recoveries, ZERO honest gaps; (410,412) head-cut at the Mutaffifin head MID-p.410 + cut at the Inshiqaq head char 895 of p.412)");
    assert.equal((s83.verses_without_unit.tafsir_al_qummi || []).length, 0, "qummi zero honest gaps on surah 83 (key omitted when gapless)");
    assert.equal(s83.units_per_work.tafsir_al_mizan, 34, "al-mizan 34/36 (32 anchored + 2 merged, vol 20 pp.229-240, HEAD_CUT at Mutaffifin head p.229 + END_CUT at Inshiqaq head p.240)");
    assert.deepEqual([...s83.verses_without_unit.tafsir_al_mizan].sort((a, b) => a - b), [5, 16], "mizan honest gaps [5 (no >=2-word run), 16 (non-contiguous)]");
    assert.equal(s83.units_per_work.tafsir_kenz_al_daqaiq, 0, "kenz work-scope gap (1407 print hosts surahs 1-4 only)");
    assert.equal(s83.units_per_work.tafsir_al_ayyashi, 0, "ayyashi work-scope gap (print covers surahs 1-18 only)");
    // Surah 84 (Al-Inshiqaq) onboarded 2026-12-11 (session 26): ayah count derived
    // from the pinned Tanzil substrate FIRST (sura index=84 -> 25 ayat) — all three
    // print heads agree (Qummi '84' marker + 'سُورَةُ الْإِنْشِقَاقِ مَكِّيَّةٌ
    // آيَاتُهَا خَمْسٌ وَ عِشْرُونَ 25' MID-p.412 char 892 via folded-coordinate
    // extraction — typed forms count=0, the diacritic-order trap; Majma '(84) سورة
    // انشقت مكية و آياتها خمس و عشرون (25)' TOP p.695 char 16 — the print's own
    // apparatus transparently notes the 22/25 Basri-Shami count variant, the
    // substrate count governs; Mizan '( سورة الانشقاق مكية وهي خمس وعشرون آية )'
    // char 1241 MID-p.240); scaffold 25/25 fold-verified zero mismatches, mushaf
    // page 589. Spans probe-walked BEFORE fetch: Qummi (412,413) — the 84 head sits
    // MID-p.412 with the 83 بحث tail preceding -> head-cut needle byte-identical to
    // OVERRIDES[83].cut (one line two roles, asserted by probe), AND 84 commentary
    // runs through p.413 up to the Buruj head '85 سُورَةُ الْبُرُوجِ مَكِّيَّةٌ' at
    // orig char 1612 -> hi=413 + cut needle (keep-BEFORE); BOTH needles extracted
    // programmatically via folded-coordinate back-mapping, count=1 pre-fetch gate
    // PASS; Majma vol 10 pp.695-702 (head TOP p.695, Buruj head opens p.703 — a
    // 461-byte PURE head page, zero 84 content — no cut); Mizan vol 20 pp.240-247
    // (HEAD_CUT '( سورة الانشقاق' — same needle as END_CUT[83] one line two roles;
    // END_CUT '( سورة البروج' char 1479 of p.247, print count 22 = Tanzil surah-85
    // count; NEXT_OPENER (85,1)). Sunni fill 75 fetches with ZERO new 404s; Qummi
    // 15 anchored + 10 merged recoveries = 25/25 ZERO honest gaps (SECOND
    // full-Qummi surah after 83); Majma 12 anchored + 13 merged = 25/25; Mizan
    // honest gap 84:11 (no >=2-word printable run).
    assert.ok(surahs.includes("84"), "Al-Inshiqaq (84) present after session-26 onboarding");
    const s84 = payload.surahs["84"];
    assert.equal(s84.name_en, "Al-Inshiqaq");
    assert.equal(s84.ayahs.length, 25);
    assert.equal(s84.units_per_work.tafsir_tabari, 25, "tabari 25/25 (zero new upstream 404s)");
    assert.equal(s84.units_per_work.tafsir_ibn_kathir_ar, 25, "ibn kathir 25/25");
    assert.equal(s84.units_per_work.tafsir_qurtubi, 25, "qurtubi 25/25");
    assert.equal(s84.units_per_work.tafsir_majma_albayan, 25, "majma 25/25 (12 anchored + 13 merged, vol 10 pp.695-702, head TOP p.695, Buruj head opens p.703 461-byte pure head page)");
    assert.equal(s84.units_per_work.tafsir_al_qummi, 25, "qummi 25/25 (15 anchored + 10 pericope-bounded merged recoveries, ZERO honest gaps — SECOND full-Qummi surah after 83; (412,413) head-cut byte-identical to OVERRIDES[83].cut + cut at the Buruj head char 1612 of p.413)");
    assert.equal((s84.verses_without_unit.tafsir_al_qummi || []).length, 0, "qummi zero honest gaps on surah 84 (key omitted when gapless)");
    assert.equal(s84.units_per_work.tafsir_al_mizan, 24, "al-mizan 24/25 (23 anchored + 1 merged, vol 20 pp.240-247, HEAD_CUT at Inshiqaq head p.240 + END_CUT at Buruj head p.247)");
    assert.deepEqual([...s84.verses_without_unit.tafsir_al_mizan].sort((a, b) => a - b), [11], "mizan honest gap [11 (no >=2-word printable run)]");
    assert.equal(s84.units_per_work.tafsir_kenz_al_daqaiq, 0, "kenz work-scope gap (1407 print hosts surahs 1-4 only)");
    assert.equal(s84.units_per_work.tafsir_al_ayyashi, 0, "ayyashi work-scope gap (print covers surahs 1-18 only)");
    // Surah 85 (Al-Buruj) onboarded 2026-12-11 (session 27): ayah count derived
    // from the pinned Tanzil substrate FIRST (sura index=85 -> 22 ayat) — all three
    // print heads agree (Qummi '85' marker + 'سُورَةُ الْبُرُوجِ مَكِّيَّةٌ
    // آيَاتُهَا اثْنَتَانِ وَ عِشْرُونَ 22' MID-p.413 char 1612 via folded-coordinate
    // extraction — typed forms count=0, the diacritic-order trap; Majma '(85) سورة
    // البروج مكية و آياتها ثنتان و عشرون (22)' TOP p.703 461-byte pure head page;
    // Mizan '( سورة البروج مكية وهي اثنتان وعشرون آية )' char 1479 MID-p.247);
    // scaffold 22/22 fold-verified zero mismatches, mushaf page 590. Spans
    // probe-walked BEFORE fetch: Qummi (413,415) — the 85 head sits MID-p.413 with
    // the 84 بحث tail preceding -> head-cut needle byte-identical to
    // OVERRIDES[84].cut (one line two roles, asserted by probe), AND 85 commentary
    // runs through p.414-415 up to the TARIQ head '86 سُورَةُ الطَّارِقِ
    // مَكِّيَّةٌ' at orig char 248 of p.415 (print count 17 = Tanzil surah-86
    // count; the session-26 queue note's "A'la" label was a mislabel) -> hi=415 +
    // cut needle (keep-BEFORE); BOTH needles extracted programmatically via
    // folded-coordinate back-mapping, count=1 pre-fetch gate PASS; Majma vol 10
    // pp.703-711 (head TOP p.703, 85:22 the LAST ayah on p.711, Tariq head opens
    // p.712 — no cut); Mizan vol 20 pp.247-257 (HEAD_CUT '( سورة البروج' — same
    // needle as END_CUT[84] one line two roles; END_CUT '( سورة الطارق' char 1257
    // of p.257, print count 17 = Tanzil surah-86 count; NEXT_OPENER (86,1)). Sunni
    // fill 66 fetches with ZERO new 404s; Qummi 11 anchored + 3 merged recoveries
    // = 14/22, 8 honest gaps (the Najaf print discusses without reproducing);
    // Majma 14 anchored + 8 merged = 22/22; Mizan 18 anchored + 4 merged = 22/22.
    assert.ok(surahs.includes("85"), "Al-Buruj (85) present after session-27 onboarding");
    const s85 = payload.surahs["85"];
    assert.equal(s85.name_en, "Al-Buruj");
    assert.equal(s85.ayahs.length, 22);
    assert.equal(s85.units_per_work.tafsir_tabari, 22, "tabari 22/22 (zero new upstream 404s)");
    assert.equal(s85.units_per_work.tafsir_ibn_kathir_ar, 22, "ibn kathir 22/22");
    assert.equal(s85.units_per_work.tafsir_qurtubi, 22, "qurtubi 22/22");
    assert.equal(s85.units_per_work.tafsir_majma_albayan, 22, "majma 22/22 (14 anchored + 8 merged, vol 10 pp.703-711, head TOP p.703, 85:22 the LAST ayah, Tariq head opens p.712)");
    assert.equal(s85.units_per_work.tafsir_al_qummi, 14, "qummi 14/22 (11 anchored + 3 pericope-bounded merged recoveries; (413,415) head-cut byte-identical to OVERRIDES[84].cut + cut at the Tariq head char 248 of p.415)");
    assert.deepEqual([...s85.verses_without_unit.tafsir_al_qummi].sort((a, b) => a - b), [6, 7, 9, 16, 17, 18, 19, 20], "qummi honest gaps [6,7,9,16,17,18,19,20] (the Najaf print discusses without reproducing)");
    assert.equal(s85.units_per_work.tafsir_al_mizan, 22, "al-mizan 22/22 (18 anchored + 4 merged, vol 20 pp.247-257, HEAD_CUT at Buruj head p.247 + END_CUT at Tariq head p.257)");
    assert.equal((s85.verses_without_unit.tafsir_al_mizan || []).length, 0, "mizan zero honest gaps on surah 85 (key omitted when gapless)");
    assert.equal(s85.units_per_work.tafsir_kenz_al_daqaiq, 0, "kenz work-scope gap (1407 print hosts surahs 1-4 only)");
    assert.equal(s85.units_per_work.tafsir_al_ayyashi, 0, "ayyashi work-scope gap (print covers surahs 1-18 only)");
    // Surah 86 (At-Tariq) onboarded 2026-12-11 (session 28): ayah count derived
    // from the pinned Tanzil substrate FIRST (sura index=86 -> 17 ayat) — all
    // three print heads agree (Qummi '86' marker + 'سُورَةُ الطَّارِقِ
    // مَكِّيَّةٌ آيَاتُهَا سَبْعَ عَشْرَةَ 17' MID-p.415 char 248 via
    // folded-coordinate back-mapping — typed forms count=0, the diacritic-order
    // trap; Majma '(86) سورة الطارق مكية و آياتها سبع عشرة (17)' TOP p.712
    // 433-byte pure head page; Mizan '( سورة الطارق مكية وهي سبع عشرة آية )'
    // char 1257 MID-p.257); scaffold 17/17 fold-verified zero mismatches, mushaf
    // page 591. Spans probe-walked BEFORE fetch: Qummi (415,416) — the 86 head
    // sits MID-p.415 with the 85 بحث tail preceding -> head-cut needle
    // byte-identical to OVERRIDES[85].cut (one line two roles, asserted by
    // probe), AND 86 commentary runs through p.416 up to the A'LA head
    // '87 سُورَةُ الْأَعْلَى مَكِّيَّةٌ' at orig char 1123 of p.416 (print
    // count 19 = Tanzil surah-87 count) -> hi=416 + cut needle (keep-BEFORE);
    // BOTH needles extracted programmatically via folded-coordinate
    // back-mapping, count=1 pre-fetch gate PASS, leak-check clean; Majma vol 10
    // pp.712-716 (head TOP p.712, 86:17 the LAST ayah on p.716, A'la head opens
    // p.717 pure head page — no cut); Mizan vol 20 pp.257-263 (HEAD_CUT
    // '( سورة الطارق' — same needle as END_CUT[85] one line two roles; END_CUT
    // '( سورة الأعلى' char 114 of p.263, print count 19 = Tanzil surah-87 count;
    // NEXT_OPENER (87,1)). Sunni fill 51 fetches with ONE new upstream 404 (Ibn
    // Kathir 86:16, retried, honest); Qummi 12 anchored + 5 merged recoveries =
    // 17/17 ZERO honest gaps (THIRD full-Qummi surah after 83/84); Majma
    // 9 anchored + 8 merged = 17/17; Mizan 15 anchored + 2 merged = 17/17.
    assert.ok(surahs.includes("86"), "At-Tariq (86) present after session-28 onboarding");
    const s86 = payload.surahs["86"];
    assert.equal(s86.name_en, "At-Tariq");
    assert.equal(s86.ayahs.length, 17);
    assert.equal(s86.units_per_work.tafsir_tabari, 17, "tabari 17/17 (zero upstream 404s)");
    assert.equal(s86.units_per_work.tafsir_ibn_kathir_ar, 16, "ibn kathir 16/17 (upstream 404 on 86:16, retried, honest)");
    assert.deepEqual([...s86.verses_without_unit.tafsir_ibn_kathir_ar].sort((a, b) => a - b), [16], "ibn kathir honest 404 gap [16]");
    assert.equal(s86.units_per_work.tafsir_qurtubi, 17, "qurtubi 17/17");
    assert.equal(s86.units_per_work.tafsir_majma_albayan, 17, "majma 17/17 (9 anchored + 8 merged, vol 10 pp.712-716, head TOP p.712, 86:17 the LAST ayah, A'la head opens p.717)");
    assert.equal(s86.units_per_work.tafsir_al_qummi, 17, "qummi 17/17 (12 anchored + 5 pericope-bounded merged recoveries, ZERO honest gaps — THIRD full-Qummi surah after 83/84; (415,416) head-cut byte-identical to OVERRIDES[85].cut + cut at the A'la head char 1123 of p.416)");
    assert.equal((s86.verses_without_unit.tafsir_al_qummi || []).length, 0, "qummi zero honest gaps on surah 86 (key omitted when gapless)");
    assert.equal(s86.units_per_work.tafsir_al_mizan, 17, "al-mizan 17/17 (15 anchored + 2 merged, vol 20 pp.257-263, HEAD_CUT at Tariq head p.257 + END_CUT at A'la head p.263)");
    assert.equal((s86.verses_without_unit.tafsir_al_mizan || []).length, 0, "mizan zero honest gaps on surah 86 (key omitted when gapless)");
    assert.equal(s86.units_per_work.tafsir_kenz_al_daqaiq, 0, "kenz work-scope gap (1407 print hosts surahs 1-4 only)");
    assert.equal(s86.units_per_work.tafsir_al_ayyashi, 0, "ayyashi work-scope gap (print covers surahs 1-18 only)");
    // Surah 87 (Al-A'la) onboarded 2026-12-11 (session 29): ayah count derived
    // from the pinned Tanzil substrate FIRST (sura index=87 -> 19 ayat) — all
    // three print heads agree (Qummi '87' marker + 'سُورَةُ الْأَعْلَى
    // مَكِّيَّةٌ آيَاتُهَا تِسْعَ عَشْرَةَ 19' MID-p.416 char 1123 via
    // folded-coordinate back-mapping — the folded form spells 'سوره الاعلي',
    // typed الاعلى count=0, the ى->ي fold trap this session; Majma '(87) سورة
    // الأعلى مكية و آياتها تسع عشرة (19)' TOP p.717 head-marker char 6; Mizan
    // '( سورة الأعلى مكية وهي تسع عشرة آية )' char 114 MID-p.263); scaffold
    // 19/19 fold-verified zero mismatches, mushaf pages 591-592. Spans
    // probe-walked BEFORE fetch: Qummi (416,417) head-ONLY override — the 87
    // head sits MID-p.416 with the 86 بحث tail preceding -> head-cut needle
    // byte-identical to OVERRIDES[86].cut (one line two roles), NO end cut
    // needed (TOC plan end 417 exact; the MARKER-LESS Ghashiyah head
    // 'سُورَةُ الْغَاشِيَةٍ' sits at char 0 of p.418 outside the span — the
    // session-22 Takwir class; print count 26 = Tanzil surah-88); Majma vol 10
    // pp.717-722 (head TOP p.717, 87 refs pp.719-722 incl. 87:18 max surfaced,
    // Ghashiyah head opens p.723 431-byte pure head page — no cut); Mizan vol
    // 20 pp.263-272 (HEAD_CUT '( سورة الأعلى' — same needle as END_CUT[86] one
    // line two roles; END_CUT '( سورة الغاشية' char 224 of p.272, print count
    // 26 parsed from the wa-prefixed compound 'ست وعشرون'; NEXT_OPENER (88,1)).
    // Sunni fill 57 fetches with ZERO new upstream 404s (the eleven documented
    // keys are all pre-87, retried, honest); Qummi 13 anchored + 5 merged
    // recoveries 87:5/10/11/16/17 = 18/19 (ONE honest gap 87:2); Majma
    // 11 anchored + 8 merged = 19/19; Mizan 19/19 anchored ZERO flags (the
    // first fully-anchored Mizan span since 83).
    assert.ok(surahs.includes("87"), "Al-A'la (87) present after session-29 onboarding");
    const s87 = payload.surahs["87"];
    assert.equal(s87.name_en, "Al-A'la");
    assert.equal(s87.ayahs.length, 19);
    assert.equal(s87.units_per_work.tafsir_tabari, 19, "tabari 19/19 (zero new upstream 404s)");
    assert.equal(s87.units_per_work.tafsir_ibn_kathir_ar, 19, "ibn kathir 19/19 (zero new upstream 404s)");
    assert.equal(s87.units_per_work.tafsir_qurtubi, 19, "qurtubi 19/19");
    assert.equal(s87.units_per_work.tafsir_majma_albayan, 19, "majma 19/19 (11 anchored + 8 merged, vol 10 pp.717-722, head TOP p.717 char 6, 87:18 max surfaced ref, Ghashiyah head opens p.723)");
    assert.equal(s87.units_per_work.tafsir_al_qummi, 18, "qummi 18/19 (13 anchored + 5 pericope-bounded merged recoveries 87:5/10/11/16/17; (416,417) head-only override — head byte-identical to OVERRIDES[86].cut, NO end cut: the marker-less Ghashiyah head sits at char 0 of p.418 outside the exact TOC plan end 417)");
    assert.deepEqual([...s87.verses_without_unit.tafsir_al_qummi].sort((a, b) => a - b), [2], "qummi honest gap [2] (the Najaf print discusses without reproducing)");
    assert.equal(s87.units_per_work.tafsir_al_mizan, 19, "al-mizan 19/19 (19 anchored ZERO flags — the first fully-anchored Mizan span since 83, vol 20 pp.263-272, HEAD_CUT at A'la head p.263 + END_CUT at Ghashiyah head p.272)");
    assert.equal((s87.verses_without_unit.tafsir_al_mizan || []).length, 0, "mizan zero honest gaps on surah 87 (key omitted when gapless)");
    assert.equal(s87.units_per_work.tafsir_kenz_al_daqaiq, 0, "kenz work-scope gap (1407 print hosts surahs 1-4 only)");
    assert.equal(s87.units_per_work.tafsir_al_ayyashi, 0, "ayyashi work-scope gap (print covers surahs 1-18 only)");
    // Surah 88 (Al-Ghashiyah) onboarded 2026-12-12 (session 30): ayah count derived
    // from the pinned Tanzil substrate FIRST (sura index=88 -> 26 ayat) — all
    // three print heads agree (Qummi MARKER-LESS 'سُورَةُ الْغَاشِيَةٍ مَكِّيَّةٌ
    // آيَاتُهَا سِتٌّ وَ عِشْرُونَ 26' at CHAR 0 of served p.418 — the session-22
    // Takwir-class marker-less head, nothing precedes it — extracted via folded
    // 'سوره الغاشيه', typed forms count=0, the documented extract-never-type trap;
    // Majma '(88) سورة الغاشية مكية و آياتها ست و عش(رون)' TOP p.723 head-marker
    // char 6 (431-byte pure head page, session-29 evidence); Mizan '( سورة الغاشية
    // مكية وهي ست وعشرون آية )' char 224 MID-p.272, wa-prefixed compound
    // 'ست وعشرون' parsed by the extended words_count); scaffold 26/26
    // fold-verified zero mismatches, mushaf page 592. Spans probe-walked BEFORE
    // fetch: Qummi (418,419) — the Fajr head '89 سُورَةُ الْفَجْرِ مَكِّيَّةٌ
    // آيَاتُهَا ثَلاثُونَ 30' sits MID-p.419 char 1059 (print count 30 = Tanzil
    // surah-89 count; the Fajr pericope 1-5 TOC-starts the SAME page) -> hi=419
    // (belt-and-suspenders: TOC plan end already 419) + cut needle, NO head key
    // (head at char 0); both needles count=1 in the pp.418-419 blob, leak-check
    // pp.420+ clean; Majma vol 10 pp.723-729 (head TOP p.723, 88 refs pp.725-729
    // incl. 88:26 the LAST ayah, Fajr head opens p.730 671-byte pure head page —
    // no cut); Mizan vol 20 pp.272-277 (HEAD_CUT '( سورة الغاشية' — same needle
    // as END_CUT[87] one line two roles, byte-identity asserted; END_CUT
    // '( سورة الفجر' char 951 of p.277 MID-PAGE; NEXT_OPENER (89,1)).
    // Sunni fill 78 fetches with ZERO new upstream 404s (the eleven documented
    // keys are all pre-88, retried, honest); Qummi 23 anchored + 2 merged
    // recoveries 88:9/88:12 = 25/26 (ONE honest gap 88:10); Majma 16 anchored +
    // 10 merged = 26/26; Mizan 23 anchored + 3 merged 88:6/7/10 = 26/26.
    assert.ok(surahs.includes("88"), "Al-Ghashiyah (88) present after session-30 onboarding");
    const s88 = payload.surahs["88"];
    assert.equal(s88.name_en, "Al-Ghashiyah");
    assert.equal(s88.ayahs.length, 26);
    assert.equal(s88.units_per_work.tafsir_tabari, 26, "tabari 26/26 (zero new upstream 404s)");
    assert.equal(s88.units_per_work.tafsir_ibn_kathir_ar, 26, "ibn kathir 26/26 (zero new upstream 404s)");
    assert.equal(s88.units_per_work.tafsir_qurtubi, 26, "qurtubi 26/26");
    assert.equal(s88.units_per_work.tafsir_majma_albayan, 26, "majma 26/26 (16 anchored + 10 merged, vol 10 pp.723-729, head TOP p.723 char 6, 88:26 the LAST ayah surfaced p.729, Fajr head opens p.730)");
    assert.equal(s88.units_per_work.tafsir_al_qummi, 25, "qummi 25/26 (23 anchored + 2 pericope-bounded merged recoveries 88:9/88:12; (418,419) override — NO head key (marker-less head at char 0 of p.418), cut at the Fajr head MID-p.419 char 1059)");
    assert.deepEqual([...s88.verses_without_unit.tafsir_al_qummi].sort((a, b) => a - b), [10], "qummi honest gap [10] (the Najaf print discusses without reproducing)");
    assert.equal(s88.units_per_work.tafsir_al_mizan, 26, "al-mizan 26/26 (23 anchored + 3 merged 88:6/7/10, vol 20 pp.272-277, HEAD_CUT at Ghashiyah head p.272 + END_CUT at Fajr head p.277 MID-PAGE)");
    assert.equal((s88.verses_without_unit.tafsir_al_mizan || []).length, 0, "mizan zero honest gaps on surah 88 (key omitted when gapless)");
    assert.equal(s88.units_per_work.tafsir_kenz_al_daqaiq, 0, "kenz work-scope gap (1407 print hosts surahs 1-4 only)");
    assert.equal(s88.units_per_work.tafsir_al_ayyashi, 0, "ayyashi work-scope gap (print covers surahs 1-18 only)");
    // Surah 89 (Al-Fajr) onboarded 2026-12-11 (session 31): ayah count derived
    // from the pinned Tanzil substrate FIRST (sura index=89 -> 30 ayat) — all
    // three print heads agree (Qummi MARKER'D '89 سُورَةُ الْفَجْرِ مَكِّيَّةٌ
    // آيَاتُهَا ثَلاثُونَ 30' MID-p.419 char 1059 — the session-30 pinned
    // evidence, extracted via folded coordinates, typed forms count=0, the
    // documented extract-never-type trap; Majma '(89) سورة الفجر مكية و آياتها
    // ثلاثون' TOP p.730 head-marker char 6 (671-byte pure head page, session-30
    // evidence); Mizan '( سورة الفجر مكية وهي ثلاثون آية )' char 951 MID-p.277);
    // scaffold 30/30 fold-verified zero mismatches, mushaf pages 593-594. Spans
    // probe-walked BEFORE fetch: Qummi (419,422) — the 88:22-26 tail precedes the
    // marker'd Fajr head MID-p.419 -> "head" key (keep-FROM-needle, the
    // session-23 surah-81 class) + hi=422 with cut at the Balad head '90 سُورَةُ
    // الْبَلَدِ مَكِّيّةٌ آيَاتُهَا عِشْرُونَ 20' MID-p.422 char 740 (print count
    // 20 = Tanzil surah-90; the 89:27-30 pericope TOC-starts p.422); both
    // needles count=1 in the pp.419-422 blob, leak-check p.423 clean; Majma vol 10
    // pp.730-742 (head TOP p.730, refs pp.732-742, first walk stopped p.742 with
    // 89 refs running and was extended once, Balad head opens p.743 495-byte pure
    // head page — no cut); Mizan vol 20 pp.277-288 (HEAD_CUT '( سورة الفجر' —
    // same needle as END_CUT[88] one line two roles, byte-identity asserted;
    // END_CUT '( سورة البلد' char 444 of p.288 MID-PAGE; NEXT_OPENER (90,1)).
    // Sunni fill 90 fetches with ZERO new upstream 404s (the eleven documented
    // keys are all pre-89, retried, honest); the Sunni text-substrate rebuild ran
    // BEFORE the eshia fetches (the Mizan fetcher self-seeds its per-verse
    // targets from the Sunni text/ substrates); Qummi 22 anchored + 4 merged
    // recoveries = 26/30 (FOUR honest gaps 89:11/89:12/89:13/89:24); Majma
    // 18 anchored + 12 merged = 30/30; Mizan 22 anchored + 4 merged
    // 89:7/11/12/26 = 30/30.
    assert.ok(surahs.includes("89"), "Al-Fajr (89) present after session-31 onboarding");
    const s89 = payload.surahs["89"];
    assert.equal(s89.name_en, "Al-Fajr");
    assert.equal(s89.ayahs.length, 30);
    assert.equal(s89.units_per_work.tafsir_tabari, 30, "tabari 30/30 (zero new upstream 404s)");
    assert.equal(s89.units_per_work.tafsir_ibn_kathir_ar, 30, "ibn kathir 30/30 (zero new upstream 404s)");
    assert.equal(s89.units_per_work.tafsir_qurtubi, 30, "qurtubi 30/30");
    assert.equal(s89.units_per_work.tafsir_majma_albayan, 30, "majma 30/30 (18 anchored + 12 merged, vol 10 pp.730-742, head TOP p.730 char 6, Balad head opens p.743 495-byte pure head page)");
    assert.equal(s89.units_per_work.tafsir_al_qummi, 26, "qummi 26/30 (22 anchored + 4 pericope-bounded merged recoveries; (419,422) override — head '89 سُورَةُ الْفَجْرِ مَكِّيَّةٌ' MID-p.419 char 1059 (marker'd, keep-FROM-needle: the 88:22-26 tail precedes), cut at the Balad head '90 سُورَةُ الْبَلَدِ مَكِّيّةٌ' MID-p.422 char 740)");
    assert.deepEqual([...s89.verses_without_unit.tafsir_al_qummi].sort((a, b) => a - b), [11, 12, 13, 24], "qummi honest gaps [11,12,13,24] (the Najaf print discusses without reproducing)");
    assert.equal(s89.units_per_work.tafsir_al_mizan, 30, "al-mizan 30/30 (22 anchored + 4 merged 89:7/11/12/26, vol 20 pp.277-288, HEAD_CUT at Fajr head p.277 + END_CUT at Balad head p.288 MID-PAGE)");
    assert.equal((s89.verses_without_unit.tafsir_al_mizan || []).length, 0, "mizan zero honest gaps on surah 89 (key omitted when gapless)");
    assert.equal(s89.units_per_work.tafsir_kenz_al_daqaiq, 0, "kenz work-scope gap (1407 print hosts surahs 1-4 only)");
    assert.equal(s89.units_per_work.tafsir_al_ayyashi, 0, "ayyashi work-scope gap (print covers surahs 1-18 only)");
    // Session 32 (2026-12-12): Al-Balad (90) joins the KB — 29 surahs /
    // 1,267 verses / KB 7,190. Ayah count 20 (substrate-derived FIRST, all
    // three print heads agree: Qummi marker'd '90 سُورَةُ الْبَلَدِ
    // مَكِّيّةٌ آيَاتُهَا عِشْرُونَ 20' MID-p.422 char 740, Majma '(90)
    // سورة البلد مكية و آياتها عشرون' TOP p.743 char 6 495-byte pure head
    // page, Mizan '( سورة البلد مكية وهي عشرون آية )' char 444 MID-p.288).
    // Sunni fill 60 fetches with ZERO new upstream 404s (the eleven
    // documented keys are all pre-90, retried, honest); the Sunni
    // text-substrate rebuild ran BEFORE the eshia fetches (the Mizan
    // fetcher self-seeds its per-verse targets from the Sunni text/
    // substrates); Qummi 16 anchored + 4 pericope-bounded merged
    // recoveries 90:3/9/13/14 = 20/20 (ZERO honest gaps — the FOURTH
    // full-Qummi surah after 83/84/86; head-ONLY override, the session-29
    // surah-87 class: head byte-identical to OVERRIDES[89].cut one line
    // two roles, NO hi override, NO end cut — the marker-less Shams head
    // sits at char 0 of p.424 outside the TOC plan end 423); Majma
    // 11 anchored + 9 merged = 20/20 (vol 10 pp.743-751, 90:20 the LAST
    // ayah on p.751, Shams head opens p.752 — no cut); Mizan 18 anchored +
    // 2 merged 90:14/90:15 = 20/20 (vol 20 pp.288-295, HEAD_CUT at Balad
    // head p.288 one line two roles with END_CUT[89], END_CUT at Shams
    // head p.295 MID-PAGE, NEXT_OPENER (91,1)).
    assert.ok(surahs.includes("90"), "Al-Balad (90) present after session-32 onboarding");
    const s90 = payload.surahs["90"];
    assert.equal(s90.name_en, "Al-Balad");
    assert.equal(s90.ayahs.length, 20);
    assert.equal(s90.units_per_work.tafsir_tabari, 20, "tabari 20/20 (zero new upstream 404s)");
    assert.equal(s90.units_per_work.tafsir_ibn_kathir_ar, 20, "ibn kathir 20/20 (zero new upstream 404s)");
    assert.equal(s90.units_per_work.tafsir_qurtubi, 20, "qurtubi 20/20");
    assert.equal(s90.units_per_work.tafsir_majma_albayan, 20, "majma 20/20 (11 anchored + 9 merged, vol 10 pp.743-751, head TOP p.743 char 6, 90:20 the LAST ayah on p.751, Shams head opens p.752 792-byte page — no cut)");
    assert.equal(s90.units_per_work.tafsir_al_qummi, 20, "qummi 20/20 (16 anchored + 4 pericope-bounded merged recoveries 90:3/9/13/14 — the FOURTH full-Qummi surah after 83/84/86; head-ONLY override (session-29 surah-87 class) — head '90 سُورَةُ الْبَلَدِ مَكِّيّةٌ' MID-p.422 char 740 (marker'd, keep-FROM-needle: the 89:27-28 tail precedes), byte-identical to OVERRIDES[89].cut, NO hi override, NO end cut — the marker-less Shams head sits at char 0 of p.424 outside the TOC plan end 423)");
    assert.equal((s90.verses_without_unit.tafsir_al_qummi || []).length, 0, "qummi zero honest gaps on surah 90 (key omitted when gapless)");
    assert.equal(s90.units_per_work.tafsir_al_mizan, 20, "al-mizan 20/20 (18 anchored + 2 merged 90:14/90:15, vol 20 pp.288-295, HEAD_CUT at Balad head p.288 one line two roles with END_CUT[89], END_CUT at Shams head p.295 MID-PAGE char 1194, NEXT_OPENER (91,1))");
    assert.equal((s90.verses_without_unit.tafsir_al_mizan || []).length, 0, "mizan zero honest gaps on surah 90 (key omitted when gapless)");
    assert.equal(s90.units_per_work.tafsir_kenz_al_daqaiq, 0, "kenz work-scope gap (1407 print hosts surahs 1-4 only)");
    assert.equal(s90.units_per_work.tafsir_al_ayyashi, 0, "ayyashi work-scope gap (print covers surahs 1-18 only)");
    // Session 33 (2026-12-13): Ash-Shams (91) joins the KB — 30 surahs /
    // 1,282 verses / KB 7,277. Ayah count 15 (substrate-derived FIRST, all
    // three print heads agree: Qummi MARKER-LESS 'سُورَةُ الشَّمْسِ
    // مَكِّيَّةٌ آيَاتُهَا خَمْسَ عَشْرَةَ 15' at CHAR 0 of p.424 — the
    // session-32 pinned evidence re-verified by the probe, Majma '(91)
    // سورة الشمس مكية و آياتها خمس عشرة' TOP p.752 char 6, Mizan
    // '( سورة الشمس مكية وهي خمس عشرة آية )' char 1194 MID-p.295).
    // Sunni fill 45 fetches with ZERO new upstream 404s (the twelve
    // documented 404/empty keys are all pre-91, retried, honest); Qummi
    // 12 anchored with 3 honest gaps 91:5/91:6/91:13 kept (the cat2 merged
    // recovery was attempted 2026-12-13 and none of the three is
    // recoverable — the print's TOC pericope for these verses is not inside
    // the cached pp.424-425 span; head+cut override, the session-23 surah-81
    // class with a SPILL TWIST: the TOC plan (424,424) under-counts the
    // 91:14-15 tail which spills onto p.425 up to the MARKER'D Layl head
    // '92 سُورَةُ اللَّيْلِ مَكِّيَّةٌ' at orig char 146 -> hi=425 + keep-TO
    // cut at the Layl needle, byte-identical to the future OVERRIDES[92].head
    // one line two roles); Majma 5 anchored + 10 merged = 15/15 (vol 10
    // pp.752-756, Layl head opens p.757 — a 313-byte pure head page — no
    // cut); Mizan 13 anchored + 2 merged 91:5/91:6 = 15/15 (vol 20
    // pp.295-301, HEAD_CUT one line two roles with END_CUT[90], END_CUT at
    // the Layl head p.301 MID-PAGE char 694, NEXT_OPENER (92,1)).
    assert.ok(surahs.includes("91"), "Ash-Shams (91) present after session-33 onboarding");
    const s91 = payload.surahs["91"];
    assert.equal(s91.name_en, "Ash-Shams");
    assert.equal(s91.ayahs.length, 15);
    assert.equal(s91.units_per_work.tafsir_tabari, 15, "tabari 15/15 (zero new upstream 404s)");
    assert.equal(s91.units_per_work.tafsir_ibn_kathir_ar, 15, "ibn kathir 15/15 (zero new upstream 404s)");
    assert.equal(s91.units_per_work.tafsir_qurtubi, 15, "qurtubi 15/15");
    assert.equal(s91.units_per_work.tafsir_majma_albayan, 15, "majma 15/15 (5 anchored + 10 merged, vol 10 pp.752-756, head TOP p.752 char 6, Layl head opens p.757 313-byte pure head page — no cut)");
    assert.equal(s91.units_per_work.tafsir_al_qummi, 12, "qummi 12/15 (12 anchored; head+cut override (session-23 surah-81 class with a spill twist) — MARKER-LESS Shams head at CHAR 0 of p.424 'سُورَةُ الشَّمْسِ مَكِّيَّةٌ' (print count 15 = Tanzil surah-91), the 91:14-15 tail spills onto p.425 up to the MARKER'D Layl head '92 سُورَةُ اللَّيْلِ مَكِّيَّةٌ' at orig char 146 (print 21 = Tanzil surah-92) -> hi=425 + keep-TO cut at the Layl needle, byte-identical to the future OVERRIDES[92].head, one line two roles; both needles count=1 in the pp.424-425 blob)");
    assert.deepEqual([...s91.verses_without_unit.tafsir_al_qummi].sort((a, b) => a - b), [5, 6, 13], "qummi honest gaps [5,6,13] deepEqual (cat2 merged recovery attempted 2026-12-13, none recoverable from the cached span)");
    assert.equal(s91.units_per_work.tafsir_al_mizan, 15, "al-mizan 15/15 (13 anchored + 2 merged 91:5/91:6, vol 20 pp.295-301, HEAD_CUT at Shams head p.295 MID-PAGE char 1194 one line two roles with END_CUT[90], END_CUT at Layl head p.301 MID-PAGE char 694, NEXT_OPENER (92,1))");
    assert.equal((s91.verses_without_unit.tafsir_al_mizan || []).length, 0, "mizan zero honest gaps on surah 91 (key omitted when gapless)");
    assert.equal(s91.units_per_work.tafsir_kenz_al_daqaiq, 0, "kenz work-scope gap (1407 print hosts surahs 1-4 only)");
    assert.equal(s91.units_per_work.tafsir_al_ayyashi, 0, "ayyashi work-scope gap (print covers surahs 1-18 only)");
    // Session 34 (2026-12-13): Al-Layl (92) joins the KB — 31 surahs /
    // 1,303 verses / KB 7,397. Ayah count 21 (substrate-derived FIRST, all
    // three print heads agree: Qummi MARKER'D '92 سُورَةُ اللَّيْلِ
    // مَكِّيَّةٌ آيَاتُهَا إِحْدَى وَ عِشْرُونَ 21' MID-p.425 char 143 —
    // the needle BYTE-IDENTICAL to OVERRIDES[91].cut one line two roles,
    // Majma '(92) سورة الليل مكية و آياتها إحدى و عشر' TOP p.757 — the
    // print's own head-line 'إحدى و عشر' (11) is an upstream print anomaly,
    // Tanzil surah-92 = 21, informational only, Mizan '( سورة الليل مكية
    // وهي إحدى وعشرون آية )' char 694 MID-p.301).
    // Sunni fill 63 fetches with ZERO new upstream 404s (the twelve
    // documented 404/empty keys are all pre-92, retried, honest); Qummi
    // 15 anchored with SIX honest gaps 92:4/92:6/92:9/92:13/92:18/92:21
    // kept (the cat2 merged recovery was attempted 2026-12-13 and none of
    // the six pericopes is inside the cached pp.425-426 span; head-ONLY
    // override, the session-32 surah-90 class: the MARKER'D Layl head sits
    // MID-p.425 with the 91:14-15 tail preceding (keep-FROM-needle), NO hi
    // override, NO end cut — the MARKER-LESS Dhuha head 'سُورَةُ الضُّحَى
    // مَكِّيَّةٌ' (print count 11 = Tanzil surah-93) sits at CHAR 0 of
    // p.427 OUTSIDE the TOC plan end 426; the folded Dhuha needle is
    // 'سوره الضحي' — the documented ى->ي fold trap, extract-never-type);
    // Majma 9 anchored + 12 merged = 21/21 (vol 10 pp.757-761, Layl head
    // TOP p.757 — a 313-byte pure head page — refs pp.759-761 incl. 92:20
    // the LAST ayah surfaced on p.761, Dhuha head opens p.762 — a 510-byte
    // pure head page — no cut); Mizan 17 anchored + 4 merged 92:5/92:8/
    // 92:9/92:10 = 21/21 (vol 20 pp.301-309, HEAD_CUT one line two roles
    // with END_CUT[91], END_CUT at the Dhuha head p.309 MID-PAGE char 1105,
    // NEXT_OPENER (93,1)).
    assert.ok(surahs.includes("92"), "Al-Layl (92) present after session-34 onboarding");
    const s92 = payload.surahs["92"];
    assert.equal(s92.name_en, "Al-Layl");
    assert.equal(s92.ayahs.length, 21);
    assert.equal(s92.units_per_work.tafsir_tabari, 21, "tabari 21/21 (zero new upstream 404s)");
    assert.equal(s92.units_per_work.tafsir_ibn_kathir_ar, 21, "ibn kathir 21/21 (zero new upstream 404s)");
    assert.equal(s92.units_per_work.tafsir_qurtubi, 21, "qurtubi 21/21");
    assert.equal(s92.units_per_work.tafsir_majma_albayan, 21, "majma 21/21 (9 anchored + 12 merged 92:1/2/3/6/8/9/11/13/16/17/19/21, vol 10 pp.757-761, head TOP p.757 char 6 — a 313-byte pure head page, refs pp.759-761 incl. 92:20 the LAST ayah surfaced on p.761, Dhuha head opens p.762 510-byte pure head page — no cut)");
    assert.equal(s92.units_per_work.tafsir_al_qummi, 15, "qummi 15/21 (15 anchored 'ns'; head-ONLY override (session-32 surah-90 class) — MARKER'D Layl head '92 سُورَةُ اللَّيْلِ مَكِّيَّةٌ' MID-p.425 char 143 (print count 21 = Tanzil surah-92), the needle BYTE-IDENTICAL to OVERRIDES[91].cut one line two roles, keep-FROM-needle with the 91:14-15 tail preceding, NO hi override, NO end cut — the MARKER-LESS Dhuha head 'سُورَةُ الضُّحَى مَكِّيَّةٌ' (print count 11 = Tanzil surah-93) sits at CHAR 0 of p.427 OUTSIDE the TOC plan end 426; head needle count=1 in the pp.425-426 blob)");
    assert.deepEqual([...s92.verses_without_unit.tafsir_al_qummi].sort((a, b) => a - b), [4, 6, 9, 13, 18, 21], "qummi honest gaps [4,6,9,13,18,21] deepEqual (cat2 merged recovery attempted 2026-12-13, none of the six pericopes is inside the cached pp.425-426 span)");
    assert.equal(s92.units_per_work.tafsir_al_mizan, 21, "al-mizan 21/21 (17 anchored + 4 merged 92:5/92:8/92:9/92:10, vol 20 pp.301-309, HEAD_CUT at Layl head p.301 MID-PAGE char 694 one line two roles with END_CUT[91], END_CUT at Dhuha head p.309 MID-PAGE char 1105, NEXT_OPENER (93,1))");
    assert.equal((s92.verses_without_unit.tafsir_al_mizan || []).length, 0, "mizan zero honest gaps on surah 92 (key omitted when gapless)");
    assert.equal((s92.verses_without_unit.tafsir_majma_albayan || []).length, 0, "majma zero honest gaps on surah 92 (key omitted when gapless)");
    assert.equal(s92.units_per_work.tafsir_kenz_al_daqaiq, 0, "kenz work-scope gap (1407 print hosts surahs 1-4 only)");
    assert.equal(s92.units_per_work.tafsir_al_ayyashi, 0, "ayyashi work-scope gap (print covers surahs 1-18 only)");

    // Session 35 (2026-12-13): Ad-Duhaa (93) joins the KB — 32 surahs /
    // 1,314 verses / KB 7,463. Ayah count 11 (substrate-derived FIRST, all
    // three print heads agree: Qummi MARKER-LESS 'سُورَةُ الضُّحَى
    // مَكِّيَّةٌ آيَاتُهَا إِحْدَى عَشْرَةَ 11' at CHAR 0 of p.427 —
    // session-34 pinned evidence re-verified by the probe, Majma '(93)
    // سورة الضحى مكية و آياتها إحدى عشرة' TOP p.762 char 6 — print count
    // 11 = Tanzil surah-93, NO upstream anomaly this time, Mizan
    // '( سورة الضحى مكية أو مدنية وهي إحدى عشرة آية )' char 1105 MID-p.309).
    // Sunni fill 33 fetches with ZERO new upstream 404s (the twelve
    // documented 404/empty keys are all pre-93, retried, honest); Qummi
    // 10 anchored + ONE cat2 merged recovery of 93:1 RECOVERED (the
    // pericope carries anchored verses 2-11 so the window opens at the
    // 93:2 anchored boundary — the page-fallback variant NOT needed) =
    // 11/11 ZERO honest gaps, the FIFTH full-Qummi surah after 83/84/86/90
    // (hi+cut override, the session-20 surah-78 class with NO head key:
    // the span's first page p.427 STARTS with the MARKER-LESS Dhuha head
    // so no start truncation, and the MARKER'D Sharh head '94 سُورَةُ
    // الْإِنْشِرَاحِ مَكِّيَّةٌ' (print count 8 = Tanzil surah-94, the
    // print's Inshirah spelling) sits MID-p.428 at orig char 585 — the 93
    // tail (the Abu Jarud riwaya on 'ما وَدَّعَكَ رَبُّكَ وَ ما قَلى' =
    // 93:3) SPILLS onto p.428 -> hi=428 + keep-TO cut at the Sharh needle,
    // count=1 in the pp.427-428 blob, leak-checks clean);
    // Majma 3 anchored + 8 merged = 11/11 (vol 10 pp.762-768, Dhuha head
    // TOP p.762 — a 510-byte pure head page — refs pp.764-768 incl. 93:9/
    // 93:11, Sharh head opens p.769 — a 760-byte pure head page — no cut);
    // Mizan 11/11 ALL anchored, zero merged, zero honest gaps (vol 20
    // pp.309-313, HEAD_CUT one line two roles with END_CUT[92], END_CUT
    // '( سورة ألم نشرح' — the print's Alam-Nashrah spelling, TWO name
    // words — p.313 MID-PAGE char 749, NEXT_OPENER (94,1)).
    assert.ok(surahs.includes("93"), "Ad-Duhaa (93) present after session-35 onboarding");
    const s93 = payload.surahs["93"];
    assert.equal(s93.name_en, "Ad-Duhaa");
    assert.equal(s93.ayahs.length, 11);
    assert.equal(s93.units_per_work.tafsir_tabari, 11, "tabari 11/11 (zero new upstream 404s)");
    assert.equal(s93.units_per_work.tafsir_ibn_kathir_ar, 11, "ibn kathir 11/11 (zero new upstream 404s)");
    assert.equal(s93.units_per_work.tafsir_qurtubi, 11, "qurtubi 11/11");
    assert.equal(s93.units_per_work.tafsir_majma_albayan, 11, "majma 11/11 (3 anchored + 8 merged 93:1/2/3/5/6/7/8/10, vol 10 pp.762-768, head TOP p.762 char 6 — a 510-byte pure head page, refs pp.764-768 incl. 93:9/93:11, Sharh head opens p.769 760-byte pure head page — no cut)");
    assert.equal(s93.units_per_work.tafsir_al_qummi, 11, "qummi 11/11 (10 anchored + ONE cat2 merged recovery of 93:1 — the pericope carries anchored verses 2-11 so the window opens at the 93:2 anchored boundary, page-fallback variant NOT needed; FIFTH full-Qummi surah after 83/84/86/90; hi+cut override (session-20 surah-78 class, NO head key) — MARKER-LESS Dhuha head at CHAR 0 of p.427 (session-34 pinned), MARKER'D Sharh head '94 سُورَةُ الْإِنْشِرَاحِ مَكِّيَّةٌ' (print count 8 = Tanzil surah-94, Inshirah spelling) MID-p.428 char 585, the 93 tail — the Abu Jarud riwaya on 93:3 — spills onto p.428 -> hi=428 + keep-TO cut, cut count=1 in the pp.427-428 blob, leak-checks clean)");
    assert.equal((s93.verses_without_unit.tafsir_al_qummi || []).length, 0, "qummi zero honest gaps on surah 93 (93:1 RECOVERED via cat2 merged recovery; key omitted when gapless)");
    assert.equal(s93.units_per_work.tafsir_al_mizan, 11, "al-mizan 11/11 (ALL anchored, zero merged, zero honest gaps, vol 20 pp.309-313, HEAD_CUT at Dhuha head p.309 MID-PAGE char 1105 one line two roles with END_CUT[92], END_CUT '( سورة ألم نشرح' — the print's Alam-Nashrah spelling, TWO name words — p.313 MID-PAGE char 749, NEXT_OPENER (94,1))");
    assert.equal((s93.verses_without_unit.tafsir_al_mizan || []).length, 0, "mizan zero honest gaps on surah 93 (key omitted when gapless)");
    assert.equal((s93.verses_without_unit.tafsir_majma_albayan || []).length, 0, "majma zero honest gaps on surah 93 (key omitted when gapless)");
    assert.equal(s93.units_per_work.tafsir_kenz_al_daqaiq, 0, "kenz work-scope gap (1407 print hosts surahs 1-4 only)");
    assert.equal(s93.units_per_work.tafsir_al_ayyashi, 0, "ayyashi work-scope gap (print covers surahs 1-18 only)");
    // Session 36 (2026-12-13): Ash-Sharh (94) joins the KB — 33 surahs /
    // 1,322 verses / KB 7,511. Ayah count 8 (substrate-derived FIRST, all
    // three print heads agree: Qummi MARKER'D '94 سُورَةُ الْإِنْشِرَاحِ
    // مَكِّيَّةٌ' MID-p.428 char 585 — the needle BYTE-IDENTICAL to
    // OVERRIDES[93].cut one line two roles, Majma '(94) سورة الشرح' TOP
    // p.769, Mizan '( سورة ألم نشرح' char 749 p.313).
    // Sunni fill 24 fetches with ZERO new upstream 404s (the twelve
    // documented 404/empty keys are all pre-94, retried, honest); Qummi
    // 8/8 ALL anchored — the SIXTH full-Qummi surah after 83/84/86/90/93
    // via the COMPOSITE head+hi+cut override class; Majma 2 anchored + 6
    // merged = 8/8 (vol 10 pp.769-773, Tin head opens p.774 — no cut);
    // Mizan 5 anchored + 3 merged 94:3/7/8 = 8/8 (vol 20 pp.313-318,
    // HEAD_CUT one line two roles with END_CUT[93], END_CUT '( سورة التين'
    // p.318 char 761, NEXT_OPENER (95,1)).
    assert.ok(surahs.includes("94"), "Ash-Sharh (94) present after session-36 onboarding");
    const s94 = payload.surahs["94"];
    assert.equal(s94.name_en, "Ash-Sharh");
    assert.equal(s94.ayahs.length, 8);
    assert.equal(s94.units_per_work.tafsir_tabari, 8, "tabari 8/8 (zero new upstream 404s)");
    assert.equal(s94.units_per_work.tafsir_ibn_kathir_ar, 8, "ibn kathir 8/8 (zero new upstream 404s)");
    assert.equal(s94.units_per_work.tafsir_qurtubi, 8, "qurtubi 8/8");
    assert.equal(s94.units_per_work.tafsir_majma_albayan, 8, "majma 8/8 (2 anchored + 6 merged 94:1/2/4/6/7/8, vol 10 pp.769-773, head TOP p.769 char 6 — a 760-byte pure head page, refs pp.770-772 incl. 94:3/94:5, Tin head opens p.774 614-byte pure head page — no cut)");
    assert.equal(s94.units_per_work.tafsir_al_qummi, 8, "qummi 8/8 ALL anchored (SIXTH full-Qummi surah after 83/84/86/90/93; head+hi+cut COMPOSITE override class — MARKER'D Sharh head '94 سُورَةُ الْإِنْشِرَاحِ مَكِّيَّةٌ' (print count 8 = Tanzil surah-94, Inshirah spelling) MID-p.428 char 585, the needle BYTE-IDENTICAL to OVERRIDES[93].cut one line two roles, keep-FROM-needle head key STARTS the span with the 93 tail preceding; MARKER'D Tin head '95 سُورَةُ التِّينِ مَكِّيَّةٌ' (print count 8 = Tanzil surah-95) MID-p.429 char 247, the 94 tail spills onto p.429 (TOC plan end 428 under-counts) -> hi=429 + keep-TO cut, head and cut needles count=1 each in the pp.428-429 blob, leak-checks clean)");
    assert.equal((s94.verses_without_unit.tafsir_al_qummi || []).length, 0, "qummi zero honest gaps on surah 94 (key omitted when gapless)");
    assert.equal(s94.units_per_work.tafsir_al_mizan, 8, "al-mizan 8/8 (5 anchored + 3 merged 94:3/7/8, vol 20 pp.313-318, HEAD_CUT at Sharh head p.313 MID-PAGE char 749 one line two roles with END_CUT[93], END_CUT '( سورة التين' p.318 MID-PAGE char 761, NEXT_OPENER (95,1))");
    assert.equal((s94.verses_without_unit.tafsir_al_mizan || []).length, 0, "mizan zero honest gaps on surah 94 (key omitted when gapless)");
    assert.equal((s94.verses_without_unit.tafsir_majma_albayan || []).length, 0, "majma zero honest gaps on surah 94 (key omitted when gapless)");
    assert.equal(s94.units_per_work.tafsir_kenz_al_daqaiq, 0, "kenz work-scope gap (1407 print hosts surahs 1-4 only)");
    assert.equal(s94.units_per_work.tafsir_al_ayyashi, 0, "ayyashi work-scope gap (print covers surahs 1-18 only)");
    // Session 37 (2026-12-13): At-Tin (95) joins the KB — 34 surahs /
    // 1,330 verses / KB 7,559. Ayah count 8 (substrate-derived FIRST, all
    // three print heads agree: Qummi MARKER'D '95 سُورَةُ التِّينِ
    // مَكِّيَّةٌ' MID-p.429 char 247 — the needle BYTE-IDENTICAL to
    // OVERRIDES[94].cut one line two roles, Majma '(95) سورة التين' TOP
    // p.774, Mizan '( سورة التين' char 761 p.318).
    // Sunni fill 24 fetches with ZERO new upstream 404s (the twelve
    // documented 404/empty keys are all pre-95, retried, honest); Qummi
    // 7 anchored + ONE cat2 merged recovery of 95:2 = 8/8 — the SEVENTH
    // full-Qummi surah after 83/84/86/90/93/94 via the COMPOSITE head+hi+cut
    // override class; UPSTREAM QUIRK recorded: the print's TOC pericope for
    // surah 95 covers ayahs 1-7 ONLY (b=7 vs Tanzil 8) — 95:8 still anchored
    // via content-grounded extension; Majma 4 anchored + 4 merged = 8/8
    // (vol 10 pp.774-777, Alaq head opens p.778 — no cut); Mizan 6 anchored
    // + 2 merged 95:1/95:2 = 8/8 (vol 20 pp.318-322, HEAD_CUT one line two
    // roles with END_CUT[94], END_CUT '( سورة العلق' p.322 char 316 — print
    // count 19 via the wa-compound words_count, NEXT_OPENER (96,1)).
    assert.ok(surahs.includes("95"), "At-Tin (95) present after session-37 onboarding");
    const s95 = payload.surahs["95"];
    assert.equal(s95.name_en, "At-Tin");
    assert.equal(s95.ayahs.length, 8);
    assert.equal(s95.units_per_work.tafsir_tabari, 8, "tabari 8/8 (zero new upstream 404s)");
    assert.equal(s95.units_per_work.tafsir_ibn_kathir_ar, 8, "ibn kathir 8/8 (zero new upstream 404s)");
    assert.equal(s95.units_per_work.tafsir_qurtubi, 8, "qurtubi 8/8");
    assert.equal(s95.units_per_work.tafsir_majma_albayan, 8, "majma 8/8 (4 anchored + 4 merged 95:1/2/3/8, vol 10 pp.774-777, head TOP p.774 char 6 — a 614-byte pure head page, refs pp.775-777 incl. 95:4-95:7, Alaq head opens p.778 490-byte pure head page — no cut)");
    assert.equal(s95.units_per_work.tafsir_al_qummi, 8, "qummi 8/8 (7 anchored + ONE cat2 merged recovery of 95:2 — the pericope carries anchored verses 1/3-7 so the window opens at the 95:1 anchored boundary, page-fallback variant NOT needed; SEVENTH full-Qummi surah after 83/84/86/90/93/94; head+hi+cut COMPOSITE override class — MARKER'D Tin head '95 سُورَةُ التِّينِ مَكِّيَّةٌ' (print count 8 = Tanzil surah-95) MID-p.429 char 247, the needle BYTE-IDENTICAL to OVERRIDES[94].cut one line two roles, keep-FROM-needle head key STARTS the span with the 94 tail preceding; MARKER'D Alaq head '96 سُورَةُ الْعَلَقِ مَكِّيَّةٌ' (print count 19 = Tanzil surah-96) MID-p.430 char 281, the 95 tail spills onto p.430 (TOC plan end 429 under-counts) -> hi=430 + keep-TO cut, head and cut needles count=1 each in the pp.429-430 blob, leak-checks clean; UPSTREAM QUIRK: the print's TOC pericope for surah 95 covers ayahs 1-7 ONLY (b=7 vs Tanzil 8) — 95:8 still anchored via content-grounded extension and carries a unit)");
    assert.equal((s95.verses_without_unit.tafsir_al_qummi || []).length, 0, "qummi zero honest gaps on surah 95 (95:2 RECOVERED via cat2 merged recovery; key omitted when gapless)");
    assert.equal(s95.units_per_work.tafsir_al_mizan, 8, "al-mizan 8/8 (6 anchored + 2 merged 95:1/95:2, vol 20 pp.318-322, HEAD_CUT at Tin head p.318 MID-PAGE char 761 one line two roles with END_CUT[94], END_CUT '( سورة العلق' p.322 MID-PAGE char 316 — print count 19 via the wa-compound words_count, NEXT_OPENER (96,1))");
    assert.equal((s95.verses_without_unit.tafsir_al_mizan || []).length, 0, "mizan zero honest gaps on surah 95 (key omitted when gapless)");
    assert.equal((s95.verses_without_unit.tafsir_majma_albayan || []).length, 0, "majma zero honest gaps on surah 95 (key omitted when gapless)");
    assert.equal(s95.units_per_work.tafsir_kenz_al_daqaiq, 0, "kenz work-scope gap (1407 print hosts surahs 1-4 only)");
    assert.equal(s95.units_per_work.tafsir_al_ayyashi, 0, "ayyashi work-scope gap (print covers surahs 1-18 only)");
    // Session 38 (2026-12-13): Al-Alaq (96) joins the KB — 35 surahs /
    // 1,349 verses / KB 7,672. Ayah count 19 (substrate-derived FIRST, all
    // three print heads agree: Qummi MARKER'D '96 سُورَةُ الْعَلَقِ
    // مَكِّيَّةٌ' MID-p.430 char 281 — the needle BYTE-IDENTICAL to
    // OVERRIDES[95].cut one line two roles, Majma '(96) سورة العلق' TOP
    // p.778, Mizan '( سورة العلق' char 316 p.322).
    // Sunni fill 57 fetches with ONE new upstream 404 (tabari 96:7
    // 'Tafsir not found for ayah' — retried live, genuine upstream hole,
    // honest gap kept); Qummi 13 anchored + SIX cat2 merged recoveries of
    // 96:7/10/11/12/16/17 = 19/19 — the EIGHTH full-Qummi surah after
    // 83/84/86/90/93/94/95 via the COMPOSITE head+hi+cut override class
    // (the Qadr head-line carries the print's sukun-on-waw spelling
    // 'سُوْرَةُ' — the documented diacritic-composition trap); Majma
    // 12 anchored + 7 merged = 19/19 (vol 10 pp.778-783, Qadr head opens
    // p.784 — no cut); Mizan 13 anchored + 6 merged = 19/19 (vol 20
    // pp.322-330, HEAD_CUT one line two roles with END_CUT[95], END_CUT
    // '( سورة القدر' p.330 char 0 PAGE-TOP, NEXT_OPENER (97,1)).
    assert.ok(surahs.includes("96"), "Al-Alaq (96) present after session-38 onboarding");
    const s96 = payload.surahs["96"];
    assert.equal(s96.name_en, "Al-'Alaq");
    assert.equal(s96.ayahs.length, 19);
    assert.equal(s96.units_per_work.tafsir_tabari, 18, "tabari 18/19 (ONE new upstream 404: 96:7 'Tafsir not found for ayah', retried live, genuine upstream hole, honest gap kept)");
    assert.equal((s96.verses_without_unit.tafsir_tabari || []).length, 1, "tabari honest gap = exactly 96:7 (upstream 404)");
    assert.equal(s96.units_per_work.tafsir_ibn_kathir_ar, 19, "ibn kathir 19/19 (zero new upstream 404s)");
    assert.equal(s96.units_per_work.tafsir_qurtubi, 19, "qurtubi 19/19");
    assert.equal(s96.units_per_work.tafsir_majma_albayan, 19, "majma 19/19 (12 anchored + 7 merged, vol 10 pp.778-783, head TOP p.778 char 6 — a 490-byte pure head page, refs pp.779-783 max surfaced 18, Qadr head opens p.784 900-byte pure head page — no cut)");
    assert.equal((s96.verses_without_unit.tafsir_majma_albayan || []).length, 0, "majma zero honest gaps on surah 96 (key omitted when gapless)");
    assert.equal(s96.units_per_work.tafsir_al_qummi, 19, "qummi 19/19 (13 anchored + SIX cat2 merged recoveries of 96:7/10/11/12/16/17 — ALL windows bounded by anchored-ayah boundaries, page-fallback variant NOT needed; EIGHTH full-Qummi surah after 83/84/86/90/93/94/95; head+hi+cut COMPOSITE override class — MARKER'D Alaq head '96 سُورَةُ الْعَلَقِ مَكِّيَّةٌ' (print count 19 = Tanzil surah-96) MID-p.430 char 281, the needle BYTE-IDENTICAL to OVERRIDES[95].cut one line two roles, keep-FROM-needle head key STARTS the span with the 95 tail preceding; MARKER'D Qadr head with the print's sukun-on-waw spelling '97 سُوْرَةُ الْقَدْرِ مَكِّيَّةٌ' (diacritic-composition trap, the session-34 Dhuha class sibling; print count 5 = Tanzil surah-97) MID-p.431 char 650, the 96 tail spills onto p.431 (TOC plan end 430 under-counts) -> hi=431 + keep-TO cut, head and cut needles count=1 each in the pp.430-431 blob, leak-checks clean)");
    assert.equal((s96.verses_without_unit.tafsir_al_qummi || []).length, 0, "qummi zero honest gaps on surah 96 (96:7/10/11/12/16/17 RECOVERED via cat2 merged recovery; key omitted when gapless)");
    assert.equal(s96.units_per_work.tafsir_al_mizan, 19, "al-mizan 19/19 (13 anchored + 6 merged 96:10/12/13/16/17/18, vol 20 pp.322-330, HEAD_CUT at Alaq head p.322 MID-PAGE char 316 one line two roles with END_CUT[95], END_CUT '( سورة القدر' p.330 char 0 PAGE-TOP — print count 5 = Tanzil surah-97, NEXT_OPENER (97,1))");
    assert.equal((s96.verses_without_unit.tafsir_al_mizan || []).length, 0, "mizan zero honest gaps on surah 96 (key omitted when gapless)");
    assert.equal(s96.units_per_work.tafsir_kenz_al_daqaiq, 0, "kenz work-scope gap (1407 print hosts surahs 1-4 only)");
    assert.equal(s96.units_per_work.tafsir_al_ayyashi, 0, "ayyashi work-scope gap (print covers surahs 1-18 only)");
    // Session 39 (2026-12-13): Al-Qadr (97) joins the KB — 36 surahs /
    // 1,354 verses / KB 7,702. Ayah count 5 (substrate-derived FIRST, all
    // three print heads agree: Qummi MARKER'D sukun-on-waw '97 سُوْرَةُ
    // الْقَدْرِ مَكِّيَّةٌ' MID-p.431 char 650 — the needle BYTE-IDENTICAL
    // to OVERRIDES[96].cut one line two roles, Majma '(97) سورة القدر' TOP
    // p.784, Mizan '( سورة القدر' CHAR 0 of p.330 PAGE-TOP).
    // Sunni fill 15 fetches with ZERO new 404s; Qummi 4 anchored + ONE cat2
    // merged recovery of 97:5 = 5/5 — the NINTH full-Qummi surah after
    // 83/84/86/90/93/94/95/96 via the COMPOSITE head+hi+cut override class
    // (the Bayyinah head '98 سُورَةُ الْبَيِّنَةِ مَدَنِيَّةٌ' MID-p.432
    // char 143, print count 8 = Tanzil surah-98; the 97 tail spills onto
    // p.432, TOC plan end 431 under-counts); Majma 4 anchored + 1 merged
    // 97:2 = 5/5 (vol 10 pp.784-790, Bayyinah head opens p.791 — no cut);
    // Mizan 5/5 ALL anchored (vol 20 pp.330-335, NO HEAD_CUT — the FIRST
    // page-top-head span of this Mizan stretch: the Qadr head sits at CHAR
    // 0 of p.330, byte-identical to END_CUT[96] one line two roles,
    // END_CUT '( سورة البينة' p.335 char 961 MID-PAGE, NEXT_OPENER (98,1)).
    assert.ok(surahs.includes("97"), "Al-Qadr (97) present after session-39 onboarding");
    const s97 = payload.surahs["97"];
    assert.equal(s97.name_en, "Al-Qadr");
    assert.equal(s97.ayahs.length, 5);
    assert.equal(s97.units_per_work.tafsir_tabari, 5, "tabari 5/5 (ZERO new upstream 404s)");
    assert.equal(s97.units_per_work.tafsir_ibn_kathir_ar, 5, "ibn kathir 5/5");
    assert.equal(s97.units_per_work.tafsir_qurtubi, 5, "qurtubi 5/5");
    assert.equal(s97.units_per_work.tafsir_majma_albayan, 5, "majma 5/5 (4 anchored + 1 merged 97:2 'short/unmatchable ayah' detection limit, vol 10 pp.784-790, Qadr head TOP p.784 char 6 — a 900-byte pure head page, refs pp.785-790 max surfaced 5, Bayyinah head opens p.791 — no cut)");
    assert.equal((s97.verses_without_unit.tafsir_majma_albayan || []).length, 0, "majma zero honest gaps on surah 97 (key omitted when gapless)");
    assert.equal(s97.units_per_work.tafsir_al_qummi, 5, "qummi 5/5 (4 anchored + ONE cat2 merged recovery of 97:5 — the window opens at the 97:1 anchored boundary and runs to the blob end, the Bayyinah cut IS the true end — the session-37 next-pericope-inside-span refinement; page-fallback variant NOT needed; NINTH full-Qummi surah after 83/84/86/90/93/94/95/96; head+hi+cut COMPOSITE override class — MARKER'D Qadr head with the print's sukun-on-waw spelling '97 سُوْرَةُ الْقَدْرِ مَكِّيَّةٌ' (diacritic-composition trap, the session-34 Dhuha class sibling; print count 5 = Tanzil surah-97) MID-p.431 char 650, the needle BYTE-IDENTICAL to OVERRIDES[96].cut one line two roles, keep-FROM-needle head key STARTS the span with the 96 tail preceding; MARKER'D Bayyinah head '98 سُورَةُ الْبَيِّنَةِ مَدَنِيَّةٌ' (print count 8 = Tanzil surah-98) MID-p.432 char 143, the 97 tail spills onto p.432 (TOC plan end 431 under-counts) -> hi=432 + keep-TO cut, head and cut needles count=1 each in the pp.431-432 blob, leak-checks clean)");
    assert.equal((s97.verses_without_unit.tafsir_al_qummi || []).length, 0, "qummi zero honest gaps on surah 97 (97:5 RECOVERED via cat2 merged recovery; key omitted when gapless)");
    assert.equal(s97.units_per_work.tafsir_al_mizan, 5, "al-mizan 5/5 (ALL anchored, zero merged, zero honest gaps, vol 20 pp.330-335, NO HEAD_CUT — the FIRST page-top-head span of this Mizan stretch: the Qadr head '( سورة القدر' sits at CHAR 0 of p.330 PAGE-TOP byte-identical to END_CUT[96] one line two roles, the fetcher's optional `if S in HEAD_CUT` guard skipped, END_CUT '( سورة البينة' p.335 char 961 MID-PAGE — print count 8 = Tanzil surah-98, NEXT_OPENER (98,1))");
    assert.equal((s97.verses_without_unit.tafsir_al_mizan || []).length, 0, "mizan zero honest gaps on surah 97 (key omitted when gapless)");
    assert.equal(s97.units_per_work.tafsir_kenz_al_daqaiq, 0, "kenz work-scope gap (1407 print hosts surahs 1-4 only)");
    assert.equal(s97.units_per_work.tafsir_al_ayyashi, 0, "ayyashi work-scope gap (print covers surahs 1-18 only)");
    // Session 40 (2026-12-14): Al-Bayyinah (98) joins the KB — 37 surahs /
    // 1,362 verses / KB 7,750. Ayah count 8 (substrate-derived FIRST, all
    // three print heads agree: Qummi MARKER'D '98 سُورَةُ الْبَيِّنَةِ
    // مَدَنِيَّةٌ' MID-p.432 char 143 — the needle BYTE-IDENTICAL to
    // OVERRIDES[97].cut one line two roles, Majma '(98) سورة البينة' TOP
    // p.791, Mizan '( سورة البينة' char 961 of p.335 MID-PAGE).
    // Sunni fill 24 fetches with ZERO new 404s; Qummi 6 anchored + TWO cat2
    // merged recoveries of 98:2/98:3 = 8/8 — the TENTH full-Qummi surah
    // after 83/84/86/90/93/94/95/96/97 via the head+hi override class (NO
    // cut): the UNNUMBERED Zalzalah head 'سُورَةُ الزِّلْزَالِ مَدَنِيَّةٌ'
    // (print count 8 = Tanzil surah-99; NO '99' marker digits, the
    // unnumbered-head class) sits at CHAR 0 of p.433 PAGE-TOP -> hi=432; the
    // 98 span ends cleanly at p.432 (TOC plan (432,432) agrees); Majma 7
    // anchored + 1 merged 98:4 = 8/8 (vol 10 pp.791-795, Zalzalah head opens
    // p.796 — no cut); Mizan 8/8 ALL anchored (vol 20 pp.335-341, HEAD_CUT
    // '( سورة البينة' — one line two roles with END_CUT[97], the OPPOSITE
    // of 97's page-top-head class — and END_CUT '( سورة الزلزال' p.341 char
    // 1333 MID-PAGE, NEXT_OPENER (99,1)).
    assert.ok(surahs.includes("98"), "Al-Bayyinah (98) present after session-40 onboarding");
    const s98 = payload.surahs["98"];
    assert.equal(s98.name_en, "Al-Bayyinah");
    assert.equal(s98.ayahs.length, 8);
    assert.equal(s98.units_per_work.tafsir_tabari, 8, "tabari 8/8 (ZERO new upstream 404s)");
    assert.equal(s98.units_per_work.tafsir_ibn_kathir_ar, 8, "ibn kathir 8/8");
    assert.equal(s98.units_per_work.tafsir_qurtubi, 8, "qurtubi 8/8");
    assert.equal(s98.units_per_work.tafsir_majma_albayan, 8, "majma 8/8 (7 anchored + 1 merged 98:4 'short/unmatchable ayah' detection limit, vol 10 pp.791-795, Bayyinah head '(98) سورة البينة' TOP p.791 char 6, refs pp.792-795 max surfaced 8, Zalzalah head opens p.796 — no cut)");
    assert.equal((s98.verses_without_unit.tafsir_majma_albayan || []).length, 0, "majma zero honest gaps on surah 98 (key omitted when gapless)");
    assert.equal(s98.units_per_work.tafsir_al_qummi, 8, "qummi 8/8 (6 anchored + TWO cat2 merged recoveries of 98:2/98:3 — the window opens at the 98:1 anchored boundary and runs to the blob end, the Zalzalah page-top head IS the true end — the session-37 next-pericope-inside-span refinement; page-fallback variant NOT needed; TENTH full-Qummi surah after 83/84/86/90/93/94/95/96/97; head+hi override (NO cut): MARKER'D Bayyinah head '98 سُورَةُ الْبَيِّنَةِ مَدَنِيَّةٌ' (print count 8 = Tanzil surah-98) MID-p.432 char 143, the needle BYTE-IDENTICAL to OVERRIDES[97].cut one line two roles, keep-FROM-needle head key STARTS the span with the 97 tail preceding; UNNUMBERED Zalzalah head 'سُورَةُ الزِّلْزَالِ مَدَنِيَّةٌ' (print count 8 = Tanzil surah-99; no '99' marker digits, the unnumbered-head class) at CHAR 0 of p.433 PAGE-TOP -> hi=432, head needle count=1 in the p.432 blob, leak-checks clean)");
    assert.equal((s98.verses_without_unit.tafsir_al_qummi || []).length, 0, "qummi zero honest gaps on surah 98 (98:2/98:3 RECOVERED via cat2 merged recoveries; key omitted when gapless)");
    assert.equal(s98.units_per_work.tafsir_al_mizan, 8, "al-mizan 8/8 (ALL anchored, zero merged, zero honest gaps, vol 20 pp.335-341, HEAD_CUT[98] = '( سورة البينة' — the Bayyinah head sits MID-p.335 char 961 with the 97 tail preceding, byte-identical to END_CUT[97] one line two roles, the OPPOSITE of 97's page-top-head class; END_CUT[98] = '( سورة الزلزال' char 1333 of p.341 MID-PAGE — print count 8 = Tanzil surah-99, the print titles it الزلزال — extracted, never typed, NEXT_OPENER (99,1))");
    assert.equal((s98.verses_without_unit.tafsir_al_mizan || []).length, 0, "mizan zero honest gaps on surah 98 (key omitted when gapless)");
    assert.equal(s98.units_per_work.tafsir_kenz_al_daqaiq, 0, "kenz work-scope gap (1407 print hosts surahs 1-4 only)");
    assert.equal(s98.units_per_work.tafsir_al_ayyashi, 0, "ayyashi work-scope gap (print covers surahs 1-18 only)");
    // Session 41 (2026-12-14): Az-Zalzalah (99) joins the KB — 38 surahs /
    // 1,370 verses / KB 7,798. Ayah count 8 (substrate-derived FIRST, all
    // three print heads agree: Qummi UNNUMBERED 'سُورَةُ الزِّلْزَالِ
    // مَدَنِيَّةٌ' at CHAR 0 of p.433 PAGE-TOP — the unnumbered-head class,
    // Majma '(99) سورة الزلزلة' TOP p.796, Mizan '( سورة الزلزال' char 1333
    // of p.341 MID-PAGE).
    // ALL SIX fetched works GAPLESS 8/8 — the SECOND consecutive gapless
    // surah (after 98) and the THIRD overall (after 94/95-family): Sunni
    // fill 24 fetches with ZERO new 404s; Qummi 7 anchored + ONE cat2
    // merged recovery of 99:5 = 8/8 — the ELEVENTH full-Qummi surah after
    // 83/84/86/90/93/94/95/96/97/98 via the hi+cut override class (NO head
    // key): the UNNUMBERED Zalzalah head sits at CHAR 0 of p.433 PAGE-TOP
    // so the span starts NATURALLY (TOC plan start 433 agrees) and the
    // MARKER'D Adiyat head '100 سُورَةُ الْعَادِيَاتِ مَكِّيَّةٌ' (print
    // count 11 = Tanzil surah-100, the [1]-digit apparatus form) sits
    // MID-p.434 char 255 with the 99:8 tail preceding -> hi=434 + cut
    // keep-TO (the s91 spill-twist class, TOC plan end 433 under-counts);
    // Majma 5 anchored + 3 merged 99:2/99:3/99:8 = 8/8 (vol 10 pp.796-800,
    // Adiyat head opens p.801 — no cut); Mizan 8/8 ALL anchored (vol 20
    // pp.341-344, HEAD_CUT '( سورة الزلزال' — one line two roles with
    // END_CUT[98] — and END_CUT '( سورة العاديات' p.344 char 1563
    // MID-PAGE, NEXT_OPENER (100,1); the print titles Al-Adiyat مدنية — an
    // upstream print anomaly, informational only).
    assert.ok(surahs.includes("99"), "Az-Zalzalah (99) present after session-41 onboarding");
    const s99 = payload.surahs["99"];
    assert.equal(s99.name_en, "Az-Zalzalah");
    assert.equal(s99.ayahs.length, 8);
    assert.equal(s99.units_per_work.tafsir_tabari, 8, "tabari 8/8 (ZERO new upstream 404s)");
    assert.equal(s99.units_per_work.tafsir_ibn_kathir_ar, 8, "ibn kathir 8/8");
    assert.equal(s99.units_per_work.tafsir_qurtubi, 8, "qurtubi 8/8");
    assert.equal(s99.units_per_work.tafsir_majma_albayan, 8, "majma 8/8 (5 anchored + 3 merged 99:2/99:3/99:8 'short/unmatchable ayah' detection limit, vol 10 pp.796-800, Zalzalah head '(99) سورة الزلزلة' TOP p.796 char 6, refs pp.796-800 max surfaced 7, Adiyat head opens p.801 — no cut)");
    assert.equal((s99.verses_without_unit.tafsir_majma_albayan || []).length, 0, "majma zero honest gaps on surah 99 (key omitted when gapless)");
    assert.equal(s99.units_per_work.tafsir_al_qummi, 8, "qummi 8/8 (7 anchored + ONE cat2 merged recovery of 99:5 — the window opens at the 99:1 anchored boundary and runs to the blob end (the Adiyat head cut IS the true end — the session-37 next-pericope-inside-span refinement; page-fallback variant NOT needed); ELEVENTH full-Qummi surah after 83/84/86/90/93/94/95/96/97/98; hi+cut override (NO head key): UNNUMBERED Zalzalah head 'سُورَةُ الزِّلْزَالِ مَدَنِيَّةٌ' (print count 8 = Tanzil surah-99; no '99' marker digits, the unnumbered-head class) at CHAR 0 of p.433 PAGE-TOP — session-40 pinned evidence re-verified — the span starts NATURALLY at p.433 (TOC plan start 433 agrees); MARKER'D Adiyat head '100 سُورَةُ الْعَادِيَاتِ مَكِّيَّةٌ' (print count 11 = Tanzil surah-100, the [1]-digit apparatus form) MID-p.434 char 255 with the 99:8 tail preceding -> hi=434 + cut keep-TO, the s91 spill-twist class (TOC plan end 433 under-counts), cut needle count=1 in the pp.433-434 blob, leak-checks clean)");
    assert.equal((s99.verses_without_unit.tafsir_al_qummi || []).length, 0, "qummi zero honest gaps on surah 99 (99:5 RECOVERED via cat2 merged recovery; key omitted when gapless)");
    assert.equal(s99.units_per_work.tafsir_al_mizan, 8, "al-mizan 8/8 (ALL anchored, zero merged, zero honest gaps, vol 20 pp.341-344, HEAD_CUT[99] = '( سورة الزلزال' — the Zalzalah head sits MID-p.341 char 1333 with the 98 tail preceding, byte-identical to END_CUT[98] one line two roles; END_CUT[99] = '( سورة العاديات' char 1563 of p.344 MID-PAGE — print count 11 = Tanzil surah-100, NOTE the print titles Al-Adiyat مدنية an upstream print anomaly informational only: standard view Makkan, count 11 agrees — extracted, never typed, NEXT_OPENER (100,1))");
    assert.equal((s99.verses_without_unit.tafsir_al_mizan || []).length, 0, "mizan zero honest gaps on surah 99 (key omitted when gapless)");
    assert.equal(s99.units_per_work.tafsir_kenz_al_daqaiq, 0, "kenz work-scope gap (1407 print hosts surahs 1-4 only)");
    assert.equal(s99.units_per_work.tafsir_al_ayyashi, 0, "ayyashi work-scope gap (print covers surahs 1-18 only)");
    // Session 42 (2026-12-14): Al-'Adiyat (100) joins the KB — 39 surahs /
    // 1,381 verses / KB 7,864. Ayah count 11 (substrate-derived FIRST, all
    // three print heads agree: Qummi MARKER'D '100 سُورَةُ الْعَادِيَاتِ
    // مَكِّيَّةٌ [1] 11' MID-p.434 char 255 — the [1]-digit apparatus
    // form, Majma '(100) سورة العاديات' TOP p.801, Mizan '( سورة العاديات'
    // char 1563 of p.344 MID-PAGE — the print titles it مدنية, an upstream
    // print anomaly, informational only: standard view Makkan).
    // ALL SIX fetched works GAPLESS 11/11 — the THIRD consecutive gapless
    // surah: Sunni fill 33 fetches with ZERO new 404s; Qummi 11/11 ALL
    // anchored on FIRST fetch — the TWELFTH full-Qummi surah after
    // 83/84/86/90/93/94/95/96/97/98/99 via the head+hi override class (NO
    // cut): the MARKER'D Adiyat head (BYTE-IDENTICAL to OVERRIDES[99].cut
    // one line two roles, keep-FROM-needle head key STARTS the span with
    // the 99:8 tail preceding) + the UNNUMBERED Qari'ah head
    // 'سُورَةُ الْقَارِعَةِ مَكِّيَّةٌ' (print count 11 = Tanzil
    // surah-101; no '101' marker digits, the SECOND unnumbered-head
    // occurrence after the session-40 Zalzalah head) at CHAR 0 of p.440
    // PAGE-TOP -> hi=439 (TOC plan end 439 agrees); UPSTREAM QUIRK: the
    // print's TOC pericope covers ayahs 1-10 ONLY (b=10 vs Tanzil 11, the
    // session-37/95 class) — 100:11 still anchored via content-grounded
    // matching inside the span; Majma 8 anchored + 3 merged 100:1/100:7/
    // 100:10 = 11/11 (vol 10 pp.801-805, Qari'ah head opens p.806 — no
    // cut); Mizan 9 anchored + 2 merged 100:10/100:11 = 11/11 (vol 20
    // pp.344-348, HEAD_CUT '( سورة العاديات' — one line two roles with
    // END_CUT[99] — and END_CUT '( سورة القارعة' p.348 char 412
    // MID-PAGE, NEXT_OPENER (101,1)).
    assert.ok(surahs.includes("100"), "Al-'Adiyat (100) present after session-42 onboarding");
    const s100 = payload.surahs["100"];
    assert.equal(s100.name_en, "Al-'Adiyat");
    assert.equal(s100.ayahs.length, 11);
    assert.equal(s100.units_per_work.tafsir_tabari, 11, "tabari 11/11 (ZERO new upstream 404s)");
    assert.equal(s100.units_per_work.tafsir_ibn_kathir_ar, 11, "ibn kathir 11/11");
    assert.equal(s100.units_per_work.tafsir_qurtubi, 11, "qurtubi 11/11");
    assert.equal(s100.units_per_work.tafsir_majma_albayan, 11, "majma 11/11 (8 anchored + 3 merged 100:1/100:7/100:10 'short/unmatchable ayah' detection limit, vol 10 pp.801-805, Adiyat head '(100) سورة العاديات' TOP p.801 char 6, refs pp.801-805 max surfaced 11, Qari'ah head opens p.806 — no cut)");
    assert.equal((s100.verses_without_unit.tafsir_majma_albayan || []).length, 0, "majma zero honest gaps on surah 100 (key omitted when gapless)");
    assert.equal(s100.units_per_work.tafsir_al_qummi, 11, "qummi 11/11 ALL anchored on FIRST fetch (zero honest gaps, ZERO merged recoveries needed — the TWELFTH full-Qummi surah after 83/84/86/90/93/94/95/96/97/98/99; head+hi override (NO cut): MARKER'D Adiyat head '100 سُورَةُ الْعَادِيَاتِ مَكِّيَّةٌ' (print count 11 = Tanzil surah-100, the [1]-digit apparatus form) MID-p.434 char 255 — the needle BYTE-IDENTICAL to OVERRIDES[99].cut one line two roles, keep-FROM-needle head key STARTS the span with the 99:8 tail preceding; UNNUMBERED Qari'ah head 'سُورَةُ الْقَارِعَةِ مَكِّيَّةٌ' (print count 11 = Tanzil surah-101; no '101' marker digits, the SECOND unnumbered-head occurrence after the session-40 Zalzalah head) at CHAR 0 of p.440 PAGE-TOP -> hi=439, NO cut (TOC plan end 439 agrees); head needle count=1 in the pp.434-439 blob, leak-checks clean; UPSTREAM QUIRK: the print's TOC pericope covers ayahs 1-10 ONLY (b=10 vs Tanzil 11, the session-37/95 class) — 100:11 still anchored via content-grounded matching inside the span)");
    assert.equal((s100.verses_without_unit.tafsir_al_qummi || []).length, 0, "qummi zero honest gaps on surah 100 (key omitted when gapless)");
    assert.equal(s100.units_per_work.tafsir_al_mizan, 11, "al-mizan 11/11 (9 anchored + 2 merged 100:10/100:11 'short/unmatchable ayah' detection limit, vol 20 pp.344-348, HEAD_CUT[100] = '( سورة العاديات' — the Adiyat head sits MID-p.344 char 1563 with the 99:8 tail preceding, byte-identical to END_CUT[99] one line two roles, the print titles Al-Adiyat مدنية an upstream print anomaly informational only: standard view Makkan, count 11 agrees; END_CUT[100] = '( سورة القارعة' char 412 of p.348 MID-PAGE — print count 11 = Tanzil surah-101, extracted never typed, NEXT_OPENER (101,1))");
    assert.equal((s100.verses_without_unit.tafsir_al_mizan || []).length, 0, "mizan zero honest gaps on surah 100 (key omitted when gapless)");
    assert.equal(s100.units_per_work.tafsir_kenz_al_daqaiq, 0, "kenz work-scope gap (1407 print hosts surahs 1-4 only)");
    assert.equal(s100.units_per_work.tafsir_al_ayyashi, 0, "ayyashi work-scope gap (print covers surahs 1-18 only)");
    // Session 43 (2026-12-14): Al-Qari'ah (101) joins the KB — 40 surahs /
    // 1,392 verses / KB 7,929. Ayah count 11 (substrate-derived FIRST, all
    // three print heads agree: Qummi UNNUMBERED 'سُورَةُ الْقَارِعَةِ
    // مَكِّيَّةٌ آيَاتُهَا إِحْدَى عَشْرَةَ 11' at CHAR 0 of p.440
    // PAGE-TOP — the SECOND unnumbered-head occurrence after the session-40
    // Zalzalah head, Majma '(101) سورة القارعة' TOP p.806, Mizan
    // '( سورة القارعة' char 412 of p.348 MID-PAGE).
    // Qummi 10/11 (7 anchored + 3 cat2 merged recoveries, ONE honest gap
    // 101:11 — the print's TOC pericope covers ayahs 1-10 only, the
    // session-37/95/100 quirk class); Majma 11/11 (7 anchored + 4 merged);
    // Mizan 11/11 (10 anchored + 1 merged); Sunni 11/11 each with ZERO new
    // 404s.
    assert.ok(surahs.includes("101"), "Al-Qari'ah (101) present after session-43 onboarding");
    const s101 = payload.surahs["101"];
    assert.equal(s101.name_en, "Al-Qari'ah");
    assert.equal(s101.ayahs.length, 11);
    assert.equal(s101.units_per_work.tafsir_tabari, 11, "tabari 11/11 (ZERO new upstream 404s)");
    assert.equal(s101.units_per_work.tafsir_ibn_kathir_ar, 11, "ibn kathir 11/11");
    assert.equal(s101.units_per_work.tafsir_qurtubi, 11, "qurtubi 11/11");
    assert.equal(s101.units_per_work.tafsir_majma_albayan, 11, "majma 11/11 (7 anchored + 4 merged 101:3/101:5/101:8/101:10 'short/unmatchable ayah' detection limit, vol 10 pp.806-809, Qari'ah head '(101) سورة القارعة' TOP p.806 char 6, refs pp.807-809 max surfaced 11 — the full count, Takathur head opens p.810 — no cut)");
    assert.equal((s101.verses_without_unit.tafsir_majma_albayan || []).length, 0, "majma zero honest gaps on surah 101 (key omitted when gapless)");
    assert.equal(s101.units_per_work.tafsir_al_qummi, 10, "qummi 10/11 (7 anchored [101:1 'short' whole-word opener + 101:3-8 'ns' fold-tolerant] + 3 cat2 merged recoveries 101:2/101:9/101:10 — recover_qummi_merged_s101.py, windows bounded by anchored-ayah boundaries inside the single-page pericope, page-fallback variant NOT needed; ONE honest gap 101:11 — UPSTREAM QUIRK: the print's TOC pericope covers ayahs 1-10 ONLY (b=10 vs Tanzil 11, the session-37/95/100 class), plan entry faithfully records missing=[11]; hi+cut override (NO head key — the session-41 s99 natural-start class): UNNUMBERED Qari'ah head at CHAR 0 of p.440 PAGE-TOP (session-42 pinned evidence re-verified) + MARKER'D Takathur head '102 سُورَةُ التَّكَاثُرِ مَكِّيَّةٌ' (print count 8 = Tanzil surah-102) MID-p.440 char 657 -> hi=440 + cut keep-TO, cut needle count=1, leak-checks clean)");
    assert.deepEqual(s101.verses_without_unit.tafsir_al_qummi, [11], "qummi sole honest gap is 101:11 (TOC pericope covers 1-10 only)");
    assert.equal(s101.units_per_work.tafsir_al_mizan, 11, "al-mizan 11/11 (10 anchored + 1 merged 101:6 'short/unmatchable ayah' detection limit, vol 20 pp.348-350, HEAD_CUT[101] = '( سورة القارعة' — the Qari'ah head sits MID-p.348 char 412 with the 100:11 tail preceding, byte-identical to END_CUT[100] one line two roles; END_CUT[101] = '( سورة التكاثر' char 761 of p.350 MID-PAGE — print count 8 = Tanzil surah-102, extracted never typed, NEXT_OPENER (102,1))");
    assert.equal((s101.verses_without_unit.tafsir_al_mizan || []).length, 0, "mizan zero honest gaps on surah 101 (key omitted when gapless)");
    assert.equal(s101.units_per_work.tafsir_kenz_al_daqaiq, 0, "kenz work-scope gap (1407 print hosts surahs 1-4 only)");
    assert.equal(s101.units_per_work.tafsir_al_ayyashi, 0, "ayyashi work-scope gap (print covers surahs 1-18 only)");
    // Session 45 (2026-12-14): Al-'Asr (103) joins the KB — 42 surahs /
    // 1,403 verses / KB 7,994. Ayah count 3 (substrate-derived FIRST, all
    // three print heads agree: Qummi PAREN-MARKER'D '(103) سُورَةُ الْعَصْرِ
    // مَكِّيَّةٌ آيَاتُهَا ثَلَاثٌ (3)' at CHAR 0 of p.441 PAGE-TOP — the
    // paren apparatus form discovered in session 44, Majma
    // '(103) سورة العصر' TOP p.814, Mizan '( سورة العصر' char 789 of
    // p.355 MID-PAGE).
    // Qummi 3/3 (2 anchored [103:2/103:3 'ns' fold-tolerant] + ONE cat2
    // merged recovery of 103:1 — window bounded by anchored-ayah boundaries
    // inside the single-page pericope, page-fallback variant NOT needed;
    // hi+cut override (NO head key — natural-start class): PAREN-MARKER'D
    // '(103)' 'Asr head at CHAR 0 of p.441 PAGE-TOP + the ALSO-paren'd
    // Humazah head '(104)' MID-p.441 char 982 -> hi=441 + cut keep-TO, the
    // s91 spill class); Majma 3/3 (1 anchored + 2 merged 103:1/103:3);
    // Mizan 3/3 ALL anchored (zero merged, zero honest gaps); Sunni 3/3
    // each with ZERO new 404s.
    assert.ok(surahs.includes("103"), "Al-'Asr (103) present after session-45 onboarding");
    const s103 = payload.surahs["103"];
    assert.equal(s103.name_en, "Al-'Asr");
    assert.equal(s103.ayahs.length, 3);
    assert.equal(s103.units_per_work.tafsir_tabari, 3, "tabari 3/3 (ZERO new upstream 404s)");
    assert.equal(s103.units_per_work.tafsir_ibn_kathir_ar, 3, "ibn kathir 3/3");
    assert.equal(s103.units_per_work.tafsir_qurtubi, 3, "qurtubi 3/3");
    assert.equal(s103.units_per_work.tafsir_majma_albayan, 3, "majma 3/3 (1 anchored + 2 merged 103:1/103:3 'short/unmatchable ayah' detection limit, vol 10 pp.814-815, 'Asr head '(103) سورة العصر' TOP p.814 char 6, refs max surfaced 2, Humazah head opens p.816 — no cut)");
    assert.equal((s103.verses_without_unit.tafsir_majma_albayan || []).length, 0, "majma zero honest gaps on surah 103 (key omitted when gapless)");
    assert.equal(s103.units_per_work.tafsir_al_qummi, 3, "qummi 3/3 (2 anchored [103:2/103:3 'ns' fold-tolerant] + ONE cat2 merged recovery of 103:1 — recover_qummi_merged_s103.py, window bounded by anchored-ayah boundaries inside the single-page pericope, page-fallback variant NOT needed; hi+cut override (NO head key — the session-41/45 natural-start class): the PAREN-MARKER'D 'Asr head '(103) سُورَةُ الْعَصْرِ مَكِّيَّةٌ' (print count 3 = Tanzil surah-103, the paren apparatus form discovered in session 44) at CHAR 0 of p.441 PAGE-TOP — the span starts NATURALLY there (TOC plan start 441 agrees) + the ALSO-paren-marker'd Humazah head '(104) سُورَةُ الْهُمَزَةِ مَكِّيَّةٌ' (print count 9 = Tanzil surah-104) MID-p.441 char 982 with the 103 tail preceding -> hi=441 + cut keep-TO (the s91 spill class, TOC plan end 440 under-counts), cut needle count=1, leak-checks clean)");
    assert.equal((s103.verses_without_unit.tafsir_al_qummi || []).length, 0, "qummi zero honest gaps on surah 103 (key omitted when gapless)");
    assert.equal(s103.units_per_work.tafsir_al_mizan, 3, "al-mizan 3/3 (3/3 ALL anchored, zero merged, zero honest gaps, vol 20 pp.355-358, HEAD_CUT[103] = '( سورة العصر' — the 'Asr head sits MID-p.355 char 789 with the 102:8 tail preceding, byte-identical to END_CUT[102] one line two roles; END_CUT[103] = '( سورة الهمزة' MID-PAGE on p.358 — print count 9 = Tanzil surah-104, extracted never typed, NEXT_OPENER (104,1))");
    assert.equal((s103.verses_without_unit.tafsir_al_mizan || []).length, 0, "mizan zero honest gaps on surah 103 (key omitted when gapless)");
    assert.equal(s103.units_per_work.tafsir_kenz_al_daqaiq, 0, "kenz work-scope gap (1407 print hosts surahs 1-4 only)");
    assert.equal(s103.units_per_work.tafsir_al_ayyashi, 0, "ayyashi work-scope gap (print covers surahs 1-18 only)");
    // Session 46 (2026-12-14): Al-Humazah (104) joins the KB — 43 surahs /
    // 1,412 verses / KB 8,048. Ayah count 9 (substrate-derived FIRST, all
    // three print heads agree: Qummi PAREN-MARKER'D '(104) سُورَةُ الْهُمَزَةِ
    // مَكِّيَّةٌ آيَاتُهَا تِسْعٌ (9)' MID-p.441 char 982 — the needle
    // BYTE-IDENTICAL to OVERRIDES[103].cut one line two roles, Majma
    // '(104) سورة الهمزة' TOP p.816, Mizan '( سورة الهمزة' char 493 of
    // p.358 MID-PAGE).
    // Qummi 9/9 (6 anchored [104:2/104:3/104:4/104:6/104:7/104:8 'ns'
    // fold-tolerant] + 3 cat2 merged recoveries 104:1/104:5/104:9 — windows
    // bounded by anchored-ayah boundaries inside the single-page pericope,
    // page-fallback variant NOT needed — the FOURTEENTH full-Qummi surah;
    // COMPOSITE head+hi+cut override: PAREN-MARKER'D Humazah head MID-p.441
    // char 982 keep-FROM + the ALSO-paren'd Fil head '(105)' MID-p.442 char
    // 208 -> hi=442 + cut keep-TO, the s91 spill class); Majma 9/9 (7
    // anchored + 2 merged 104:2/104:5); Mizan 9/9 ALL anchored (zero merged,
    // zero honest gaps); Sunni 9/9 each with ZERO new 404s.
    assert.ok(surahs.includes("104"), "Al-Humazah (104) present after session-46 onboarding");
    const s104 = payload.surahs["104"];
    assert.equal(s104.name_en, "Al-Humazah");
    assert.equal(s104.ayahs.length, 9);
    assert.equal(s104.units_per_work.tafsir_tabari, 9, "tabari 9/9 (ZERO new upstream 404s)");
    assert.equal(s104.units_per_work.tafsir_ibn_kathir_ar, 9, "ibn kathir 9/9");
    assert.equal(s104.units_per_work.tafsir_qurtubi, 9, "qurtubi 9/9");
    assert.equal(s104.units_per_work.tafsir_majma_albayan, 9, "majma 9/9 (7 anchored + 2 merged 104:2/104:5 'short/unmatchable ayah' detection limit, vol 10 pp.816-819, Humazah head '(104) سورة الهمزة' TOP p.816 char 6, refs pp.816-819 max surfaced 9 — the full count, Fil head opens p.820 — no cut)");
    assert.equal((s104.verses_without_unit.tafsir_majma_albayan || []).length, 0, "majma zero honest gaps on surah 104 (key omitted when gapless)");
    assert.equal(s104.units_per_work.tafsir_al_qummi, 9, "qummi 9/9 (6 anchored [104:2/104:3/104:4/104:6/104:7/104:8 'ns' fold-tolerant] + THREE cat2 merged recoveries 104:1/104:5/104:9 — recover_qummi_merged_s104.py, windows bounded by anchored-ayah boundaries inside the single-page pericope, page-fallback variant NOT needed — the FOURTEENTH full-Qummi surah after 83/84/86/90/93/94/95/96/97/98/99/100/102; COMPOSITE head+hi+cut override (the session-32 surah-90 head class + the session-20/78 cut class): the PAREN-MARKER'D Humazah head '(104) سُورَةُ الْهُمَزَةِ مَكِّيَّةٌ' (print count 9 = Tanzil surah-104, the paren apparatus form) MID-p.441 char 982 — the needle BYTE-IDENTICAL to OVERRIDES[103].cut one line two roles, keep-FROM-needle head key STARTS the span with the 103 tail preceding + the ALSO-paren-marker'd Fil head '(105) سُورَةُ الْفِيلِ مَكِّيَّةٌ' (print count 5 = Tanzil surah-105) MID-p.442 char 208 -> hi=442 + cut keep-TO (the s91 spill class, TOC plan end 441 under-counts), head + cut needles count=1, leak-checks clean)");
    assert.equal((s104.verses_without_unit.tafsir_al_qummi || []).length, 0, "qummi zero honest gaps on surah 104 (key omitted when gapless)");
    assert.equal(s104.units_per_work.tafsir_al_mizan, 9, "al-mizan 9/9 (9/9 ALL anchored, zero merged, zero honest gaps, vol 20 pp.358-361, HEAD_CUT[104] = '( سورة الهمزة' — the Humazah head sits MID-p.358 char 493 with the 103 tail preceding, byte-identical to END_CUT[103] one line two roles; END_CUT[104] = '( سورة الفيل' char 386 of p.361 MID-PAGE — print count 5 = Tanzil surah-105, extracted never typed, NEXT_OPENER (105,1))");
    assert.equal((s104.verses_without_unit.tafsir_al_mizan || []).length, 0, "mizan zero honest gaps on surah 104 (key omitted when gapless)");
    assert.equal(s104.units_per_work.tafsir_kenz_al_daqaiq, 0, "kenz work-scope gap (1407 print hosts surahs 1-4 only)");
    assert.equal(s104.units_per_work.tafsir_al_ayyashi, 0, "ayyashi work-scope gap (print covers surahs 1-18 only)");
    // Session 47 (2026-12-14): Al-Fil (105) joins the KB — 44 surahs /
    // 1,417 verses / KB 8,078. Ayah count 5 (substrate-derived FIRST, all
    // three print heads agree: Qummi PAREN-MARKER'D '(105) سُورَةُ الْفِيلِ
    // مَكِّيَّةٌ آيَاتُهَا خَمْسٌ (5)' MID-p.442 char 208 — the needle
    // BYTE-IDENTICAL to OVERRIDES[104].cut one line two roles, Majma
    // '(105) سورة الفيل' TOP p.820, Mizan '( سورة الفيل' char 386 of
    // p.361 MID-PAGE). Probed via the NEW GENERIC probe scripts
    // (probe_qummi_generic.py / probe_majma_generic.py /
    // probe_mizan_generic.py — parameterized walkers, generic keys).
    // Qummi 5/5 (4 anchored [105:1/105:3/105:4/105:5 'ns' fold-tolerant] +
    // 1 cat2 merged recovery of 105:2 — window bounded by anchored-ayah
    // boundaries inside the single-page pericope, page-fallback variant
    // NOT needed — the FIFTEENTH full-Qummi surah; COMPOSITE head+hi+cut
    // override: PAREN-MARKER'D Fil head MID-p.442 char 208 keep-FROM + the
    // ALSO-paren'd Quraysh head '(106)' MID-p.444 char 129 -> hi=444 + cut
    // keep-TO, the s91 spill class); Majma 5/5 (3 anchored + 2 merged
    // 105:2/105:3; the p.828 105:5 ref = xref inside Quraysh's own
    // pericope, documented NOT a leak — the FIRST xref-classified
    // leak-check); Mizan 5/5 ALL anchored; Sunni 5/5 each with ZERO new
    // 404s.
    assert.ok(surahs.includes("105"), "Al-Fil (105) present after session-47 onboarding");
    const s105 = payload.surahs["105"];
    assert.equal(s105.name_en, "Al-Fil");
    assert.equal(s105.ayahs.length, 5);
    assert.equal(s105.units_per_work.tafsir_tabari, 5, "tabari 5/5 (ZERO new upstream 404s)");
    assert.equal(s105.units_per_work.tafsir_ibn_kathir_ar, 5, "ibn kathir 5/5");
    assert.equal(s105.units_per_work.tafsir_qurtubi, 5, "qurtubi 5/5");
    assert.equal(s105.units_per_work.tafsir_majma_albayan, 5, "majma 5/5 (3 anchored + 2 merged 105:2/105:3 'short/unmatchable ayah' detection limit, vol 10 pp.820-826, Fil head '(105) سورة الفيل' TOP p.820 char 6, refs max surfaced 5 — the full count, Quraysh head opens p.827 — no cut; the p.828 105:5 ref is a CROSS-REFERENCE inside Quraysh's own pericope (the ilaf discourse cites the Fil year — the page also carries 106:1 refs), documented NOT a leak — the FIRST xref-classified leak-check)");
    assert.equal((s105.verses_without_unit.tafsir_majma_albayan || []).length, 0, "majma zero honest gaps on surah 105 (key omitted when gapless)");
    assert.equal(s105.units_per_work.tafsir_al_qummi, 5, "qummi 5/5 (4 anchored [105:1/105:3/105:4/105:5 'ns' fold-tolerant] + ONE cat2 merged recovery of 105:2 — recover_qummi_merged_s105.py, window bounded by anchored-ayah boundaries inside the single-page pericope, page-fallback variant NOT needed — the FIFTEENTH full-Qummi surah after 83/84/86/90/93/94/95/96/97/98/99/100/102/104; COMPOSITE head+hi+cut override (the session-32 surah-90 head class + the session-20/78 cut class): the PAREN-MARKER'D Fil head '(105) سُورَةُ الْفِيلِ مَكِّيَّةٌ' (print count 5 = Tanzil surah-105) MID-p.442 char 208 — the needle BYTE-IDENTICAL to OVERRIDES[104].cut one line two roles, keep-FROM-needle head key STARTS the span with the 104 tail preceding + the ALSO-paren-marker'd Quraysh head '(106) سُورَةُ قُرَيْشٍ مَكِّيَّةٌ' (print count 4 = Tanzil surah-106) MID-p.444 char 129 -> hi=444 + cut keep-TO (the s91 spill class, TOC plan end 443 under-counts), head + cut needles count=1, leak-checks clean)");
    assert.equal((s105.verses_without_unit.tafsir_al_qummi || []).length, 0, "qummi zero honest gaps on surah 105 (key omitted when gapless)");
    assert.equal(s105.units_per_work.tafsir_al_mizan, 5, "al-mizan 5/5 (5/5 ALL anchored, zero merged, zero honest gaps, vol 20 pp.361-364, HEAD_CUT[105] = '( سورة الفيل' — the Fil head sits MID-p.361 char 386 with the 104 tail preceding, byte-identical to END_CUT[104] one line two roles; END_CUT[105] = '( سورة قريش' MID-PAGE on p.364 — print count 4 = Tanzil surah-106, extracted never typed, NEXT_OPENER (106,1))");
    assert.equal((s105.verses_without_unit.tafsir_al_mizan || []).length, 0, "mizan zero honest gaps on surah 105 (key omitted when gapless)");
    assert.equal(s105.units_per_work.tafsir_kenz_al_daqaiq, 0, "kenz work-scope gap (1407 print hosts surahs 1-4 only)");
    assert.equal(s105.units_per_work.tafsir_al_ayyashi, 0, "ayyashi work-scope gap (print covers surahs 1-18 only)");
    // Session 48 (2026-12-14): Quraysh (106) joins the KB — 45 surahs /
    // 1,421 verses / KB 8,102. Ayah count 4 (substrate-derived FIRST, all
    // three print heads agree: Qummi PAREN-MARKER'D '(106) سُورَةُ قُرَيْشٍ
    // مَكِّيَّةٌ آيَاتُهَا أَرْبَعٌ (4)' MID-p.444 char 129 — the needle
    // BYTE-IDENTICAL to OVERRIDES[105].cut one line two roles, Majma
    // '(106) سورة قريش' TOP p.827, Mizan '( سورة قريش' char 107 of
    // p.364 MID-PAGE).
    // Qummi 4/4 (2 anchored [106:3/106:4 'ns' fold-tolerant] + 2 cat2
    // merged recoveries 106:1/106:2 — windows bounded by anchored-ayah
    // boundaries inside the single-page pericope, page-fallback variant
    // NOT needed — the SIXTEENTH full-Qummi surah; COMPOSITE head+hi+cut
    // override: PAREN-MARKER'D Quraysh head MID-p.444 char 129 keep-FROM +
    // the ALSO-paren'd Ma'un head '(107)' MID-p.444 char 1095 -> hi=444 +
    // cut keep-TO, the s91 spill class); Majma 4/4 (3 anchored + 1 merged
    // 106:2; the p.828 105:5 xref INSIDE the span — faithfully part of the
    // 106 commentary); Mizan 4/4 ALL anchored; Sunni 4/4 each with ZERO
    // new 404s.
    assert.ok(surahs.includes("106"), "Quraysh (106) present after session-48 onboarding");
    const s106 = payload.surahs["106"];
    assert.equal(s106.name_en, "Quraysh");
    assert.equal(s106.ayahs.length, 4);
    assert.equal(s106.units_per_work.tafsir_tabari, 4, "tabari 4/4 (ZERO new upstream 404s)");
    assert.equal(s106.units_per_work.tafsir_ibn_kathir_ar, 4, "ibn kathir 4/4");
    assert.equal(s106.units_per_work.tafsir_qurtubi, 4, "qurtubi 4/4");
    assert.equal(s106.units_per_work.tafsir_majma_albayan, 4, "majma 4/4 (3 anchored + 1 merged 106:2 'short/unmatchable ayah' detection limit, vol 10 pp.827-831, Quraysh head '(106) سورة قريش' TOP p.827 char 6, refs pp.827-831 max surfaced 4 — the full count, Ma'un head opens p.832 — no cut; the p.828 105:5 xref (ilaf discourse citing the Fil year) is INSIDE the span — faithfully part of the 106 commentary)");
    assert.equal((s106.verses_without_unit.tafsir_majma_albayan || []).length, 0, "majma zero honest gaps on surah 106 (key omitted when gapless)");
    assert.equal(s106.units_per_work.tafsir_al_qummi, 4, "qummi 4/4 (2 anchored [106:3/106:4 'ns' fold-tolerant] + TWO cat2 merged recoveries 106:1/106:2 — recover_qummi_merged_s106.py, windows bounded by anchored-ayah boundaries inside the single-page pericope, page-fallback variant NOT needed — the SIXTEENTH full-Qummi surah after 83/84/86/90/93/94/95/96/97/98/99/100/102/104/105; COMPOSITE head+hi+cut override (the session-32 surah-90 head class + the session-20/78 cut class): the PAREN-MARKER'D Quraysh head '(106) سُورَةُ قُرَيْشٍ مَكِّيَّةٌ' (print count 4 = Tanzil surah-106) MID-p.444 char 129 — the needle BYTE-IDENTICAL to OVERRIDES[105].cut one line two roles, keep-FROM-needle head key STARTS the span with the 105 tail preceding + the ALSO-paren-marker'd Ma'un head '(107) سُورَةُ الْمَاعُونِ مَكِّيَّةٌ' (print count 7 = Tanzil surah-107) MID-p.444 char 1095 -> hi=444 + cut keep-TO (the s91 spill class, TOC plan end 443 under-counts), head + cut needles count=1, leak-checks clean)");
    assert.equal((s106.verses_without_unit.tafsir_al_qummi || []).length, 0, "qummi zero honest gaps on surah 106 (key omitted when gapless)");
    assert.equal(s106.units_per_work.tafsir_al_mizan, 4, "al-mizan 4/4 (4/4 ALL anchored, zero merged, zero honest gaps, vol 20 pp.364-367, HEAD_CUT[106] = '( سورة قريش' — the Quraysh head sits MID-p.364 char 107 with the 105 tail preceding, byte-identical to END_CUT[105] one line two roles; END_CUT[106] = '( سورة الماعون' char 785 of p.367 MID-PAGE — print count 7 = Tanzil surah-107, extracted never typed, NEXT_OPENER (107,1))");
    assert.equal((s106.verses_without_unit.tafsir_al_mizan || []).length, 0, "mizan zero honest gaps on surah 106 (key omitted when gapless)");
    assert.equal(s106.units_per_work.tafsir_kenz_al_daqaiq, 0, "kenz work-scope gap (1407 print hosts surahs 1-4 only)");
    assert.equal(s106.units_per_work.tafsir_al_ayyashi, 0, "ayyashi work-scope gap (print covers surahs 1-18 only)");
    // Session 49 (2026-12-15): Al-Ma'un (107) joins the KB — 46 surahs /
    // 1,428 verses / KB 8,143. Ayah count 7 (substrate-derived FIRST, all
    // three print heads agree: Qummi PAREN-MARKER'D '(107) سُورَةُ الْمَاعُونِ
    // مَكِّيَّةٌ آيَاتُهَا سَبْعٌ (7)' MID-p.444 char 1095 — the needle
    // BYTE-IDENTICAL to OVERRIDES[106].cut one line two roles, Majma
    // '(107) سورة الماعون' TOP p.832, Mizan '( سورة الماعون' char 785 of
    // p.367 MID-PAGE — the print's 'مدنية أو مكية' revelation-place
    // dispute documented, ayah count still agrees).
    // Qummi 7/7 (5 anchored [107:1/107:2/107:3/107:5/107:7 'ns'
    // fold-tolerant] + 2 cat2 merged recoveries 107:4/107:6 — windows
    // bounded by anchored-ayah boundaries inside the single-page pericope,
    // page-fallback variant NOT needed — the SEVENTEENTH full-Qummi surah;
    // head-only override: PAREN-MARKER'D Ma'un head MID-p.444 char 1095
    // keep-FROM + the ALSO-paren'd Kawthar head '(108)' PAGE-TOP p.445
    // char 0 -> hi=444 NO cut, TOC plan (444,444) agrees exactly);
    // Majma 7/7 (4 anchored + 3 merged 107:3/107:6/107:7); Mizan 6/7
    // (5 anchored + 1 merged 107:4 + 1 honest gap 107:6 no >=2-word
    // printable run in-span); Sunni 7/7 each with ZERO new 404s.
    assert.ok(surahs.includes("107"), "Al-Ma'un (107) present after session-49 onboarding");
    const s107 = payload.surahs["107"];
    assert.equal(s107.name_en, "Al-Ma'un");
    assert.equal(s107.ayahs.length, 7);
    assert.equal(s107.units_per_work.tafsir_tabari, 7, "tabari 7/7 (ZERO new upstream 404s)");
    assert.equal(s107.units_per_work.tafsir_ibn_kathir_ar, 7, "ibn kathir 7/7");
    assert.equal(s107.units_per_work.tafsir_qurtubi, 7, "qurtubi 7/7");
    assert.equal(s107.units_per_work.tafsir_majma_albayan, 7, "majma 7/7 (4 anchored + 3 merged 107:3/107:6/107:7 'short/unmatchable ayah' detection limit, vol 10 pp.832-834, Ma'un head '(107) سورة الماعون' TOP p.832 char 6, refs pp.832-834 surfaced 1/2/4/5, Kawthar head opens p.835 — no cut)");
    assert.equal((s107.verses_without_unit.tafsir_majma_albayan || []).length, 0, "majma zero honest gaps on surah 107 (key omitted when gapless)");
    assert.equal(s107.units_per_work.tafsir_al_qummi, 7, "qummi 7/7 (5 anchored [107:1/107:2/107:3/107:5/107:7 'ns' fold-tolerant] + TWO cat2 merged recoveries 107:4/107:6 — recover_qummi_merged_s107.py, windows bounded by anchored-ayah boundaries inside the single-page pericope, page-fallback variant NOT needed — the SEVENTEENTH full-Qummi surah after 83/84/86/90/93/94/95/96/97/98/99/100/102/104/105/106; head-only override (the session-32 surah-90/92 class): the PAREN-MARKER'D Ma'un head '(107) سُورَةُ الْمَاعُونِ مَكِّيَّةٌ' (print count 7 = Tanzil surah-107) MID-p.444 char 1095 — the needle BYTE-IDENTICAL to OVERRIDES[106].cut one line two roles, keep-FROM-needle head key STARTS the span with the 106 tail preceding + the ALSO-paren-marker'd Kawthar head '(108) سُورَةُ الْكَوْثَرِ مَكِّيَّةٌ' (print count 3 = Tanzil surah-108) PAGE-TOP p.445 char 0 -> hi=444 NO cut (TOC plan (444,444) agrees exactly, no spill), head needle count=1, leak-checks clean)");
    assert.equal((s107.verses_without_unit.tafsir_al_qummi || []).length, 0, "qummi zero honest gaps on surah 107 (key omitted when gapless)");
    assert.equal(s107.units_per_work.tafsir_al_mizan, 6, "al-mizan 6/7 (5 anchored + 1 merged 107:4 detection limit + 1 honest gap 107:6 'no >=2-word printable run in-span' — never guessed, vol 20 pp.367-369, HEAD_CUT[107] = '( سورة الماعون' — the Ma'un head sits MID-p.367 char 785 with the 106 tail preceding, byte-identical to END_CUT[106] one line two roles; END_CUT[107] = '( سورة الكوثر' char 1457 of p.369 MID-PAGE — print count 3 = Tanzil surah-108, extracted never typed, NEXT_OPENER (108,1); the print's 'مدنية أو مكية' revelation-place dispute documented, ayah count agrees)");
    assert.deepEqual(s107.verses_without_unit.tafsir_al_mizan, [6], "mizan honest gap = exactly 107:6");
    assert.equal(s107.units_per_work.tafsir_kenz_al_daqaiq, 0, "kenz work-scope gap (1407 print hosts surahs 1-4 only)");
    assert.equal(s107.units_per_work.tafsir_al_ayyashi, 0, "ayyashi work-scope gap (print covers surahs 1-18 only)");
    // Session 50 (2026-12-15): Al-Kawthar (108) joins the KB — 47 surahs /
    // 1,431 verses / KB 8,161. Ayah count 3 (substrate-derived FIRST, all
    // three print heads agree: Qummi PAREN-MARKER'D '(108) سُورَةُ الْكَوْثَرِ
    // مَكِّيَّةٌ آيَاتُهَا ثَلَاثٌ (3)' at CHAR 0 of p.445 PAGE-TOP, Majma
    // '(108) سورة الكوثر' TOP p.835, Mizan '( سورة الكوثر' char 1457 of
    // p.369 MID-PAGE).
    // Qummi 3/3 (2 anchored [108:1/108:2 'ns' fold-tolerant] + 1 cat2
    // merged recovery 108:3 — window bounded by anchored-ayah boundaries
    // inside the single-page pericope, page-fallback variant NOT needed —
    // the EIGHTEENTH full-Qummi surah; hi+cut override (the session-44
    // surah-103 char-0-head class): the PAREN-MARKER'D Kawthar head at
    // CHAR 0 of p.445 PAGE-TOP — a NATURAL start, NO head key + the
    // ALSO-paren'd Kafirun head '(109)' MID-p.445 char 752 -> hi=445 + cut
    // keep-TO, TOC plan end 444 under-counts — the s91 spill class);
    // Majma 3/3 (2 anchored + 1 merged 108:2); Mizan 3/3 ALL anchored;
    // Sunni 3/3 each with ZERO new 404s — the SECOND consecutive
    // fully-gapless surah on every fetched eshia work.
    assert.ok(surahs.includes("108"), "Al-Kawthar (108) present after session-50 onboarding");
    const s108 = payload.surahs["108"];
    assert.equal(s108.name_en, "Al-Kawthar");
    assert.equal(s108.ayahs.length, 3);
    assert.equal(s108.units_per_work.tafsir_tabari, 3, "tabari 3/3 (ZERO new upstream 404s)");
    assert.equal(s108.units_per_work.tafsir_ibn_kathir_ar, 3, "ibn kathir 3/3");
    assert.equal(s108.units_per_work.tafsir_qurtubi, 3, "qurtubi 3/3");
    assert.equal(s108.units_per_work.tafsir_majma_albayan, 3, "majma 3/3 (2 anchored + 1 merged 108:2 'short/unmatchable ayah' detection limit, vol 10 pp.835-838, Kawthar head '(108) سورة الكوثر' TOP p.835 char 6, refs pp.835-838 surfaced 1/3, Kafirun head opens p.839 — no cut)");
    assert.equal((s108.verses_without_unit.tafsir_majma_albayan || []).length, 0, "majma zero honest gaps on surah 108 (key omitted when gapless)");
    assert.equal(s108.units_per_work.tafsir_al_qummi, 3, "qummi 3/3 (2 anchored [108:1/108:2 'ns' fold-tolerant] + ONE cat2 merged recovery 108:3 — recover_qummi_merged_s108.py, window bounded by anchored-ayah boundaries inside the single-page pericope, page-fallback variant NOT needed — the EIGHTEENTH full-Qummi surah after 83/84/86/90/93/94/95/96/97/98/99/100/102/104/105/106/107; hi+cut override (the session-44 surah-103 char-0-head class): the PAREN-MARKER'D Kawthar head '(108) سُورَةُ الْكَوْثَرِ مَكِّيَّةٌ' (print count 3 = Tanzil surah-108) at CHAR 0 of p.445 PAGE-TOP — a NATURAL start, NO head key, TOC plan start 445 agrees + the ALSO-paren-marker'd Kafirun head '(109) سُورَةُ الْكَافِرُونَ مَكِّيَّةٌ' (print count 6 = Tanzil surah-109) MID-p.445 char 752 -> hi=445 + cut keep-TO (TOC plan end 444 under-counts — the s91 spill class), both needles count=1, leak-checks clean)");
    assert.equal((s108.verses_without_unit.tafsir_al_qummi || []).length, 0, "qummi zero honest gaps on surah 108 (key omitted when gapless)");
    assert.equal(s108.units_per_work.tafsir_al_mizan, 3, "al-mizan 3/3 (3/3 ALL anchored, zero merged, zero honest gaps, vol 20 pp.369-373, HEAD_CUT[108] = '( سورة الكوثر' — the Kawthar head sits MID-p.369 char 1457 with the 107 tail preceding, byte-identical to END_CUT[107] one line two roles; END_CUT[108] = '( سورة الكافرون' char 648 of p.373 MID-PAGE — print count 6 = Tanzil surah-109, extracted never typed, NEXT_OPENER (109,1))");
    assert.equal((s108.verses_without_unit.tafsir_al_mizan || []).length, 0, "mizan zero honest gaps on surah 108 (key omitted when gapless)");
    assert.equal(s108.units_per_work.tafsir_kenz_al_daqaiq, 0, "kenz work-scope gap (1407 print hosts surahs 1-4 only)");
    assert.equal(s108.units_per_work.tafsir_al_ayyashi, 0, "ayyashi work-scope gap (print covers surahs 1-18 only)");
    // Session 51 (2026-12-15): Al-Kafirun (109) joins the KB — 48 surahs /
    // 1,437 verses / KB 8,197. Ayah count 6 (substrate-derived FIRST, all
    // three print heads agree: Qummi PAREN-MARKER'D '(109) سُورَةُ الْكَافِرُونَ
    // مَكِّيَّةٌ آيَاتُهَا سِتٌّ (6)' MID-p.445 char 752 — the needle
    // BYTE-IDENTICAL to OVERRIDES[108].cut one line two roles, Majma
    // '(109) سورة الكافرون' TOP p.839, Mizan '( سورة الكافرون' char 648 of
    // p.373 MID-PAGE).
    // Qummi 6/6 ALL anchored on FIRST fetch (109:1-109:6 'ns' fold-tolerant
    // — the NINETEENTH full-Qummi surah, ZERO recoveries needed;
    // COMPOSITE head+hi+cut override: PAREN-MARKER'D Kafirun head MID-p.445
    // char 752 keep-FROM + the ALSO-paren'd Nasr head '(110)'
    // MID-p.446 char 328 — the print carries a BRACKETED '[مَدَنِيَّةٌ]'
    // after مَكِّيَّةٌ, revelation-place dispute documented IN THE PRINT —
    // -> hi=446 + cut keep-TO, TOC plan end 445 under-counts — the s91
    // spill class); Majma 6/6 (2 anchored + 4 merged 109:3/109:4/109:5/109:6);
    // Mizan 6/6 ALL anchored (END_CUT '( سورة النصر' at CHAR 0 of p.376
    // PAGE-TOP — the print titles Nasr مدنية, per-print apparatus
    // difference documented); Sunni 6/6 each with ZERO new 404s — the
    // THIRD consecutive fully-gapless surah on every fetched eshia work.
    assert.ok(surahs.includes("109"), "Al-Kafirun (109) present after session-51 onboarding");
    const s109 = payload.surahs["109"];
    assert.equal(s109.name_en, "Al-Kafirun");
    assert.equal(s109.ayahs.length, 6);
    assert.equal(s109.units_per_work.tafsir_tabari, 6, "tabari 6/6 (ZERO new upstream 404s)");
    assert.equal(s109.units_per_work.tafsir_ibn_kathir_ar, 6, "ibn kathir 6/6");
    assert.equal(s109.units_per_work.tafsir_qurtubi, 6, "qurtubi 6/6");
    assert.equal(s109.units_per_work.tafsir_majma_albayan, 6, "majma 6/6 (2 anchored + 4 merged 109:3/109:4/109:5/109:6 'short/unmatchable ayah' detection limit, vol 10 pp.839-842, Kafirun head '(109) سورة الكافرون' TOP p.839 char 6, refs pp.839-842 surfaced 1/2, Nasr head opens p.843 — no cut)");
    assert.equal((s109.verses_without_unit.tafsir_majma_albayan || []).length, 0, "majma zero honest gaps on surah 109 (key omitted when gapless)");
    assert.equal(s109.units_per_work.tafsir_al_qummi, 6, "qummi 6/6 ALL anchored on FIRST fetch (109:1-109:6 'ns' fold-tolerant — the NINETEENTH full-Qummi surah after 83/84/86/90/93/94/95/96/97/98/99/100/102/104/105/106/107/108, zero honest gaps, ZERO recoveries needed; COMPOSITE head+hi+cut override (the session-32 surah-90 head class + the session-20/78 cut class): the PAREN-MARKER'D Kafirun head '(109) سُورَةُ الْكَافِرُونَ مَكِّيَّةٌ' (print count 6 = Tanzil surah-109) MID-p.445 char 752 — the needle BYTE-IDENTICAL to OVERRIDES[108].cut one line two roles, keep-FROM-needle head key STARTS the span with the 108 tail preceding + the ALSO-paren-marker'd Nasr head '(110) سُورَةُ النَّصْرِ مَكِّيَّةٌ' (print count 3 = Tanzil surah-110; the print apparatus carries a BRACKETED '[مَدَنِيَّةٌ]' right after مَكِّيَّةٌ — the revelation-place dispute documented IN THE PRINT ITSELF, ayah count still agrees) MID-p.446 char 328 -> hi=446 + cut keep-TO (TOC plan end 445 under-counts — the s91 spill class), head + cut needles count=1, leak-checks clean)");
    assert.equal((s109.verses_without_unit.tafsir_al_qummi || []).length, 0, "qummi zero honest gaps on surah 109 (key omitted when gapless)");
    assert.equal(s109.units_per_work.tafsir_al_mizan, 6, "al-mizan 6/6 (6/6 ALL anchored, zero merged, zero honest gaps, vol 20 pp.373-376, HEAD_CUT[109] = '( سورة الكافرون' — the Kafirun head sits MID-p.373 char 648 with the 108 tail preceding, byte-identical to END_CUT[108] one line two roles; END_CUT[109] = '( سورة النصر' at CHAR 0 of p.376 PAGE-TOP — print count 3 = Tanzil surah-110, extracted never typed, NEXT_OPENER (110,1); the print titles Nasr مدنية here — per-print apparatus difference vs Qummi's makkiyya+[مَدَنِيَّةٌ] bracket form, documented)");
    assert.equal((s109.verses_without_unit.tafsir_al_mizan || []).length, 0, "mizan zero honest gaps on surah 109 (key omitted when gapless)");
    assert.equal(s109.units_per_work.tafsir_kenz_al_daqaiq, 0, "kenz work-scope gap (1407 print hosts surahs 1-4 only)");
    assert.equal(s109.units_per_work.tafsir_al_ayyashi, 0, "ayyashi work-scope gap (print covers surahs 1-18 only)");
    // Session 52 (2026-12-15): An-Nasr (110) joins the KB — 49 surahs /
    // 1,440 verses / KB 8,214. Ayah count 3 (substrate-derived FIRST, all
    // three print heads agree: Qummi PAREN-MARKER'D '(110) سُورَةُ النَّصْرِ
    // مَكِّيَّةٌ آيَاتُهَا ثَلَاثٌ (3)' MID-p.446 char 328 with the
    // BRACKETED '[مَدَنِيَّةٌ]' apparatus — revelation-place dispute
    // documented IN THE PRINT, the needle BYTE-IDENTICAL to
    // OVERRIDES[109].cut one line two roles, Majma '(110) سورة النصر' TOP
    // p.843, Mizan '( سورة النصر' CHAR 0 of p.376 PAGE-TOP).
    // Qummi 2/3 + 1 honest gap 110:3 (2 anchored [110:1/110:2 'ns'
    // fold-tolerant]; the cat2 merged recovery ran with an EMPTY window —
    // recover_qummi_merged_s110.py recovered 0, the verse stays a
    // documented honest gap, never guessed; head-only override:
    // PAREN-MARKER'D Nasr head MID-p.446 char 328 keep-FROM + the
    // ALSO-paren'd Lahab head '(111)' PAGE-TOP p.448 char 0 -> hi=447 NO
    // cut, TOC plan end 447 agrees exactly); Majma 3/3 (1 anchored + 2
    // merged 110:1/110:2); Mizan 3/3 ALL anchored (END_CUT '( سورة تبت' —
    // the Mizan print titles surah-111 تبت; UPSTREAM NAMING QUIRK:
    // surah-111 carries THREE different print titles across the sources —
    // Qummi اللَّهَب / Majma المسد / Mizan تبت — all extracted
    // byte-exactly); Sunni 3/3 each with ZERO new 404s.
    assert.ok(surahs.includes("110"), "An-Nasr (110) present after session-52 onboarding");
    const s110 = payload.surahs["110"];
    assert.equal(s110.name_en, "An-Nasr");
    assert.equal(s110.ayahs.length, 3);
    assert.equal(s110.units_per_work.tafsir_tabari, 3, "tabari 3/3 (ZERO new upstream 404s)");
    assert.equal(s110.units_per_work.tafsir_ibn_kathir_ar, 3, "ibn kathir 3/3");
    assert.equal(s110.units_per_work.tafsir_qurtubi, 3, "qurtubi 3/3");
    assert.equal(s110.units_per_work.tafsir_majma_albayan, 3, "majma 3/3 (1 anchored + 2 merged 110:1/110:2 'short/unmatchable ayah' detection limit, vol 10 pp.843-849, Nasr head '(110) سورة النصر' TOP p.843 char 6, refs pp.843-849 surfaced 3, المسد head opens p.850 — no cut)");
    assert.equal((s110.verses_without_unit.tafsir_majma_albayan || []).length, 0, "majma zero honest gaps on surah 110 (key omitted when gapless)");
    assert.equal(s110.units_per_work.tafsir_al_qummi, 2, "qummi 2/3 (2 anchored [110:1/110:2 'ns' fold-tolerant] + 1 honest gap 110:3 — the cat2 merged recovery ran with an EMPTY window (recover_qummi_merged_s110.py recovered 0), the verse stays a documented honest gap, never guessed; head-only override (the session-32 surah-90/92/107 class): the PAREN-MARKER'D Nasr head '(110) سُورَةُ النَّصْرِ مَكِّيَّةٌ' (print count 3 = Tanzil surah-110; the print apparatus carries a BRACKETED '[مَدَنِيَّةٌ]' — revelation-place dispute documented IN THE PRINT) MID-p.446 char 328 — the needle BYTE-IDENTICAL to OVERRIDES[109].cut one line two roles, keep-FROM-needle head key STARTS the span with the 109 tail preceding + the ALSO-paren-marker'd Lahab head '(111) سُورَةُ اللَّهَبِ مَكِّيَّةٌ' (print count 5 = Tanzil surah-111) PAGE-TOP p.448 char 0 -> hi=447 NO cut (TOC plan end 447 agrees exactly), head needle count=1, leak-checks clean)");
    assert.deepEqual(s110.verses_without_unit.tafsir_al_qummi, [3], "qummi honest gap = exactly 110:3");
    assert.equal(s110.units_per_work.tafsir_al_mizan, 3, "al-mizan 3/3 (3/3 ALL anchored, zero merged, zero honest gaps, vol 20 pp.376-383, HEAD_CUT[110] = '( سورة النصر' — the Nasr head sits at CHAR 0 of p.376 PAGE-TOP with the 109 tail ending exactly there, byte-identical to END_CUT[109] one line two roles — the span STARTS at the page top; END_CUT[110] = '( سورة تبت' char 1283 of p.383 MID-PAGE — print count 5 = Tanzil surah-111, extracted never typed, NEXT_OPENER (111,1); the Mizan print titles surah-111 تبت — the THIRD print title variant after Qummi's اللَّهَب and Majma's المسد, documented)");
    assert.equal((s110.verses_without_unit.tafsir_al_mizan || []).length, 0, "mizan zero honest gaps on surah 110 (key omitted when gapless)");
    assert.equal(s110.units_per_work.tafsir_kenz_al_daqaiq, 0, "kenz work-scope gap (1407 print hosts surahs 1-4 only)");
    assert.equal(s110.units_per_work.tafsir_al_ayyashi, 0, "ayyashi work-scope gap (print covers surahs 1-18 only)");
    // Session 53 (2026-12-15): Al-Masad (111) joins the KB — 50 surahs /
    // 1,445 verses / KB 8,244. Ayah count 5 (substrate-derived FIRST, all
    // three print heads agree: Qummi PAREN-MARKER'D '(111) سُورَةُ اللَّهَبِ
    // مَكِّيَّةٌ آيَاتُهَا خَمْسٌ (5)' at CHAR 0 of p.448 PAGE-TOP, Majma
    // '(111) سورة المسد' TOP p.850, Mizan '( سورة تبت' MID-p.383 char 1283
    // — the needle BYTE-IDENTICAL to END_CUT[110] one line two roles).
    // UPSTREAM NAMING QUIRK: surah-111 carries THREE different print
    // titles across the sources — Qummi اللَّهَب / Majma المسد / Mizan
    // تبت — all extracted byte-exactly. NEW PRINT-COUNT QUIRK documented:
    // the Qummi print apparatus counts surah-112 Al-Ikhlas as
    // 'آيَاتُهَا خَمْسٌ 5' (5 ayat) vs the Tanzil substrate 4 — the
    // classic basmala-counted Ikhlas apparatus, recorded via the
    // ALLOW_PRINT_COUNT_QUIRK_N=112:5 probe gate (print_count_quirk_N in
    // the needle JSON); the ayah count still derives from Tanzil FIRST
    // (never the print); Majma and Mizan both count Ikhlas 4 — agreeing
    // with the substrate. Qummi 5/5 ZERO honest gaps (4 anchored
    // [111:1/111:2/111:3/111:4 'ns' fold-tolerant] + ONE cat2 merged
    // recovery of 111:5 — the TWENTIETH full-Qummi surah; COMPOSITE
    // head+hi+cut override: the Lahab head at CHAR 0 = natural start with
    // the head key wired belt-and-suspenders + the Ikhlas head '(112)'
    // MID-p.448 char 777 -> hi=448 + cut keep-TO, TOC plan end 447
    // under-counts — the s91 spill class, documented); Majma 5/5 (3
    // anchored + 2 merged 111:4/111:5); Mizan 5/5 ALL anchored (END_CUT
    // '( سورة الإخلاص' — the Mizan print counts Ikhlas 4, agreeing with
    // the substrate); Sunni 5/5 each with ZERO new 404s.
    assert.ok(surahs.includes("111"), "Al-Masad (111) present after session-53 onboarding");
    const s111 = payload.surahs["111"];
    assert.equal(s111.name_en, "Al-Masad");
    assert.equal(s111.ayahs.length, 5);
    assert.equal(s111.units_per_work.tafsir_tabari, 5, "tabari 5/5 (ZERO new upstream 404s)");
    assert.equal(s111.units_per_work.tafsir_ibn_kathir_ar, 5, "ibn kathir 5/5");
    assert.equal(s111.units_per_work.tafsir_qurtubi, 5, "qurtubi 5/5");
    assert.equal(s111.units_per_work.tafsir_majma_albayan, 5, "majma 5/5 (3 anchored + 2 merged 111:4/111:5 'short/unmatchable ayah' detection limit, vol 10 pp.850-853, المسد head '(111) سورة المسد' TOP p.850 char 6 — the Majma print titles surah-111 المسد — refs pp.850-853 surfaced 3/4/5, Ikhlas head opens p.854 print count 4 AGREES — no cut)");
    assert.equal((s111.verses_without_unit.tafsir_majma_albayan || []).length, 0, "majma zero honest gaps on surah 111 (key omitted when gapless)");
    assert.equal(s111.units_per_work.tafsir_al_qummi, 5, "qummi 5/5 (4 anchored [111:1/111:2/111:3/111:4 'ns' fold-tolerant] + ONE cat2 merged recovery of 111:5 — recover_qummi_merged_s111.py, window bounded by anchored-ayah boundaries inside the single-page pericope, page-fallback variant NOT needed — the TWENTIETH full-Qummi surah, ZERO honest gaps; COMPOSITE head+hi+cut override (the session-50 surah-108 belt-and-suspenders form): the PAREN-MARKER'D Lahab head '(111) سُورَةُ اللَّهَبِ مَكِّيَّةٌ' (print count 5 = Tanzil surah-111) at CHAR 0 of p.448 PAGE-TOP natural start with the head key wired belt-and-suspenders + the Ikhlas head '(112) سُورَةُ الْإِخْلَاصِ مَكِّيَّةُ' MID-p.448 char 777 -> hi=448 + cut keep-TO (TOC plan end 447 under-counts — the s91 spill class, documented); DOCUMENTED PRINT-COUNT QUIRK: the Qummi print apparatus counts surah-112 Al-Ikhlas as 'آيَاتُهَا خَمْسٌ 5' (5 ayat) vs the Tanzil substrate 4 — the classic basmala-counted Ikhlas apparatus, count still derived from Tanzil FIRST, head + cut needles count=1, leak-checks clean)");
    assert.equal((s111.verses_without_unit.tafsir_al_qummi || []).length, 0, "qummi zero honest gaps on surah 111 (key omitted when gapless)");
    assert.equal(s111.units_per_work.tafsir_al_mizan, 5, "al-mizan 5/5 (5/5 ALL anchored, zero merged, zero honest gaps, vol 20 pp.383-387, HEAD_CUT[111] = '( سورة تبت' — the تبت head sits MID-p.383 char 1283 with the 110 tail preceding, byte-identical to END_CUT[110] one line two roles — the Mizan print titles surah-111 تبت, the THIRD print title variant after Qummi's اللَّهَب and Majma's المسد, documented; END_CUT[111] = '( سورة الإخلاص' char 172 of p.387 MID-PAGE — print count 4 = Tanzil surah-112, extracted never typed, NEXT_OPENER (112,1))");
    assert.equal((s111.verses_without_unit.tafsir_al_mizan || []).length, 0, "mizan zero honest gaps on surah 111 (key omitted when gapless)");
    assert.equal(s111.units_per_work.tafsir_kenz_al_daqaiq, 0, "kenz work-scope gap (1407 print hosts surahs 1-4 only)");
    assert.equal(s111.units_per_work.tafsir_al_ayyashi, 0, "ayyashi work-scope gap (print covers surahs 1-18 only)");

    // Session 54 (2026-12-15): Al-Ikhlas (112) joins the KB — 51 surahs /
    // 1,449 verses / KB 8,268. Ayah count 4 (substrate-derived FIRST, all
    // three print heads agree: Qummi PAREN-MARKER'D '(112) سُورَةُ
    // الْإِخْلَاصِ مَكِّيَّةُ آيَاتُهَا خَمْسٌ 5' MID-p.448 char 777 — the
    // print apparatus counts Ikhlas as 5 ayat, the classic basmala-counted
    // Ikhlas quirk (session-53 carried the SAME quirk from the N side),
    // DOCUMENTED as print_count_quirk_S while the ayah count still derives
    // from Tanzil FIRST; Majma '(112) سورة الإخلاص مكية و آياتها أربع' TOP
    // p.854 — أربع 4 AGREES; Mizan '( سورة الإخلاص مكية وهي أربع آيات )'
    // char 172 of p.387 MID-PAGE — أربع 4 AGREES). Qummi 4/4 ZERO honest
    // gaps (2 anchored [112:3/112:4 'ns' fold-tolerant] + TWO cat2 merged
    // recoveries of 112:1/112:2 — the TWENTY-FIRST full-Qummi surah; head
    // keep-FROM mid-page override (the session-32 surah-90 form): the
    // Ikhlas head MID-p.448 char 777 with the Lahab tail preceding — the
    // needle BYTE-IDENTICAL to OVERRIDES[111].cut one line two roles —
    // plus the BARE-marker'd Falaq head '113 سُورَةُ الْفَلَقِ مَكِّيَّةٌ'
    // (print count 5 = Tanzil surah-113) MID-p.449 char 1107 -> hi=449 +
    // cut keep-TO, TOC plan end 448 under-counts — the s91 spill class,
    // documented); Majma 4/4 (3 anchored + 1 merged 112:3); Mizan 4/4 (3
    // anchored + 1 merged 112:4, END_CUT '( سورة الفلق' p.392 char 109
    // MID-PAGE, NEXT_OPENER (113,1)); Sunni 4/4 each with ZERO new 404s.
    assert.ok(surahs.includes("112"), "Al-Ikhlas (112) present after session-54 onboarding");
    const s112 = payload.surahs["112"];
    assert.equal(s112.name_en, "Al-Ikhlas");
    assert.equal(s112.ayahs.length, 4);
    assert.equal(s112.units_per_work.tafsir_tabari, 4, "tabari 4/4 (ZERO new upstream 404s)");
    assert.equal(s112.units_per_work.tafsir_ibn_kathir_ar, 4, "ibn kathir 4/4");
    assert.equal(s112.units_per_work.tafsir_qurtubi, 4, "qurtubi 4/4");
    assert.equal(s112.units_per_work.tafsir_majma_albayan, 4, "majma 4/4 (3 anchored + 1 merged 112:3 'short/unmatchable ayah' detection limit, vol 10 pp.854-863, الإخلاص head '(112) سورة الإخلاص مكية و آياتها أربع' TOP p.854 char 6 — print count 4 AGREES with the substrate — refs pp.854-863 surfaced 1/2/4, Falaq head opens p.864 — no cut)");
    assert.equal((s112.verses_without_unit.tafsir_majma_albayan || []).length, 0, "majma zero honest gaps on surah 112 (key omitted when gapless)");
    assert.equal(s112.units_per_work.tafsir_al_qummi, 4, "qummi 4/4 (2 anchored [112:3/112:4 'ns' fold-tolerant] + TWO cat2 merged recoveries of 112:1/112:2 — recover_qummi_merged_s112.py, windows bounded by anchored-ayah boundaries inside the pp.448-449 pericopes, page-fallback variant NOT needed — the TWENTY-FIRST full-Qummi surah, ZERO honest gaps; head keep-FROM mid-page override (the session-32 surah-90 form): the PAREN-MARKER'D Ikhlas head '(112) سُورَةُ الْإِخْلَاصِ مَكِّيَّةُ' MID-p.448 char 777 with the Lahab tail preceding — the needle BYTE-IDENTICAL to OVERRIDES[111].cut one line two roles — plus the BARE-marker'd Falaq head '113 سُورَةُ الْفَلَقِ مَكِّيَّةٌ' (print count 5 = Tanzil surah-113) MID-p.449 char 1107 -> hi=449 + cut keep-TO (TOC plan end 448 under-counts — the s91 spill class, documented); DOCUMENTED PRINT-COUNT QUIRK now on S ITSELF: the Qummi print apparatus counts Al-Ikhlas ITSELF as 'آيَاتُهَا خَمْسٌ 5' (5 ayat) vs the Tanzil substrate 4 — the classic basmala-counted Ikhlas apparatus, recorded via the EXTENDED ALLOW_PRINT_COUNT_QUIRK_S gate (probe_qummi_generic.py gained the S-side quirk escape), count still derived from Tanzil FIRST, head + cut needles count=1, leak-checks clean)");
    assert.equal((s112.verses_without_unit.tafsir_al_qummi || []).length, 0, "qummi zero honest gaps on surah 112 (key omitted when gapless)");
    assert.equal(s112.units_per_work.tafsir_al_mizan, 4, "al-mizan 4/4 (3 anchored + 1 merged 112:4 'short/unmatchable ayah' detection limit, zero honest gaps, vol 20 pp.387-392, HEAD_CUT[112] = '( سورة الإخلاص' — the Ikhlas head sits MID-p.387 char 172 with the 111 (تبت) tail preceding, byte-identical to END_CUT[111] one line two roles; END_CUT[112] = '( سورة الفلق' char 109 of p.392 MID-PAGE — print count 5 = Tanzil surah-113, extracted never typed, NEXT_OPENER (113,1), AYAH_COUNTS[112] = 4)");
    assert.equal((s112.verses_without_unit.tafsir_al_mizan || []).length, 0, "mizan zero honest gaps on surah 112 (key omitted when gapless)");
    assert.equal(s112.units_per_work.tafsir_kenz_al_daqaiq, 0, "kenz work-scope gap (1407 print hosts surahs 1-4 only)");
    assert.equal(s112.units_per_work.tafsir_al_ayyashi, 0, "ayyashi work-scope gap (print covers surahs 1-18 only)");

    // Session 55 (2026-12-15): Al-Falaq (113) joins the KB — 52 surahs /
    // 1,454 verses / KB 8,296. Ayah count 5 (substrate-derived FIRST, all
    // three print heads agree: Qummi BARE-marker'D '113 سُورَةُ الْفَلَقِ
    // مَكِّيَّةٌ آيَاتُهَا خَمْسٌ 5' MID-p.449 char 1107 — the needle
    // BYTE-IDENTICAL to OVERRIDES[112].cut one line two roles; Majma
    // '(113) سورة الفلق مكية و آياتها خمس' TOP p.864; Mizan '( سورة الفلق
    // مكية وهي خمس آيات )' char 109 of p.392 MID-PAGE). Qummi 3/5 (2
    // anchored [113:1/113:3 'ns' fold-tolerant] + ONE cat2 merged recovery
    // of 113:2; 113:4/113:5 NOT in any cached pericope — left honestly
    // uncovered, never guessed; head-only keep-FROM mid-page override —
    // the session-32 surah-90/110 form, NO hi, NO cut; the Nas head
    // PAREN-MARKER'D with the BRACKETED '[مَدَنِيَّةٌ]' apparatus — the
    // surah-110 Nasr head sibling class, print count 6 = Tanzil surah-114
    // agrees — at CHAR 0 of p.450 PAGE-TOP -> hi=449 NO cut, TOC plan
    // AGREES exactly); Majma 5/5 (2 anchored + 3 merged 113:3/113:4/113:5);
    // Mizan 5/5 ALL anchored (END_CUT '( سورة الناس' p.395 char 712
    // MID-PAGE, NEXT_OPENER (114,1)); Sunni 5/5 each with ZERO new 404s.
    assert.ok(surahs.includes("113"), "Al-Falaq (113) present after session-55 onboarding");
    const s113 = payload.surahs["113"];
    assert.equal(s113.name_en, "Al-Falaq");
    assert.equal(s113.ayahs.length, 5);
    assert.equal(s113.units_per_work.tafsir_tabari, 5, "tabari 5/5 (ZERO new upstream 404s)");
    assert.equal(s113.units_per_work.tafsir_ibn_kathir_ar, 5, "ibn kathir 5/5");
    assert.equal(s113.units_per_work.tafsir_qurtubi, 5, "qurtubi 5/5");
    assert.equal(s113.units_per_work.tafsir_majma_albayan, 5, "majma 5/5 (2 anchored + 3 merged 113:3/113:4/113:5 'short/unmatchable ayah' detection limit, vol 10 pp.864-866, الفلق head '(113) سورة الفلق مكية و آياتها خمس' TOP p.864 char 6 — print count 5 AGREES — refs pp.864-866 surfaced 1/2 — the small Falaq pericope, Nas head opens p.867 — no cut)");
    assert.equal((s113.verses_without_unit.tafsir_majma_albayan || []).length, 0, "majma zero honest gaps on surah 113 (key omitted when gapless)");
    assert.equal(s113.units_per_work.tafsir_al_qummi, 3, "qummi 3/5 (2 anchored [113:1/113:3 'ns' fold-tolerant] + ONE cat2 merged recovery of 113:2 — recover_qummi_merged_s113.py, window bounded by anchored-ayah boundaries inside the p.449 pericope, page-fallback variant NOT needed; 113:4/113:5 NOT in any cached pericope — the edition's own TOC pericope map has no cached entry for them, left honestly uncovered, never guessed; head-only keep-FROM mid-page override (the session-32 surah-90/110 form, NO hi, NO cut): the BARE-marker'D Falaq head '113 سُورَةُ الْفَلَقِ مَكِّيَّةٌ' (print count 5 = Tanzil surah-113, agrees) MID-p.449 char 1107 with the Ikhlas tail preceding — the needle BYTE-IDENTICAL to OVERRIDES[112].cut one line two roles; the Nas head PAREN-MARKER'D with the BRACKETED '[مَدَنِيَّةٌ]' apparatus (the surah-110 Nasr head sibling class, print count 6 = Tanzil surah-114, agrees) at CHAR 0 of p.450 PAGE-TOP -> hi=449 NO cut (TOC plan end 449 AGREES exactly), head needle count=1, leak-checks clean)");
    assert.deepEqual([...s113.verses_without_unit.tafsir_al_qummi].sort((a, b) => a - b), [4, 5], "qummi honest gaps [4, 5] on surah 113");
    assert.equal(s113.units_per_work.tafsir_al_mizan, 5, "al-mizan 5/5 (5/5 ALL anchored, zero merged, zero honest gaps, vol 20 pp.392-395, HEAD_CUT[113] = '( سورة الفلق' — the Falaq head sits MID-p.392 char 109 with the 112 (Ikhlas) tail preceding, byte-identical to END_CUT[112] one line two roles; END_CUT[113] = '( سورة الناس' char 712 of p.395 MID-PAGE — print count 6 = Tanzil surah-114, extracted never typed, NEXT_OPENER (114,1), AYAH_COUNTS[113] = 5)");
    assert.equal((s113.verses_without_unit.tafsir_al_mizan || []).length, 0, "mizan zero honest gaps on surah 113 (key omitted when gapless)");
    assert.equal(s113.units_per_work.tafsir_kenz_al_daqaiq, 0, "kenz work-scope gap (1407 print hosts surahs 1-4 only)");
    assert.equal(s113.units_per_work.tafsir_al_ayyashi, 0, "ayyashi work-scope gap (print covers surahs 1-18 only)");

    // Session 56 (2026-12-15): An-Nas (114) joins the KB — THE COMPLETE
    // QURAN — 53 surahs / 1,460 verses / KB 8,346. Ayah count 6
    // (substrate-derived FIRST, all three print heads agree: Qummi
    // PAREN-MARKER'D '(114) … سِتٌّ (6)' CHAR 0 p.450 PAGE-TOP with the
    // BRACKETED '[مَدَنِيَّةٌ]' apparatus, Majma 'آياتها ست' TOP p.867,
    // Mizan 'ست آيات' char 712 p.395 MID-PAGE). LAST-SURAH class: no
    // next-surah bound exists — the end bounds are structural (Qummi
    // coda p.451 + colophon p.452, Majma back-matter p.871, Mizan
    // colophon p.398), all needles EXTRACTED never typed via
    // probe_s114_last_surah.py. Qummi 6/6 ZERO honest gaps (4 anchored +
    // 2 recovered 114:2/114:3 — the TWENTY-SECOND full-Qummi surah);
    // Majma 6/6 (5 anchored + 1 merged 114:6); Mizan 4/6 (4 anchored +
    // 2 honest gaps 114:2/114:3 — never guessed); Sunni 6/6 each with
    // ZERO new 404s.
    assert.ok(surahs.includes("114"), "An-Nas (114) present after session-56 onboarding — THE COMPLETE QURAN");
    const s114 = payload.surahs["114"];
    assert.equal(s114.name_en, "An-Nas");
    assert.equal(s114.ayahs.length, 6);
    assert.equal(s114.units_per_work.tafsir_tabari, 6, "tabari 6/6 (ZERO new upstream 404s)");
    assert.equal(s114.units_per_work.tafsir_ibn_kathir_ar, 6, "ibn kathir 6/6");
    assert.equal(s114.units_per_work.tafsir_qurtubi, 6, "qurtubi 6/6");
    assert.equal(s114.units_per_work.tafsir_majma_albayan, 6, "majma 6/6 (5 anchored + 1 merged 114:6 'short/unmatchable ayah' detection limit, vol 10 pp.867-870, الناس head '(114) سورة الناس مكية و آياتها ست' TOP p.867 char 6 — print count 6 AGREES — refs pp.868-869 surfaced 1/2/4 + 2/3/4/5 max 5 = FULL count, p.870 = prose discussion tail; the توضيح on p.867 says مدنية — the revelation-place dispute documented IN THE PRINT; the print's BACK-MATTER (duplicated TOC) starts p.871 -> span exclusive of it, NO cut — the structural back-matter boundary replaces the next-head bound)");
    assert.equal((s114.verses_without_unit.tafsir_majma_albayan || []).length, 0, "majma zero honest gaps on surah 114 (key omitted when gapless)");
    assert.equal(s114.units_per_work.tafsir_al_qummi, 6, "qummi 6/6 (4 anchored [114:1/114:4/114:5/114:6 'ns' fold-tolerant] + TWO cat2 merged recoveries of 114:2/114:3 — recover_qummi_merged_s114.py, windows bounded by anchored-ayah boundaries inside the p.450 pericope, page-fallback variant NOT needed — the TWENTY-SECOND full-Qummi surah, ZERO honest gaps; LAST-SURAH natural-start class: the PAREN-MARKER'D Nas head '(114) سُورَةُ النَّاسِ مَكِّيَّةٌ' (print count 6 = Tanzil surah-114, agrees) with the BRACKETED '[مَدَنِيَّةٌ]' apparatus (the revelation-place dispute documented IN THE PRINT, the surah-110 Nasr head sibling class) at CHAR 0 of p.450 PAGE-TOP — head key wired belt-and-suspenders (the head needle is p.450's own prefix, asserted post-wire) + the CODA-BOUNDARY cut (extracted 54-char chain opening of p.451): p.451 opens the print's closing coda (the Quran-compilation hadith) and p.452 the COLOPHON ('قد وقع الفراغ من تصحيح هذا الكتاب المستطاب…') — the cut trims both, blob keeps p.450 only (the edition's own TOC pericope is (450, 1-6), zero 114 refs beyond it), cut needle count=1, leak-checks clean)");
    assert.equal((s114.verses_without_unit.tafsir_al_qummi || []).length, 0, "qummi zero honest gaps on surah 114 (key omitted when gapless)");
    assert.equal(s114.units_per_work.tafsir_al_mizan, 4, "al-mizan 4/6 (4 anchored, vol 20 pp.395-398, HEAD_CUT[114] = '( سورة الناس' — the Nas head sits MID-p.395 char 712 with the 113 (Falaq) tail preceding, byte-identical to END_CUT[113] one line two roles; END_CUT[114] = the COLOPHON formula (extracted 'تم الكتاب والحمد لله واتفق الفراغ من تأليفه في ليلة القدر المباركة الثالثة والعشرين من ليالي شهر رمضان من شهور سنة اثنتين وتسعين وثلاثمائة بعد الألف من الهجرة' needle MID-p.398 @663 — the author's completion note, 23 Ramadan 392 AH; the closing waswas-hadith before it IS part of the pericope, the 114:4 theme), NO NEXT_OPENER[114] (no surah 115 — the documented NO-19-entry precedent); 2 honest gaps 114:2/114:3 'no >=2-word run of the ayah printable in-span (honest gap)' — the ayat are too short for the contiguous-anchor requirement in the served print, no unit emitted, never guessed)");
    assert.deepEqual([...s114.verses_without_unit.tafsir_al_mizan].sort((a, b) => a - b), [2, 3], "mizan honest gaps [2, 3] on surah 114");
    assert.equal(s114.units_per_work.tafsir_kenz_al_daqaiq, 0, "kenz work-scope gap (1407 print hosts surahs 1-4 only)");
    assert.equal(s114.units_per_work.tafsir_al_ayyashi, 0, "ayyashi work-scope gap (print covers surahs 1-18 only)");

    // Session 57 (2026-12-15): Al-Ma'idah (5) joins the KB — 54 surahs /
    // 1,580 verses / KB 9,047 — the post-tail gap-fill phase begins (the
    // tail 71-114 completed in sessions 40-56). Ayah count 120
    // (substrate-derived FIRST, all three print heads agree: Qummi BARE
    // '5 سورة المائدة مدنية و هي مائة و عشرون آية 120' MID-vol1-p.160
    // char 276 — NO tashkeel in this early-print region; Majma '(5) سورة
    // المائدة مدنية و آياتها عشرون و مائة' TOP p.231; Mizan QUOTED
    // '« سورة المائدة مدنية وهي مائة وعشرون آية »' char 508 p.156 MID-PAGE
    // — a NEW head-form class (« » not parens); all three prints say
    // مدنية = api.quran.com). Qummi 118/120 (93 anchored + 25 cat2
    // merged recoveries; 5:10/5:50 honest gaps — never guessed);
    // Majma 120/120 (114 anchored + 6 merged); Mizan 120/120 ALL
    // anchored (the FIRST TWO-TUPLE span); Sunni Tabari 120, Ibn Kathir
    // 119 (ONE NEW upstream 404: 5:97 — documented), Qurtubi 120.
    assert.ok(surahs.includes("5"), "Al-Ma'idah (5) present after session-57 onboarding");
    const s5 = payload.surahs["5"];
    assert.equal(s5.name_en, "Al-Ma'idah");
    assert.equal(s5.ayahs.length, 120);
    assert.equal(s5.units_per_work.tafsir_tabari, 120, "tabari 120/120");
    assert.equal(s5.units_per_work.tafsir_ibn_kathir_ar, 119, "ibn kathir 119/120 (ONE NEW upstream 404: 5:97 — a documented honest gap, retried live, never guessed)");
    assert.deepEqual([...s5.verses_without_unit.tafsir_ibn_kathir_ar].sort((a, b) => a - b), [97], "ibn kathir honest gap [97] on surah 5 (upstream 404)");
    assert.equal(s5.units_per_work.tafsir_qurtubi, 120, "qurtubi 120/120");
    assert.equal(s5.units_per_work.tafsir_majma_albayan, 120, "majma 120/120 (114 anchored + 6 merged 'short/unmatchable ayah' detection limit, vol 3 pp.231-418, المائدة head '(5) سورة المائدة مدنية و آياتها عشرون و مائة' TOP p.231 char 6 — print count 120 AGREES — refs surfaced up to 119, BACK-MATTER p.419 -> span exclusive NO cut — the surah-114 structural-boundary class, surah-6 head cross-volume vol 4)");
    assert.equal((s5.verses_without_unit.tafsir_majma_albayan || []).length, 0, "majma zero honest gaps on surah 5 (key omitted when gapless)");
    assert.equal(s5.units_per_work.tafsir_al_qummi, 118, "qummi 118/120 (93 anchored + 25 cat2 merged recoveries — recover_qummi_merged_s5.py, ALL windows bounded by anchored-ayah boundaries inside the pp.160-193 pericopes, page-fallback variant NOT needed; 5:10/5:50 NOT in any cached pericope — the edition's own TOC pericope map has no cached entry for them, left honestly uncovered, never guessed; COMPOSITE head+hi+cut override (the session-50/108 belt-and-suspenders class; the head role the session-32 surah-90 form): the BARE-marker'D Ma'idah head '5 سورة المائدة مدنية و هي مائة و عشرون آية 120' (print count 120 = Tanzil surah-5, agrees; NO tashkeel in this early-print region, unlike the diacritic-heavy late-surah heads) MID-vol1-p.160 char 276 with the 4:176 tail preceding — the FIRST vol-1 entry in the OVERRIDES dict — plus the An'am head '6 سورة الأنعام' MID-p.193 char 1707 -> hi=193 + cut keep-TO (TOC plan end 192 under-counts — the s91 spill class, documented), head + cut needles count=1, leak-checks clean)");
    assert.deepEqual([...s5.verses_without_unit.tafsir_al_qummi].sort((a, b) => a - b), [10, 50], "qummi honest gaps [10, 50] on surah 5");
    assert.equal(s5.units_per_work.tafsir_al_mizan, 120, "al-mizan 120/120 (5/5 — the FIRST TWO-TUPLE span in the SPANS dict: vol 5 pp.156-401 + vol 6 pp.1-377, the interleaved Mizan essay structure — the established precedent; HEAD_CUT[5] = the QUOTED apparatus head '« سورة المائدة مدنية وهي مائة وعشرون آية »' — a NEW head-form class (« » not parens; print count مائة وعشرون آية = 120 = Tanzil surah-5, AGREES; the head says مدنية = api.quran.com) MID-vol5-p.156 char 508 with the 4:176 tail preceding -> keep-FROM; NO END_CUT — no An'am head inside the span (surah 6 starts in Mizan vol 7, cross-volume): the vol-tail completion note '(تم والحمد لله)' on vol 6 p.377 replaces the next-head bound (the surah-114 structural-boundary class; vol 6 p.378 = blank-page note, p.379 = الفهرس, vol 5 p.402 = فهرس); NEXT_OPENER (6,1), AYAH_COUNTS[5] = 120; 120/120 ALL anchored, zero merged, zero honest gaps)");
    assert.equal((s5.verses_without_unit.tafsir_al_mizan || []).length, 0, "mizan zero honest gaps on surah 5 (key omitted when gapless)");
    assert.equal(s5.units_per_work.tafsir_kenz_al_daqaiq, 0, "kenz work-scope gap (1407 print hosts surahs 1-4 only)");
    assert.equal(s5.units_per_work.tafsir_al_ayyashi, 0, "ayyashi work-scope gap (print covers surahs 1-18 only)");
    // Session 58 (2026-12-16): Al-A'raf (7) scope 7:1-100 joins the KB —
    // 55 surahs / 1,680 verses / KB 9,639 — the FIRST partial-scope surah
    // (7:1-100 of 206, the surah-6 74-90 partial precedent; the full Mizan
    // A'raf territory runs pp.5-300+ with heavy essay interleaving, the
    // 7:101-206 remainder queued). Ayah count 206 for the full surah
    // (substrate-derived FIRST, all three print heads agree: Qummi BARE
    // '7 سورة الأعراف مكية و هي مائتان و ست آية 206' MID-vol1-p.222 char
    // 1847 — the HEAD-ONLY override class, the plan supplies (222,238)
    // from the TOC pericope map for the 1-100 targets; Majma '(7) سورة
    // الأعراف مكية و آياتها ست و مائتان (206)' TOP vol4 p.608 — the
    // print's توضيح records a Medinan opinion (قتادة و الضحاك) against the
    // head's مكية, documented in-print, api.quran.com Meccan; Mizan
    // ARABIC-INDIC '(٧) سورة الأعراف مكية وهي مائتا وستة آية (٢٠٦)' char
    // 23 of vol8 p.5 — a NEW head-form class, only the section basmala
    // precedes, vol 8 pp.1-4 are blank بدون متن). Sunni fill 300 fetches
    // ZERO new upstream 404s; Qummi 94/100 (55 anchored + 39 cat2 merged
    // recoveries; SIX honest TOC gaps 7:12/13/14/15/16/25 — NO pericope
    // in the edition's own map, never guessed); Majma 100/100 ZERO honest
    // gaps (90 anchored + 10 merged; scope span (608,700) — p.700 carries
    // the 7:100-101 group discussion); Mizan 98/100 (94 anchored + 4
    // merged; TWO honest gaps 7:6/7:39; scope span (8,5,204); fetched via
    // the TARGETED DRIVER, 200 pages pre-cached, zero drift). SESSION-58
    // MACHINERY FIX: the Majma segment_surah gained the inversion guard
    // (the s1 Qummi hardening class) — the head-page apparatus refs
    // {29,137} inverted nine merged windows to 0 chars; the guard opens
    // at the nearest preceding anchor IN BLOB ORDER.
    assert.ok(surahs.includes("7"), "Al-A'raf (7) present after session-58 onboarding");
    const s7 = payload.surahs["7"];
    assert.equal(s7.name_en, "Al-A'raf");
    assert.equal(s7.ayahs.length, 100);
    assert.equal(s7.units_per_work.tafsir_tabari, 100, "tabari 100/100 (300 fetches, ZERO new upstream 404s)");
    assert.equal(s7.units_per_work.tafsir_ibn_kathir_ar, 100, "ibn kathir 100/100 (zero new upstream 404s)");
    assert.equal(s7.units_per_work.tafsir_qurtubi, 100, "qurtubi 100/100");
    assert.equal(s7.units_per_work.tafsir_majma_albayan, 100, "majma 100/100 (90 anchored + 10 merged 7:1/6/24/52/68/72/80/86/91/98 'short/unmatchable ayah' detection limit, vol 4 pp.608-700, head TOP p.608 char 6 — print count 206 AGREES; the توضيح records a Medinan opinion (قتادة و الضحاك) — documented in-print, api Meccan; scope-bounded span: p.699 refs {99}, p.700 refs {100,101} — the 7:100-101 group, 100 is a target — pp.701-702 ref-less lughat, p.703 jumps to {106,107}; zero honest gaps)");
    assert.equal((s7.verses_without_unit.tafsir_majma_albayan || []).length, 0, "majma zero honest gaps on surah 7 (key omitted when gapless)");
    assert.equal(s7.units_per_work.tafsir_al_qummi, 94, "qummi 94/100 (55 anchored + 39 cat2 merged recoveries; HEAD-ONLY override class — BARE-marker'D A'raf head '7 سورة الأعراف مكية و هي مائتان و ست آية 206' MID-vol1-p.222 char 1847 (print count 206 = Tanzil surah-7), keep-FROM with the 6:165 tail preceding, the plan supplies lo/hi (222,238) from the TOC pericope map for the 1-100 targets — the {head}-only form, NO hi/cut needed; head needle count=1 in the pp.222-238 blob)");
    assert.deepEqual([...s7.verses_without_unit.tafsir_al_qummi].sort((a, b) => a - b), [12, 13, 14, 15, 16, 25], "qummi honest gaps [12,13,14,15,16,25] deepEqual (NO TOC pericope — the edition's own map jumps 1-11 -> 17-24 -> 26-39, left honestly uncovered, never guessed)");
    assert.equal(s7.units_per_work.tafsir_al_mizan, 98, "al-mizan 98/100 (94 anchored + 4 merged 7:1/42/76/93, scope span (8, 5, 204) — the 7:1-100 scope of the 206-ayah surah, the surah-6 partial-scope precedent; HEAD_CUT[7] = the ARABIC-INDIC numeral head '(٧) سورة الأعراف مكية وهي مائتا وستة آية (٢٠٦)' — a NEW head-form class (٧ in parens; print count ٢٠٦ = 206 = Tanzil, AGREES) — keep-FROM belt-and-suspenders, only the section basmala precedes at char 23 (vol 8 pp.1-4 blank بدون متن); NO END_CUT / NO NEXT_OPENER / NO AYAH_COUNTS[7] (print count agrees — no quirk); TARGETED DRIVER fetch_mizan_s7_targeted.py, 200 span pages pre-cached, zero page drift)");
    assert.deepEqual([...s7.verses_without_unit.tafsir_al_mizan].sort((a, b) => a - b), [6, 39], "mizan honest gaps [6,39] deepEqual (7:6 'no >=2-word run of the ayah printable in-span', 7:39 'ayah run located but full ayah text not printable contiguously — print split by apparatus', never guessed)");
    assert.equal(s7.units_per_work.tafsir_kenz_al_daqaiq, 0, "kenz work-scope gap (1407 print hosts surahs 1-4 only)");
    assert.equal(s7.units_per_work.tafsir_al_ayyashi, 0, "ayyashi work-scope gap (print covers surahs 1-18 only)");














    // Session 44 (2026-12-14): At-Takathur (102) joins the KB — 41 surahs /
    // 1,400 verses / KB 7,976. Ayah count 8 (substrate-derived FIRST, all
    // three print heads agree: Qummi MARKER'D '102 سُورَةُ التَّكَاثُرِ
    // مَكِّيَّةٌ آيَاتُهَا ثَمَانٌ 8' MID-p.440 char 657 — the needle
    // BYTE-IDENTICAL to OVERRIDES[101].cut one line two roles, Majma
    // '(102) سورة التكاثر' TOP p.810, Mizan '( سورة التكاثر' char 761 of
    // p.350 MID-PAGE).
    // Qummi 8/8 (3 anchored [102:1/102:2/102:8 'ns' fold-tolerant] + 5 cat2
    // merged recoveries 102:3/102:4/102:5/102:6/102:7 — windows bounded by
    // anchored-ayah boundaries inside the single-page pericope, page-fallback
    // variant NOT needed — the THIRTEENTH full-Qummi surah; head+hi override
    // (NO cut): MARKER'D Takathur head MID-p.440 char 657 keep-FROM + the
    // PAREN-MARKER '(103)' 'Asr head at CHAR 0 of p.441 PAGE-TOP -> hi=440,
    // TOC plan agrees); Majma 8/8 (7 anchored + 1 merged 102:8); Mizan 7/8
    // (7 anchored, ONE honest gap 102:8 'skip ayah split by apparatus
    // in-span' — a NEW note class, never guessed); Sunni 8/8 each with ZERO
    // new 404s.
    assert.ok(surahs.includes("102"), "At-Takathur (102) present after session-44 onboarding");
    const s102 = payload.surahs["102"];
    assert.equal(s102.name_en, "At-Takathur");
    assert.equal(s102.ayahs.length, 8);
    assert.equal(s102.units_per_work.tafsir_tabari, 8, "tabari 8/8 (ZERO new upstream 404s)");
    assert.equal(s102.units_per_work.tafsir_ibn_kathir_ar, 8, "ibn kathir 8/8");
    assert.equal(s102.units_per_work.tafsir_qurtubi, 8, "qurtubi 8/8");
    assert.equal(s102.units_per_work.tafsir_majma_albayan, 8, "majma 8/8 (7 anchored + 1 merged 102:8 'short/unmatchable ayah' detection limit, vol 10 pp.810-813, Takathur head '(102) سورة التكاثر' TOP p.810 char 6, refs pp.810-813 max surfaced 7, 'Asr head opens p.814 — no cut)");
    assert.equal((s102.verses_without_unit.tafsir_majma_albayan || []).length, 0, "majma zero honest gaps on surah 102 (key omitted when gapless)");
    assert.equal(s102.units_per_work.tafsir_al_qummi, 8, "qummi 8/8 (3 anchored [102:1/102:2/102:8 'ns' fold-tolerant] + 5 cat2 merged recoveries 102:3/102:4/102:5/102:6/102:7 — recover_qummi_merged_s102.py, windows bounded by anchored-ayah boundaries inside the single-page pericope, page-fallback variant NOT needed — the THIRTEENTH full-Qummi surah after 83/84/86/90/93/94/95/96/97/98/99/100; head+hi override (NO cut — the session-32 surah-90 head class + the session-42 s100 page-top-end class): MARKER'D Takathur head '102 سُورَةُ التَّكَاثُرِ مَكِّيَّةٌ' (print count 8 = Tanzil surah-102) MID-p.440 char 657 — the needle BYTE-IDENTICAL to OVERRIDES[101].cut one line two roles, keep-FROM-needle head key STARTS the span with the 101:11 tail preceding + the PAREN-MARKER '(103) سُورَةُ الْعَصْرِ مَكِّيَّةٌ' (print count 3 = Tanzil surah-103 — a NEW apparatus-form discovery: the print mixes the bare-digit marker '102 ' with the paren marker '(103)') at CHAR 0 of p.441 PAGE-TOP -> hi=440, NO cut (TOC plan end 440 agrees), head needle count=1, leak-checks clean)");
    assert.equal((s102.verses_without_unit.tafsir_al_qummi || []).length, 0, "qummi zero honest gaps on surah 102 (key omitted when gapless)");
    assert.equal(s102.units_per_work.tafsir_al_mizan, 7, "al-mizan 7/8 (7 anchored, vol 20 pp.350-355, HEAD_CUT[102] = '( سورة التكاثر' — the Takathur head sits MID-p.350 char 761 with the 101:11 tail preceding, byte-identical to END_CUT[101] one line two roles; END_CUT[102] = '( سورة العصر' char 789 of p.355 MID-PAGE — print count 3 = Tanzil surah-103, extracted never typed, NEXT_OPENER (103,1); ONE honest gap 102:8 'skip ayah split by apparatus in-span (honest gap)' — a NEW note class: the ayah's text is split by an apparatus marker in the served print, the contiguous-anchor requirement fails, no unit emitted — never guessed)");
    assert.deepEqual(s102.verses_without_unit.tafsir_al_mizan, [8], "mizan sole honest gap is 102:8 (ayah split by apparatus in-span)");
    assert.equal(s102.units_per_work.tafsir_kenz_al_daqaiq, 0, "kenz work-scope gap (1407 print hosts surahs 1-4 only)");
    assert.equal(s102.units_per_work.tafsir_al_ayyashi, 0, "ayyashi work-scope gap (print covers surahs 1-18 only)");










    // 8th work, Tafsir al-Ayyashi (phase4e): earliest riwayat-class Imami witness,
    // 7/7 on Fatihah; the Rasuli print covers surahs 1-18 only (incomplete edition,
    // honest work gaps on 19/36/55/60/67/71/72)
    assert.equal(s1.units_per_work.tafsir_al_ayyashi, 7, "ayyashi 7/7 on Fatihah (eshia book 12013 vol 1 pp. 19-24, head-verified)");
    // 7th work, Tafsir Kenz al-Daqa'iq (phase4d): riwayat-class Imami witness,
    // FULL coverage on surahs 1-2's ingested verses
    assert.equal(s1.units_per_work.tafsir_kenz_al_daqaiq, 7, "kenz 7/7 on Fatihah (page-grain windows, eshia book 12022 vol 1 pp. 23-70)");
    assert.ok(surahs.includes("2"), "Al-Baqarah (2) present");
    const s2 = payload.surahs["2"];
    assert.equal(s2.units_per_work.tafsir_kenz_al_daqaiq, 55, "kenz 55/55 on the Baqarah ingested set (eshia book 12022 vol 1 pp. 71-701)");
    assert.equal((s2.verses_without_unit.tafsir_kenz_al_daqaiq || []).length, 0, "kenz zero honest gaps on surah 2 (key omitted when gapless)");
    // Al-Mizan on Al-Mumtahanah (2026-12-05): 13/13 bracketed-anchored, vol 19 pp. 225-246
    assert.ok(surahs.includes("60"), "Al-Mumtahanah (60) present");
    const s60 = payload.surahs["60"];
    assert.equal(s60.name_en, "Al-Mumtahanah");
    assert.equal(s60.ayahs.length, 13);
    assert.equal(s60.units_per_work.tafsir_al_mizan, 13, "al-mizan 13 (vol 19 pp. 225-246, all bracketed-anchored)");
    assert.equal(s60.units_per_work.tafsir_tabari, 13);
    assert.equal(s60.units_per_work.tafsir_ibn_kathir_ar, 13);
    assert.equal(s60.units_per_work.tafsir_qurtubi, 13);
    assert.equal(s60.units_per_work.tafsir_majma_albayan, 13);
    assert.equal(s60.units_per_work.tafsir_al_qummi, 9, "qummi 9 (honest gaps 60:2/5/6/9)");
    assert.deepEqual([...s60.verses_without_unit.tafsir_al_qummi].sort((a, b) => a - b), [2, 5, 6, 9], "qummi honest gap [2,5,6,9]");
    assert.equal((s60.verses_without_unit.tafsir_al_ayyashi || []).length, 13, "ayyashi work-scope gap: all 13 surah-60 verses (print ends at surah 18, editor statement vol2 p354)");
    // Al-Mizan on Maryam (2026-12-08): 97/98 units — the largest Al-Mizan surah
    // to date, via eshia 12016 vol 14 pp. 5-117 (head "( سورة مريم مكية وهي
    // ثمان وتسعون آية )" verified at the top of p.5; Taha head p.118 pins the
    // end). 92/98 bracketed-anchored + 5 honest merged flags; 19:48 became an
    // honest gap when the merged extraction gained the containment contract
    // (2026-12-08: every produced unit now provably contains its own ayah —
    // segments that cannot are SKIPPED as honest gaps, never shipped).
    // Degenerate-opener lesson recorded: no NEXT_OPENER cut for 20:1 ('طه' —
    // any quote containing a ط→ه sequence fires it; span-end enforcement
    // instead). qummi 89 with the honest gap [32,33,35-38,58,63,64] asserted
    // as deepEqual; ayyashi 0 (all 98 = work-scope gap, print ends at surah
    // 18).
    assert.ok(surahs.includes("19"), "Maryam (19) present after the 2026-12-08 Al-Mizan fill");
    const s19 = payload.surahs["19"];
    assert.equal(s19.name_en, "Maryam");
    assert.equal(s19.ayahs.length, 98);
    assert.equal(s19.units_per_work.tafsir_al_mizan, 97, "al-mizan 97/98 (vol 14 pp. 5-117, 92 bracketed-anchored + 5 merged-with-ayah; 19:48 honest gap under the containment contract)");
    assert.deepEqual([...s19.verses_without_unit.tafsir_al_mizan].sort((a, b) => a - b), [48], "al-mizan honest gap [48] (ay printed split by apparatus in-span)");
    assert.equal(s19.units_per_work.tafsir_al_qummi, 89, "qummi 89 (honest gaps 19:32/33/35-38/58/63/64)");
    assert.deepEqual([...s19.verses_without_unit.tafsir_al_qummi].sort((a, b) => a - b), [32, 33, 35, 36, 37, 38, 58, 63, 64], "qummi honest gap [32,33,35-38,58,63,64]");
    assert.equal((s19.verses_without_unit.tafsir_al_ayyashi || []).length, 98, "ayyashi work-scope gap: all 98 surah-19 verses (print ends at surah 18, editor statement vol2 p354)");
    // Al-Mizan on Baqarah (2026-12-08): 42/55 of the ingested 2:1-141 target
    // set, via eshia 12016 vol 1 pp. 43-314 (head verified at the top of p.43,
    // 2026-12-05; 2:142 "سيقول السفهاء" first needle hit at p.315 pins the
    // end). 20 bracketed-anchored + 22 merged-with-ayah; 13 honest gaps
    // (2:5/13/14/16/20/27/33/125/126/127/129/133/140 — ayat the print
    // splits with inline apparatus or discusses without a printable run).
    // This fill drove the 2026-12-08 extraction hardening: locus-based merged
    // bracketing + the containment contract (every produced unit provably
    // contains its own ayah; anything else is an honest skipped gap).
    // Session 16: multi-occurrence candidate loci + whitespace-free
    // containment fallback recovered 2:135 (its text sat verbatim in the
    // 2:133-141 group block p.309 all along; the spaced matcher missed it
    // because the transcription writes 'تهتد وا'). The contract is unchanged:
    // the stored quote is still a raw verbatim substring (G2-checked).
    assert.ok(surahs.includes("2"), "Baqarah (2) present after the 2026-12-08 Al-Mizan fill");
    const s2am = payload.surahs["2"];
    assert.equal(s2am.name_en, "Al-Baqarah");
    assert.equal(s2am.ayahs.length, 55);
    assert.equal(s2am.units_per_work.tafsir_al_mizan, 42, "al-mizan 42/55 (vol 1 pp. 43-314, 20 bracketed-anchored + 22 merged-with-ayah; 2:135 nospace-locus recovery)");
    assert.deepEqual([...s2am.verses_without_unit.tafsir_al_mizan].sort((a, b) => a - b), [5, 13, 14, 16, 20, 27, 33, 125, 126, 127, 129, 133, 140], "al-mizan honest gaps under the containment contract (2:135 recovered session 16)");
    // Majma' al-Bayan on Ya-Sin (2026-12-08, session 15 — queue item 2): the
    // 2026-12-04 stub audit (vols 2/3/7/8 serving 91-byte stubs) is superseded
    // — the vol-8 TAIL serves content again (p500 = Luqman, p680 = 36:83,
    // p740 = Sad); the volume TOC at out-of-range p860 pins BOTH span ends
    // (يس 646 / الصافات 681). 83/83 units: 57 bracketed-anchored + 26
    // merged-with-neighbor honest flags.
    assert.ok(surahs.includes("36"), "Ya-Sin (36) present");
    const s36 = payload.surahs["36"];
    assert.equal(s36.name_en, "Ya-Sin");
    assert.equal(s36.ayahs.length, 83);
    assert.equal(s36.units_per_work.tafsir_majma_albayan, 83, "majma 83/83 (vol 8 pp. 646-680 TOC-pinned: يس 646 / الصافات 681; 57 anchored + 26 honest merged flags)");
    assert.ok(!(s36.verses_without_unit || {}).tafsir_majma_albayan, "majma zero per-verse gaps on Ya-Sin");
    assert.ok(payload.surahs["1"].units_per_work.tafsir_kenz_al_daqaiq >= 7 || payload.surahs["2"].units_per_work.tafsir_kenz_al_daqaiq >= 55, "kenz units visible via list_coverage");
    // Kenz al-Daqa'iq reaches Ali 'Imran (2026-12-08, session 16 — queue item 4):
    // first new-surah onboarding beyond the original 12 — surah 3 verses 1-200
    // scaffolded (api.quran.com meta, page_number field after the API's
    // by_key chapter-object removal; arabic_text fold-verified 200/200 against
    // the stored Tanzil uthmani) + morphology attached + Kenz vol2 pp. 8-334
    // (al-Imran section, page-chrome header boundaries verified) — 200/200
    // units anchored, ZERO honest gaps (the riwayat compilation quotes every
    // verse). Kenz 62 -> 262.
    assert.ok(payload.surahs.includes ? payload.surahs.includes("3") : payload.surahs["3"], "Ali 'Imran (3) present after the session-16 onboarding");
    const s3 = payload.surahs["3"];
    assert.equal(s3.name_en, "Ali 'Imran");
    assert.equal(s3.ayahs.length, 200);
    assert.equal(s3.units_per_work.tafsir_kenz_al_daqaiq, 200, "kenz 200/200 on al-Imran (vol2 pp. 8-334, all anchored, zero honest gaps)");
    assert.ok(!(s3.verses_without_unit || {}).tafsir_kenz_al_daqaiq, "kenz zero per-verse gaps on Ali 'Imran");
    // session-17 Sunni-side fill: the full PD Arabic Sunni side now covers ALL 14 surahs.
    assert.equal(s3.units_per_work.tafsir_tabari, 200, "tabari 200/200 on al-Imran (session-17 Sunni fill)");
    assert.equal(s3.units_per_work.tafsir_ibn_kathir_ar, 200, "ibn kathir 200/200 on al-Imran (session-17 Sunni fill)");
    assert.equal(s3.units_per_work.tafsir_qurtubi, 200, "qurtubi 200/200 on al-Imran (session-17 Sunni fill)");
    assert.ok(payload._provenance, "provenance attached");
    assert.ok(payload.note.includes("honest gaps"), "gap semantics disclosed");
    // Kenz al-Daqa'iq reaches An-Nisa (2026-12-08, session 17 — queue item 4 surah 2 of 3+4):
    // surah 4 verses 1-176 scaffolded (api.quran.com v4, arabic_text fold-verified
    // 176/176 against the stored sha256-anchored Tanzil uthmani, zero mismatches)
    // + morphology re-ingested (815 verse files) + Kenz vol2 pp. 335-703 (an-Nisa
    // section, span pre-wired session 16, head-marker basis in spans.json) —
    // 176/176 units anchored, ZERO honest gaps (the riwayat compilation quotes
    // every verse). Kenz 262 -> 438; dataset total 2,882 -> 3,058
    // (imami 1,569 -> 1,745); 14 surahs / 815 verses.
    assert.ok(payload.surahs.includes ? payload.surahs.includes("4") : payload.surahs["4"], "An-Nisa (4) present after the session-17 onboarding");
    const s4 = payload.surahs["4"];
    assert.equal(s4.name_en, "An-Nisa");
    assert.equal(s4.ayahs.length, 176);
    assert.equal(s4.units_per_work.tafsir_kenz_al_daqaiq, 176, "kenz 176/176 on an-Nisa (vol2 pp. 335-703, all anchored, zero honest gaps)");
    assert.ok(!(s4.verses_without_unit || {}).tafsir_kenz_al_daqaiq, "kenz zero per-verse gaps on An-Nisa");
    assert.equal(s4.units_per_work.tafsir_tabari, 176, "tabari 176/176 on an-Nisa (session-17 Sunni fill)");
    assert.equal(s4.units_per_work.tafsir_ibn_kathir_ar, 176, "ibn kathir 176/176 on an-Nisa (session-17 Sunni fill)");
    assert.equal(s4.units_per_work.tafsir_qurtubi, 176, "qurtubi 176/176 on an-Nisa (session-17 Sunni fill)");
    const sunni4 = s4.units_per_work.tafsir_tabari + s4.units_per_work.tafsir_ibn_kathir_ar + s4.units_per_work.tafsir_qurtubi;
    assert.ok(sunni4 > 0 && s4.units_per_work.tafsir_kenz_al_daqaiq > 0, "An-Nisa carries BOTH traditions side by side");
  } finally { child.kill(); }
});
