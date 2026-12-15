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


## v0.46.0 — Al-A'raf (7) scope 7:1-100 joins the KB: 55 surahs / 1,680 verses / KB 9,639 (session 58 — the first partial-scope surah)

s7 asserts cover all works: Tabari 100/100, Ibn Kathir 100/100, Qurtubi
100/100 (300 fetches, ZERO new upstream 404s), Majma 100/100 (90 anchored +
10 merged, vol 4 pp.608-700, head TOP p.608 char 6 — print count 206 AGREES;
the توضيح records a Medinan opinion (قتادة و الضحاك) — documented in-print,
api.quran.com Meccan; scope-bounded span (608,700): p.700 carries the
7:100-101 group discussion), Qummi 94/100 (55 anchored + 39 cat2 merged
recoveries; honest gaps [12,13,14,15,16,25] deepEqual — NO TOC pericope in
the edition's own map, never guessed; HEAD-ONLY override — BARE-marker'D
A'raf head MID-vol1-p.222 char 1847, print count 206 = Tanzil), Mizan 98/100
(94 anchored + 4 merged; honest gaps [6,39] deepEqual — 7:6 / 7:39 print
apparatus splits, never guessed; scope span (8, 5, 204); HEAD_CUT[7] = the
ARABIC-INDIC numeral head '(٧) …' — a NEW head-form class; NO END_CUT / NO
NEXT_OPENER / NO AYAH_COUNTS[7]; TARGETED DRIVER, 200 span pages pre-cached,
zero drift); Ayyashi/Kenz 0 = honest work-scope. SESSION-58 MACHINERY FIX:
the Majma segment_surah gained the inversion guard (the s1 Qummi hardening
class) — the head-page apparatus refs {29,137} inverted nine merged windows
to 0 chars; the guard opens at the nearest preceding anchor IN BLOB ORDER.
Ayah count 206 (substrate FIRST; all three print heads agree — Qummi BARE,
Majma paren-western, Mizan ARABIC-INDIC '(٢٠٦)'). Metadata Al-A'raf/الأعراف
Meccan. Plugin tests 9/9.

## v0.45.0 — Al-Ma'idah (5) joins the KB: 54 surahs / 1,580 verses / KB 9,047 (session 57 — the post-tail gap-fill phase begins)

s5 asserts cover all works: 120 verses, 717 units — the largest single
onboarding to date. Tabari 120/120, Qurtubi 120/120, Ibn Kathir 119/120
(ONE NEW upstream 404: 5:97 — a NEW documented honest gap, never guessed),
Qummi 118/120 (93 anchored + 25 cat2 merged recoveries — ALL windows
bounded by anchored-ayah boundaries inside the pp.160-193 pericopes,
page-fallback variant NOT needed; 5:10/5:50 honest gaps — NOT in any
cached pericope, never guessed; the COMPOSITE head+hi+cut override: the
BARE-marker'D Ma'idah head '5 سورة المائدة مدنية و هي مائة و عشرون آية
120' (print count 120 = Tanzil, agrees; NO tashkeel in this early-print
region) MID-vol1-p.160 char 276 — the FIRST vol-1 entry in the OVERRIDES
dict — plus the An'am head MID-p.193 char 1707 -> hi=193 + cut — the s91
spill class), Majma 120/120 (114 anchored + 6 merged; vol 3 pp.231-418,
head opens p.231 TOP char 6 print count 120 AGREES, refs surfaced up to
119, BACK-MATTER p.419 -> span exclusive NO cut — the surah-114
structural-boundary class, surah-6 head cross-volume vol 4), Al-Mizan
120/120 ALL anchored (the FIRST TWO-TUPLE span: vol 5 pp.156-401 + vol 6
pp.1-377 — the interleaved Mizan essay structure; HEAD_CUT[5] = the QUOTED
apparatus head '« سورة المائدة مدنية وهي مائة وعشرون آية »' — a NEW
head-form class, « » not parens; count 120 AGREES; مدنية = api.quran.com —
MID-vol5-p.156 char 508 + NO END_CUT: the vol-tail completion note '(تم
والحمد لله)' p.377 replaces the next-head bound, surah 6 = Mizan vol 7
cross-volume; NEXT_OPENER (6,1), AYAH_COUNTS[5] = 120). Ayah count 120
(substrate-derived FIRST, all three print heads agree). NEW LOCATION WORK:
Qummi vol 1 (TOC pericope map direct), Majma vol 3 (stride-scan + bisect),
Mizan vol 5+6 (the built-in locate's vol-4 return was a FALSE POSITIVE —
found by stride scan); Mizan page prefetch 620 pages (resumable foreground
chunks — the sandbox reaps background processes). Consolidated pre-fetch
gate ALL PASS (32 checks) before any fetch; print counts agree everywhere
— NO quirk gate. The documented fetch-re-segmentation GOTCHA handled
(drift reverted, only the surah-5 report/plan entries re-merged via
recover_s5_eshia.py — the template's uncovered-key bug FIXED preemptively
this session; expected 8-file modified set matched exactly); the Mizan
surah-5 report entry produced by the targeted driver
fetch_mizan_s5_targeted.py (substrate 1,173,822 chars — the largest to
date, zero Mizan page drift); ingest chain (Qummi 1,341 -> 1,459, Majma
1,084 -> 1,204, Mizan 1,054 -> 1,174, Ayyashi 46, Kenz 438 -> Imami 4,321)
-> morphology 1,580 -> coverage 1,580/54 -> verify.py G1-G6 PASS -> SFT
1,428 -> 1,548 (TRAIN_SURAHS +5 registered), flats 1,548/32/364/32 -> QA
battery re-baselined (1,580/1,548/54) ALL PASS + new surah-5 integrity
block. DPO/probe deliberately untouched (documented policy).

## v0.44.0 — An-Nas (114) joins the KB: THE COMPLETE QURAN — 53 surahs / 1,460 verses / KB 8,346 (session 56)

s114 asserts cover all works: 6 verses, 34 units. Tabari/Ibn Kathir/Qurtubi
6/6 each (18 fetches, ZERO new upstream 404s), Qummi 6/6 ZERO honest gaps
(4 anchored [114:1/114:4/114:5/114:6 'ns'] + TWO cat2 merged recoveries of
114:2/114:3 — the TWENTY-SECOND full-Qummi surah; the LAST-SURAH
natural-start class: the PAREN-MARKER'D Nas head '(114) سُورَةُ النَّاسِ
مَكِّيَّةٌ' with the BRACKETED '[مَدَنِيَّةٌ]' apparatus (the
revelation-place dispute documented IN THE PRINT) at CHAR 0 of p.450
PAGE-TOP — head key belt-and-suspenders — and the CODA-BOUNDARY cut
(extracted chain opening of p.451) trims the print's closing coda (the
Quran-compilation hadith) and the colophon p.452), Majma 6/6 (5 anchored +
1 merged 114:6, vol 10 pp.867-870, refs pp.868-869 max surfaced 5 = FULL
count, الناس head opens p.867 print count 6 AGREES; the توضيح says مدنية
— the dispute documented IN THE PRINT; the print's BACK-MATTER (duplicated
TOC) starts p.871 -> span exclusive of it, NO cut — the structural
back-matter boundary replaces the next-head bound), Al-Mizan 4/6 (4
anchored + 2 honest gaps 114:2/114:3 'no >=2-word run of the ayah printable
in-span' — the ayat are too short for the contiguous-anchor requirement in
the served print, never guessed; HEAD_CUT[114] = '( سورة الناس' — one line
two roles with END_CUT[113] — and END_CUT[114] = the COLOPHON formula 'تم
الكتاب والحمد لله واتفق الفراغ من تأليفه في ليلة القدر المباركة الثالثة
والعشرين من ليالي شهر رمضان من شهور سنة اثنتين وتسعين وثلاثمائة بعد الألف
من الهجرة' MID-p.398 @663 — the author's completion note, 23 Ramadan 392
AH; the closing waswas-hadith before it IS part of the pericope (the
114:4 theme); NO NEXT_OPENER[114] — no surah 115, the documented NO-19
precedent). The Mizan print line extracted verbatim reads '( سورة الناس
مدنية وهي ست آيات )' — the توضيح-form print titles Nas مدنية (the dispute
documented IN THE PRINT matching Majma's توضيح; api.quran.com metadata
Meccan agreeing with the head-line مكية forms of BOTH prints — all
extracted byte-exactly). Ayah count 6 (substrate-derived FIRST, all three
print heads agree). LAST-SURAH class: no next-surah bound exists — the
GENERIC probes (which require an N) were replaced by a CONTENT-GROUNDED
last-surah walk (probe_s114_last_surah.py) deriving the end bounds from
structural back-matter boundaries, all needles EXTRACTED never typed.
Consolidated pre-fetch gate ALL PASS (32 checks) before any fetch; print
counts agree everywhere — NO quirk gate. The documented
fetch-re-segmentation GOTCHA handled (drift reverted, only the surah-114
report/plan entries re-merged via recover_s114_eshia.py + idempotent merge
finish, expected 8-file modified set matched exactly); the Mizan surah-114
report entry produced by the targeted driver fetch_mizan_s114_targeted.py
(all four span pages cached, zero Mizan page drift); ingest chain (Qummi
1,335 -> 1,341, Majma 1,078 -> 1,084, Mizan 1,050 -> 1,054, Ayyashi 46,
Kenz 438 -> Imami 3,979) -> morphology 1,460 -> coverage 1,460/53 ->
verify.py G1-G6 PASS -> SFT 1,422 -> 1,428 (TRAIN_SURAHS +114 registered),
flats 1,428/32/364/32 -> QA battery re-baselined (1,460/1,428/53) ALL PASS
+ new surah-114 integrity block. ALL 114 SURAH HEADS NOW PINNED ACROSS THE
THREE PRINTS. DPO/probe deliberately untouched (documented policy).

## v0.43.0 — Al-Falaq (113) joins the KB: 52 surahs / 1,454 verses / KB 8,296 (session 55)

s113 asserts cover all works: 5 verses, 28 units. Tabari/Ibn Kathir/Qurtubi
5/5 each (15 fetches, ZERO new upstream 404s), Qummi 3/5 (2 anchored
[113:1/113:3 'ns'] + ONE cat2 merged recovery of 113:2; 113:4/113:5 NOT in
any cached pericope — the edition's own TOC pericope map has no cached
entry for them, left honestly uncovered, never guessed; the head-only
keep-FROM mid-page override class (the session-32 surah-90/110 form, NO
hi, NO cut): the BARE-marker'D Falaq head '113 سُورَةُ الْفَلَقِ
مَكِّيَّةٌ' print count 5 AGREES MID-p.449 char 1107 — the needle
BYTE-IDENTICAL to OVERRIDES[112].cut one line two roles — and the Nas
head PAREN-MARKER'D with the BRACKETED '[مَدَنِيَّةٌ]' apparatus (the
surah-110 Nasr head sibling class, print count 6 = Tanzil surah-114
agrees) at CHAR 0 of p.450 PAGE-TOP -> hi=449 NO cut, TOC plan end 449
AGREES exactly), Majma 5/5 (2 anchored + 3 merged 113:3/113:4/113:5, vol
10 pp.864-866, refs surfaced 1/2, الفلق head opens p.864 print count 5
AGREES — no cut), Al-Mizan 5/5 ALL anchored (vol 20 pp.392-395,
HEAD_CUT[113] = '( سورة الفلق' — one line two roles with END_CUT[112] —
and END_CUT[113] '( سورة الناس' p.395 char 712 MID-PAGE, NEXT_OPENER
(114,1), AYAH_COUNTS[113] = 5). Print counts agree everywhere this
session — NO quirk gate needed. Ayah count 5 (substrate-derived FIRST,
all three print heads agree). Consolidated pre-fetch gate ALL PASS (34
checks; two gate checks initially used TYPED Arabic for the Nas head
apparatus and were re-grounded to the EXTRACTED needle + structural ASCII
checks — the extract-never-type discipline applies to the gates too);
the documented fetch-re-segmentation GOTCHA handled (drift reverted, only
the surah-113 report/plan entries re-merged via recover_s113_eshia.py +
idempotent merge finish, expected 8-file modified set matched exactly);
the Mizan surah-113 report entry produced by the targeted driver
fetch_mizan_s113_targeted.py (all four span pages cached, zero Mizan page
drift); ingest chain (Qummi 1,332 -> 1,335, Majma 1,073 -> 1,078, Mizan
1,045 -> 1,050, Ayyashi 46, Kenz 438 -> Imami 3,947) -> morphology 1,454
-> coverage 1,454/52 -> verify.py G1-G6 PASS -> SFT 1,417 -> 1,422
(TRAIN_SURAHS +113 registered), flats 1,422/32/364/32 -> QA battery
re-baselined (1,454/1,422/52) ALL PASS + new surah-113 integrity block.
DPO/probe deliberately untouched (documented policy).

## v0.42.0 — Al-Ikhlas (112) joins the KB: 51 surahs / 1,449 verses / KB 8,268 (session 54)

s112 asserts cover all works: 4 verses, 24 units. Tabari/Ibn Kathir/Qurtubi
4/4 each (12 fetches, ZERO new upstream 404s), Qummi 4/4 ZERO honest gaps
(2 anchored [112:3/112:4 'ns'] + TWO cat2 merged recoveries of 112:1/112:2
— the TWENTY-FIRST full-Qummi surah; the head keep-FROM mid-page override
class (the session-32 surah-90 form): the PAREN-MARKER'D Ikhlas head
'(112) سُورَةُ الْإِخْلَاصِ مَكِّيَّةُ' MID-p.448 char 777 — the needle
BYTE-IDENTICAL to OVERRIDES[111].cut one line two roles — plus the
BARE-marker'd Falaq head '113 سُورَةُ الْفَلَقِ مَكِّيَّةٌ' MID-p.449 char
1107 -> hi=449 + cut keep-TO, TOC plan end 448 under-counts — the s91
spill class, documented), Majma 4/4 (3 anchored + 1 merged 112:3, vol 10
pp.854-863, refs surfaced 1/2/4, الإخلاص head opens p.854 print count 4
AGREES — no cut), Al-Mizan 4/4 (3 anchored + 1 merged 112:4, vol 20
pp.387-392, HEAD_CUT[112] = '( سورة الإخلاص' — one line two roles with
END_CUT[111] — and END_CUT[112] '( سورة الفلق' p.392 char 109 MID-PAGE,
NEXT_OPENER (113,1), AYAH_COUNTS[112] = 4). DOCUMENTED PRINT-COUNT QUIRK
now on S ITSELF: the Qummi print apparatus counts Al-Ikhlas ITSELF as
'آيَاتُهَا خَمْسٌ 5' (5 ayat) vs the Tanzil substrate 4 — the classic
basmala-counted Ikhlas apparatus (session-53 carried the SAME quirk from
the N side), recorded via the EXTENDED ALLOW_PRINT_COUNT_QUIRK_S gate
(probe_qummi_generic.py gained the S-side quirk escape);
print_count_quirk_S in the needle JSON; the ayah count still derives from
Tanzil FIRST (never the print); Majma and Mizan both count Ikhlas 4 —
agreeing with the substrate. Ayah count 4 (substrate-derived FIRST, all
three print heads agree). Consolidated pre-fetch gate ALL PASS (37
checks) before any fetch; the documented fetch-re-segmentation GOTCHA
handled (drift reverted, only the surah-112 report/plan entries re-merged
via recover_s112_eshia.py; the Mizan surah-112 report entry produced by
the targeted driver fetch_mizan_s112_targeted.py — all six span pages
already cached from session-53, zero page drift on Mizan; expected 8-file
modified set matched exactly); ingest chain (Qummi 1,328 -> 1,332, Majma
1,069 -> 1,073, Mizan 1,041 -> 1,045, Ayyashi 46, Kenz 438 -> Imami 3,934)
-> morphology 1,449 -> coverage 1,449/51 -> verify.py G1-G6 PASS -> SFT
1,413 -> 1,417 (TRAIN_SURAHS +112 registered), flats 1,417/32/364/32 ->
QA battery re-baselined (1,449/1,417/51) ALL PASS + new surah-112
integrity block. DPO/probe deliberately untouched (documented policy).

## v0.41.0 — Al-Masad (111) joins the KB: 50 surahs / 1,445 verses / KB 8,244 (session 53)

s111 asserts cover all works: 5 verses, 30 units — the FOURTH consecutive
fully-gapless surah. Tabari/Ibn Kathir/Qurtubi 5/5 each (15 fetches, ZERO
new upstream 404s), Qummi 5/5 ZERO honest gaps (4 anchored [111:1-111:4
'ns'] + ONE cat2 merged recovery of 111:5 — the TWENTIETH full-Qummi
surah; the COMPOSITE head+hi+cut override class: the PAREN-MARKER'D Lahab
head '(111) سُورَةُ اللَّهَبِ مَكِّيَّةٌ' at CHAR 0 of p.448 PAGE-TOP
natural start with the head key wired belt-and-suspenders + the Ikhlas
head '(112)' MID-p.448 char 777 -> hi=448 + cut keep-TO, TOC plan end 447
under-counts — the s91 spill class, documented), Majma 5/5 (3 anchored +
2 merged 111:4/111:5, vol 10 pp.850-853, refs surfaced 3/4/5, المسد head
opens p.850 — no cut), Al-Mizan 5/5 ALL anchored (vol 20 pp.383-387,
HEAD_CUT '( سورة تبت' — one line two roles with END_CUT[110] — and
END_CUT '( سورة الإخلاص' p.387 char 172 MID-PAGE, NEXT_OPENER (112,1)).
UPSTREAM NAMING QUIRK documented: surah-111 carries THREE different print
titles across the sources (Qummi اللَّهَب / Majma المسد / Mizan تبت) —
all extracted byte-exactly. NEW PRINT-COUNT QUIRK documented: the Qummi
print apparatus counts surah-112 Al-Ikhlas as 'آيَاتُهَا خَمْسٌ 5' (5
ayat) vs the Tanzil substrate 4 — the classic basmala-counted Ikhlas
apparatus, recorded via the ALLOW_PRINT_COUNT_QUIRK_N=112:5 probe gate
(print_count_quirk_N in the needle JSON); the ayah count still derives
from Tanzil FIRST (never the print); Majma and Mizan both count Ikhlas 4
— agreeing with the substrate. Ayah count 5 (substrate-derived FIRST, all
three print heads agree). Consolidated pre-fetch gate ALL PASS (34
checks) before any fetch; the documented fetch-re-segmentation GOTCHA
handled (drift reverted, only the surah-111 report/plan entries re-merged
via recover_s111_eshia.py, expected 8-file modified set matched exactly);
dataset verify.py G1–G6 PASS (1,445 raw files); QA battery re-baselined
(1,445/1,413/50) ALL PASS with a new surah-111 integrity block.

## v0.40.0 — An-Nasr (110) joins the KB: 49 surahs / 1,440 verses / KB 8,214 (session 52)

s110 asserts cover all works: 3 verses, 17 units. Tabari/Ibn Kathir/
Qurtubi 3/3 each (9 fetches, ZERO new upstream 404s), Qummi 2/3 + 1
honest gap 110:3 (2 anchored [110:1/110:2 'ns']; the cat2 merged recovery
ran with an EMPTY window — recovered 0, documented, never guessed; the
head-only override class: PAREN-MARKER'D Nasr head '(110) سُورَةُ النَّصْرِ
مَكِّيَّةٌ' MID-p.446 char 328 — the print apparatus carries a BRACKETED
'[مَدَنِيَّةٌ]', revelation-place dispute documented IN THE PRINT —
(byte-identical to OVERRIDES[109].cut one line two roles) + the
ALSO-paren'd Lahab head '(111)' PAGE-TOP p.448 char 0 -> hi=447 NO cut,
TOC plan end 447 agrees exactly), Majma 3/3 (1 anchored + 2 merged
110:1/110:2, vol 10 pp.843-849, refs surfaced 3, المسد head opens
p.850 — no cut), Al-Mizan 3/3 ALL anchored (vol 20 pp.376-383, HEAD_CUT
'( سورة النصر' — one line two roles with END_CUT[109], the span STARTS
at the page top — and END_CUT '( سورة تبت' p.383 char 1283 MID-PAGE,
NEXT_OPENER (111,1); the Mizan print titles surah-111 تبت — the THIRD
print title variant after Qummi's اللَّهَب and Majma's المسد, all
extracted byte-exactly). Ayah count 3 (substrate-derived FIRST, all
three print heads agree; api.quran.com metadata Medinan agrees with
Majma/Mizan while Qummi's apparatus brackets the dispute). Consolidated
pre-fetch gate ALL PASS before any fetch; the documented
fetch-re-segmentation GOTCHA handled (drift reverted, only the surah-110
report/plan entries re-merged via recover_s110_eshia.py, expected 8-file
modified set matched exactly); dataset verify.py G1–G6 PASS (1,440 raw
files); QA battery re-baselined (1,440/1,408/49) ALL PASS with a new
surah-110 integrity block.

## v0.39.0 — Al-Kafirun (109) joins the KB: 48 surahs / 1,437 verses / KB 8,197 (session 51)

s109 asserts cover all works: 6 verses, 36 units. Tabari/Ibn Kathir/
Qurtubi 6/6 each (18 fetches, ZERO new upstream 404s), Qummi 6/6 ALL
anchored on FIRST fetch (109:1-109:6 'ns' fold-tolerant — the NINETEENTH
full-Qummi surah, ZERO recoveries needed; the COMPOSITE head+hi+cut
override class: PAREN-MARKER'D Kafirun head '(109) سُورَةُ الْكَافِرُونَ
مَكِّيَّةٌ' MID-p.445 char 752 (byte-identical to OVERRIDES[108].cut one
line two roles) + the ALSO-paren'd Nasr head '(110)' MID-p.446 char 328 —
the print apparatus carries a BRACKETED '[مَدَنِيَّةٌ]' after
مَكِّيَّةٌ, revelation-place dispute documented IN THE PRINT — -> hi=446
+ cut keep-TO, TOC plan end 445 under-counts — the s91 spill class),
Majma 6/6 (2 anchored + 4 merged 109:3/109:4/109:5/109:6, vol 10
pp.839-842, refs surfaced 1/2, Nasr head opens p.843 — no cut), Al-Mizan
6/6 ALL anchored (vol 20 pp.373-376, HEAD_CUT '( سورة الكافرون' — one
line two roles with END_CUT[108] — and END_CUT '( سورة النصر' at CHAR 0
of p.376 PAGE-TOP, NEXT_OPENER (110,1); the print titles Nasr مدنية,
per-print apparatus difference documented). The THIRD consecutive
fully-gapless surah on every fetched eshia work. Ayah count 6
(substrate-derived FIRST, all three print heads agree). Consolidated
pre-fetch gate ALL PASS before any fetch; the documented
fetch-re-segmentation GOTCHA handled (drift reverted, only the surah-109
report/plan entries re-merged via recover_s109_eshia.py, expected 8-file
modified set matched exactly); dataset verify.py G1–G6 PASS (1,437 raw
files); QA battery re-baselined (1,437/1,405/48) ALL PASS with a new
surah-109 integrity block.

## v0.38.0 — Al-Kawthar (108) joins the KB: 47 surahs / 1,431 verses / KB 8,161 (session 50)

s108 asserts cover all works: 3 verses, 18 units. Tabari/Ibn Kathir/
Qurtubi 3/3 each (9 fetches, ZERO new upstream 404s), Qummi 3/3 (2
anchored [108:1/108:2 'ns'] + 1 cat2 merged recovery 108:3 — window
bounded by anchored-ayah boundaries inside the single-page pericope,
page-fallback variant NOT needed — the EIGHTEENTH full-Qummi surah; the
hi+cut override class (the session-44 surah-103 char-0-head class):
PAREN-MARKER'D Kawthar head '(108) سُورَةُ الْكَوْثَرِ مَكِّيَّةٌ'
at CHAR 0 of p.445 PAGE-TOP — a NATURAL start, NO head key + the
ALSO-paren'd Kafirun head '(109)' MID-p.445 char 752 -> hi=445 + cut
keep-TO, TOC plan end 444 under-counts — the s91 spill class), Majma 3/3
(2 anchored + 1 merged 108:2, vol 10 pp.835-838, refs surfaced 1/3,
Kafirun head opens p.839 — no cut), Al-Mizan 3/3 ALL anchored (vol 20
pp.369-373, HEAD_CUT '( سورة الكوثر' — one line two roles with
END_CUT[107] — and END_CUT '( سورة الكافرون' p.373 char 648 MID-PAGE,
NEXT_OPENER (109,1)). The SECOND consecutive fully-gapless surah on
every fetched eshia work. Ayah count 3 (substrate-derived FIRST, all
three print heads agree). Consolidated pre-fetch gate ALL PASS before
any fetch; the documented fetch-re-segmentation GOTCHA handled (drift
reverted, only the surah-108 report/plan entries re-merged via
recover_s108_eshia.py, expected 8-file modified set matched exactly);
dataset verify.py G1–G6 PASS (1,431 raw files); QA battery re-baselined
(1,431/1,399/47) ALL PASS with a new surah-108 integrity block.

## v0.37.0 — Al-Ma'un (107) joins the KB: 46 surahs / 1,428 verses / KB 8,143 (session 49)

s107 asserts cover all works: 7 verses, 41 units. Tabari/Ibn Kathir/
Qurtubi 7/7 each (21 fetches, ZERO new upstream 404s), Qummi 7/7 (5
anchored [107:1/107:2/107:3/107:5/107:7 'ns'] + 2 cat2 merged recoveries
107:4/107:6 — windows bounded by anchored-ayah boundaries inside the
single-page pericope, page-fallback variant NOT needed — the SEVENTEENTH
full-Qummi surah; the head-only override class: PAREN-MARKER'D Ma'un head
'(107) سُورَةُ الْمَاعُونِ مَكِّيَّةٌ' MID-p.444 char 1095
(byte-identical to OVERRIDES[106].cut one line two roles) + the
ALSO-paren'd Kawthar head '(108)' PAGE-TOP p.445 char 0 -> hi=444, NO
cut, TOC plan (444,444) agrees exactly), Majma 7/7 (4 anchored + 3 merged
107:3/107:6/107:7, vol 10 pp.832-834, refs surfaced 1/2/4/5, Kawthar head
opens p.835 — no cut), Al-Mizan 6/7 (5 anchored + 1 merged 107:4 + 1
honest gap 107:6 'no >=2-word printable run in-span', vol 20 pp.367-369,
HEAD_CUT '( سورة الماعون' — one line two roles with END_CUT[106] — and
END_CUT '( سورة الكوثر' p.369 char 1457 MID-PAGE, NEXT_OPENER (108,1);
the print's 'مدنية أو مكية' revelation-place dispute documented, ayah
count agrees). Ayah count 7 (substrate-derived FIRST, all three print
heads agree). Consolidated pre-fetch gate 37/37 PASS before any fetch (rewritten fresh this session, every needle re-derived from the served pages);
the documented fetch-re-segmentation GOTCHA handled (drift reverted, only
the surah-107 report/plan entries re-merged via recover_s107_eshia.py,
expected 8-file modified set matched exactly); dataset verify.py G1–G6
PASS (1,428 raw files); QA battery re-baselined (1,428/1,396/46) ALL PASS
with a new surah-107 integrity block.

## v0.36.0 — Quraysh (106) joins the KB: 45 surahs / 1,421 verses / KB 8,102 (session 48)

s106 asserts cover all works: 4 verses, 24 units. Tabari/Ibn Kathir/
Qurtubi 4/4 each (12 fetches, ZERO new upstream 404s), Qummi 4/4 (2
anchored [106:3/106:4 'ns'] + 2 cat2 merged recoveries 106:1/106:2 —
windows bounded by anchored-ayah boundaries inside the single-page
pericope, page-fallback variant NOT needed — the SIXTEENTH full-Qummi
surah; the COMPOSITE head+hi+cut override class: PAREN-MARKER'D Quraysh
head '(106) سُورَةُ قُرَيْشٍ مَكِّيَّةٌ' MID-p.444 char 129
(byte-identical to OVERRIDES[105].cut one line two roles) + the
ALSO-paren'd Ma'un head '(107)' MID-p.444 char 1095 -> hi=444 + cut
keep-TO, the s91 spill class), Majma 4/4 (3 anchored + 1 merged 106:2,
vol 10 pp.827-831, refs max surfaced 4, Ma'un head opens p.832 — no cut;
the p.828 105:5 xref INSIDE the span — faithfully part of the 106
commentary), Al-Mizan 4/4 ALL anchored (vol 20 pp.364-367, HEAD_CUT '(
سورة قريش' — one line two roles with END_CUT[105] — and END_CUT '(
سورة الماعون' p.367 char 785 MID-PAGE, NEXT_OPENER (107,1)). Ayah count 4
(substrate-derived FIRST, all three print heads agree). Consolidated
pre-fetch gate ALL PASS before any fetch; the documented
fetch-re-segmentation GOTCHA handled (drift reverted, only the surah-106
report/plan entries re-merged via recover_s106_eshia.py, expected 8-file
modified set matched exactly); dataset verify.py G1–G6 PASS (1,421 raw
files); QA battery re-baselined (1,421/1,389/45) ALL PASS with a new
surah-106 integrity block.

## v0.35.0 — Al-Fil (105) joins the KB: 44 surahs / 1,417 verses / KB 8,078 (session 47)

s105 asserts cover all works: the Elephant — 5 verses, 30 units.
Tabari/Ibn Kathir/Qurtubi 5/5 each (15 fetches, ZERO new upstream 404s),
Qummi 5/5 (4 anchored [105:1/105:3/105:4/105:5 'ns'] + 1 cat2 merged
recovery 105:2 — window bounded by anchored-ayah boundaries inside the
single-page pericope, page-fallback variant NOT needed — the FIFTEENTH
full-Qummi surah; the COMPOSITE head+hi+cut override class: PAREN-MARKER'D
Fil head '(105) سُورَةُ الْفِيلِ مَكِّيَّةٌ' MID-p.442 char 208
(byte-identical to OVERRIDES[104].cut one line two roles) + the
ALSO-paren'd Quraysh head '(106)' MID-p.444 char 129 -> hi=444 + cut
keep-TO, the s91 spill class), Majma 5/5 (3 anchored + 2 merged
105:2/105:3, vol 10 pp.820-826, refs max surfaced 5, Quraysh head opens
p.827 — no cut; the p.828 105:5 ref = xref inside Quraysh's own pericope,
documented NOT a leak — the FIRST xref-classified leak-check), Al-Mizan
5/5 ALL anchored (vol 20 pp.361-364, HEAD_CUT '( سورة الفيل' — one line
two roles with END_CUT[104] — and END_CUT '( سورة قريش' MID-PAGE p.364,
NEXT_OPENER (106,1)). Ayah count 5 (substrate-derived FIRST, all three
print heads agree). Probed via the NEW GENERIC probe scripts
(probe_qummi_generic.py / probe_majma_generic.py / probe_mizan_generic.py
— parameterized walkers, generic keys). Consolidated pre-fetch gate
27/27 PASS before any fetch; the documented fetch-re-segmentation GOTCHA
handled (drift reverted, only the surah-105 report/plan entries re-merged
via recover_s105_eshia.py, expected 8-file modified set matched exactly);
dataset verify.py G1–G6 PASS (1,417 raw files); QA battery re-baselined
(1,417/1,385/44) ALL PASS with a new surah-105 integrity block.

## v0.34.0 — Al-Humazah (104) joins the KB: 43 surahs / 1,412 verses / KB 8,048 (session 46)

s104 asserts cover all works: the Slanderer — 9 verses, 54 units.
Tabari/Ibn Kathir/Qurtubi 9/9 each (27 fetches, ZERO new upstream 404s),
Qummi 9/9 (6 anchored [104:2/104:3/104:4/104:6/104:7/104:8 'ns'] + 3 cat2
merged recoveries 104:1/104:5/104:9 — windows bounded by anchored-ayah
boundaries inside the single-page pericope, page-fallback variant NOT
needed — the FOURTEENTH full-Qummi surah; the COMPOSITE head+hi+cut
override class: PAREN-MARKER'D Humazah head
'(104) سُورَةُ الْهُمَزَةِ مَكِّيَّةٌ' MID-p.441 char 982 (byte-identical
to OVERRIDES[103].cut one line two roles) + the ALSO-paren'd Fil head
'(105)' MID-p.442 char 208 -> hi=442 + cut keep-TO, the s91 spill class),
Majma 9/9 (7 anchored + 2 merged 104:2/104:5, vol 10 pp.816-819, refs max
surfaced 9, Fil head opens p.820 — no cut), Al-Mizan 9/9 ALL anchored
(vol 20 pp.358-361, HEAD_CUT '( سورة الهمزة' — one line two roles with
END_CUT[103] — and END_CUT '( سورة الفيل' p.361 char 386 MID-PAGE,
NEXT_OPENER (105,1)). Ayah count 9 (substrate-derived FIRST, all three
print heads agree). Consolidated pre-fetch gate 31/31 PASS before any
fetch; the documented fetch-re-segmentation GOTCHA handled (drift
reverted, only the surah-104 report/plan entries re-merged via
recover_s104_eshia.py, expected 8-file modified set matched exactly);
dataset verify.py G1–G6 PASS (1,412 raw files); QA battery re-baselined
(1,412/1,380/43) ALL PASS with a new surah-104 integrity block.

## v0.33.0 — Al-'Asr (103) joins the KB: 42 surahs / 1,403 verses / KB 7,994 (session 45)

s103 asserts cover all works: the Declining Day — 3 verses, 18 units.
Tabari/Ibn Kathir/Qurtubi 3/3 each (9 fetches, ZERO new upstream 404s),
Qummi 3/3 (2 anchored [103:2/103:3 'ns'] + 1 cat2 merged recovery 103:1 —
window bounded by anchored-ayah boundaries inside the single-page
pericope, page-fallback variant NOT needed; the hi+cut override class
(NO head key): PAREN-MARKER'D '(103)' 'Asr head at CHAR 0 of p.441
PAGE-TOP natural start + the ALSO-paren'd Humazah head '(104)' MID-p.441
char 982 -> hi=441 + cut keep-TO, the s91 spill class), Majma 3/3 (1
anchored + 2 merged 103:1/103:3, vol 10 pp.814-815, refs max surfaced 2,
Humazah head opens p.816 — no cut), Al-Mizan 3/3 ALL anchored (vol 20
pp.355-358, HEAD_CUT '( سورة العصر' — one line two roles with END_CUT[102]
— and END_CUT '( سورة الهمزة' MID-PAGE p.358, NEXT_OPENER (104,1)).
Ayah count 3 (substrate-derived FIRST, all three print heads agree).
Consolidated pre-fetch gate 27/27 PASS before any fetch; the documented
fetch-re-segmentation GOTCHA handled (drift reverted, only the surah-103
report/plan entries re-merged via recover_s103_eshia.py, expected 8-file
modified set matched exactly); dataset verify.py G1–G6 PASS (1,403 raw
files); QA battery re-baselined (1,403/1,371/42) ALL PASS with a new
surah-103 integrity block.

## v0.32.0 — At-Takathur (102) joins the KB: 41 surahs / 1,400 verses / KB 7,976 (session 44)

s102 asserts cover all works: the Rivalry in World Increase — 8 verses, 47
units. Tabari/Ibn Kathir/Qurtubi 8/8 each (24 fetches, ZERO new upstream
404s), Qummi 8/8 (3 anchored [102:1/102:2/102:8 'ns'] + 5 cat2 merged
recoveries 102:3/102:4/102:5/102:6/102:7 — windows bounded by
anchored-ayah boundaries inside the single-page pericope, page-fallback
variant NOT needed — the THIRTEENTH full-Qummi surah; the head+hi
override class (NO cut): MARKER'D Takathur head
'102 سُورَةُ التَّكَاثُرِ مَكِّيَّةٌ' MID-p.440 char 657 (byte-identical
to OVERRIDES[101].cut one line two roles) + the PAREN-MARKER '(103)'
'Asr head at CHAR 0 of p.441 PAGE-TOP — a NEW apparatus-form discovery:
the print mixes bare-digit and paren markers — hi=440, TOC plan agrees),
Majma 8/8 (7 anchored + 1 merged 102:8, vol 10 pp.810-813, refs max
surfaced 7, 'Asr head opens p.814 — no cut), Al-Mizan 7/8 (7 anchored,
vol 20 pp.350-355, HEAD_CUT '( سورة التكاثر' — one line two roles with
END_CUT[101] — and END_CUT '( سورة العصر' p.355 char 789 MID-PAGE,
NEXT_OPENER (103,1); ONE honest gap 102:8 'skip ayah split by apparatus
in-span' — a NEW note class, never guessed). Ayah count 8
(substrate-derived FIRST, all three print heads agree). Consolidated
pre-fetch gate 29/29 PASS before any fetch; the documented
fetch-re-segmentation GOTCHA handled (drift reverted, only the surah-102
report/plan entries re-merged via recover_s102_eshia.py, expected 8-file
modified set matched exactly); dataset verify.py G1–G6 PASS (1,400 raw
files); QA battery re-baselined (1,400/1,368/41) ALL PASS with a new
surah-102 integrity block.

## v0.31.0 — Al-Qari'ah (101) joins the KB: 40 surahs / 1,392 verses / KB 7,929 (session 43)

s101 asserts cover all works: the Striking Calamity — 11 verses, 65 units.
Tabari/Ibn Kathir/Qurtubi 11/11 each (33 fetches, ZERO new upstream 404s),
Qummi 10/11 (7 anchored [101:1 'short' whole-word opener + 101:3-8 'ns'] +
3 cat2 merged recoveries 101:2/101:9/101:10 — windows bounded by
anchored-ayah boundaries inside the single-page pericope, page-fallback
variant NOT needed; ONE honest gap 101:11 — the print's TOC pericope
covers ayahs 1-10 only, the session-37/95/100 quirk class, missing=[11]
faithfully recorded; the hi+cut override class (NO head key): UNNUMBERED
Qari'ah head at CHAR 0 of p.440 PAGE-TOP + MARKER'D Takathur head
'102 سُورَةُ التَّكَاثُرِ مَكِّيَّةٌ' MID-p.440 char 657 -> hi=440 + cut
keep-TO), Majma 11/11 (7 anchored + 4 merged 101:3/101:5/101:8/101:10,
vol 10 pp.806-809, refs max surfaced 11, Takathur head opens p.810 — no
cut), Al-Mizan 11/11 (10 anchored + 1 merged 101:6, vol 20 pp.348-350,
HEAD_CUT '( سورة القارعة' — one line two roles with END_CUT[100] — and
END_CUT '( سورة التكاثر' p.350 char 761 MID-PAGE, NEXT_OPENER (102,1)).
Ayah count 11 (substrate-derived FIRST, all three print heads agree).
Consolidated pre-fetch gate 28/28 PASS before any fetch; the documented
fetch-re-segmentation GOTCHA handled (drift reverted, only the surah-101
report/plan entries re-merged via recover_s101_eshia.py, expected 8-file
modified set matched exactly); dataset verify.py G1–G6 PASS (1,392 raw
files); QA battery re-baselined (1,392/1,360/40) ALL PASS with a new
surah-101 integrity block.

## v0.30.0 — Al-'Adiyat (100) joins the KB: 39 surahs / 1,381 verses / KB 7,864 (session 42)

s100 asserts cover all works: the Chargers — 11 verses, 33 units, ALL SIX
fetched works gapless (the THIRD consecutive gapless surah). Tabari/Ibn
Kathir/Qurtubi 11/11 each (33 fetches, ZERO new upstream 404s), Qummi 11/11
ALL anchored on FIRST fetch (zero honest gaps, ZERO merged recoveries
needed — the TWELFTH full-Qummi surah after
83/84/86/90/93/94/95/96/97/98/99 — the head+hi override class (NO cut):
MARKER'D Adiyat head '100 سُورَةُ الْعَادِيَاتِ مَكِّيَّةٌ' (print count
11 = Tanzil surah-100, the [1]-digit apparatus form) MID-p.434 char 255,
the needle BYTE-IDENTICAL to OVERRIDES[99].cut one line two roles +
UNNUMBERED Qari'ah head 'سُورَةُ الْقَارِعَةِ مَكِّيَّةٌ' (print count 11
= Tanzil surah-101; no '101' marker digits, the SECOND unnumbered-head
occurrence after the session-40 Zalzalah head) at CHAR 0 of p.440 PAGE-TOP
-> hi=439, TOC plan end 439 agrees; UPSTREAM QUIRK: the print's TOC
pericope covers ayahs 1-10 only (b=10 vs Tanzil 11, the session-37/95
class) — 100:11 still anchored via content-grounded matching), Majma 11/11
(8 anchored + 3 merged 100:1/100:7/100:10, vol 10 pp.801-805, Qari'ah head
opens p.806 — no cut), Al-Mizan 11/11 (9 anchored + 2 merged 100:10/100:11,
vol 20 pp.344-348, HEAD_CUT '( سورة العاديات' — one line two roles with
END_CUT[99], the print titles it مدنية — an upstream print anomaly,
informational only — and END_CUT '( سورة القارعة' p.348 char 412 MID-PAGE,
NEXT_OPENER (101,1)). Ayah count 11 (substrate-derived FIRST, all three
print heads agree). Consolidated pre-fetch gate 27/27 PASS before any
fetch; the documented fetch-re-segmentation GOTCHA handled (drift reverted,
only the surah-100 report/plan entries re-merged via recover_s100_eshia.py,
expected 8-file modified set matched exactly); dataset verify.py G1–G6
PASS (1,381 raw files); QA battery re-baselined (1,381/1,349/39) ALL PASS
with a new surah-100 integrity block.

## v0.29.0 — Az-Zalzalah (99) joins the KB: 38 surahs / 1,370 verses / KB 7,798 (session 41)

s99 asserts cover all works: the Earthquake — 8 verses, 24 units, ALL SIX
fetched works gapless (the SECOND consecutive gapless surah). Tabari/Ibn
Kathir/Qurtubi 8/8 each (24 fetches, ZERO new upstream 404s), Qummi 8/8 (7
anchored + ONE cat2 merged recovery of 99:5 — the window opens at the 99:1
anchored boundary and runs to the blob end, the Adiyat head cut IS the true
end — the ELEVENTH full-Qummi surah after 83/84/86/90/93/94/95/96/97/98 —
the hi+cut override class (NO head key): UNNUMBERED Zalzalah head
'سُورَةُ الزِّلْزَالِ مَدَنِيَّةٌ' (print count 8 = Tanzil surah-99; no
'99' marker digits, the unnumbered-head class) at CHAR 0 of p.433 PAGE-TOP
so the span starts NATURALLY (TOC plan start 433 agrees) + MARKER'D Adiyat
head '100 سُورَةُ الْعَادِيَاتِ مَكِّيَّةٌ' (print count 11 = Tanzil
surah-100, the [1]-digit apparatus form) MID-p.434 char 255 with the 99:8
tail preceding -> hi=434 + cut keep-TO (the s91 spill-twist class, TOC plan
end 433 under-counts)), Majma 8/8 (5 anchored + 3 merged 99:2/99:3/99:8,
vol 10 pp.796-800, Adiyat head opens p.801 — no cut), Al-Mizan 8/8 (ALL
anchored, vol 20 pp.341-344, HEAD_CUT '( سورة الزلزال' — one line two roles
with END_CUT[98] — and END_CUT '( سورة العاديات' p.344 char 1563 MID-PAGE,
NEXT_OPENER (100,1); the print titles Al-Adiyat مدنية — an upstream print
anomaly, informational only). Ayah count 8 (substrate-derived FIRST, all
three print heads agree). Consolidated pre-fetch gate 27/27 PASS before any
fetch; the documented fetch-re-segmentation GOTCHA handled (drift reverted,
only the surah-99 report/plan entries re-merged via recover_s99_eshia.py,
all three eshia sources, expected 8-file modified set matched exactly);
dataset verify.py G1–G6 PASS (1,370 raw files); QA battery re-baselined
(1,370/1,338/38) ALL PASS with a new surah-99 integrity block.

## v0.28.0 — Al-Bayyinah (98) joins the KB: 37 surahs / 1,362 verses / KB 7,750 (session 40)

s98 asserts cover all works: the Clear Proof — 8 verses, 24 units, all six
fetched works gapless. Tabari/Ibn Kathir/Qurtubi 8/8 each (24 fetches, ZERO
new upstream 404s), Qummi 8/8 (6 anchored + TWO cat2 merged recoveries of
98:2/98:3 — the window opens at the 98:1 anchored boundary and runs to the
blob end, the Zalzalah page-top head IS the true end — the TENTH full-Qummi
surah after 83/84/86/90/93/94/95/96/97 — the head+hi override class (NO cut):
MARKER'D Bayyinah head '98 سُورَةُ الْبَيِّنَةِ مَدَنِيَّةٌ' MID-p.432 char
143, the needle BYTE-IDENTICAL to OVERRIDES[97].cut one line two roles +
UNNUMBERED Zalzalah head 'سُورَةُ الزِّلْزَالِ مَدَنِيَّةٌ' (print count 8 =
Tanzil surah-99; no '99' marker digits, the unnumbered-head class) at CHAR 0
of p.433 PAGE-TOP -> hi=432, TOC plan (432,432) agrees, leak-checks clean),
Majma 8/8 (7 anchored + 1 merged 98:4, vol 10 pp.791-795, Zalzalah head opens
p.796 — no cut), Al-Mizan 8/8 (ALL anchored, vol 20 pp.335-341, HEAD_CUT
'( سورة البينة' — one line two roles with END_CUT[97], the OPPOSITE of 97's
page-top-head class — and END_CUT '( سورة الزلزال' p.341 char 1333 MID-PAGE,
NEXT_OPENER (99,1)). Ayah count 8 (substrate-derived FIRST, all three print
heads agree). Consolidated pre-fetch gate 24/24 PASS before any fetch; the
documented fetch-re-segmentation GOTCHA handled (drift reverted, only the
surah-98 report/plan entries re-merged via recover_s98_eshia.py, all three
eshia sources, expected 8-file modified set matched exactly); dataset
verify.py G1–G6 PASS (1,362 raw files); QA battery re-baselined
(1,362/1,330/37) ALL PASS with a new surah-98 integrity block.

## v0.27.0 — Al-Qadr (97) joins the KB: 36 surahs / 1,354 verses / KB 7,702 (session 39)

s97 asserts cover all works: the Night of Decree — 5 verses, 30 units, all
six fetched works gapless. Tabari/Ibn Kathir/Qurtubi 5/5 each (15 fetches,
ZERO new upstream 404s), Qummi 5/5 (4 anchored + ONE cat2 merged recovery of
97:5 — the window opens at the 97:1 anchored boundary and runs to the blob
end, the Bayyinah cut IS the true end — the NINTH full-Qummi surah after
83/84/86/90/93/94/95/96 — the COMPOSITE head+hi+cut override class: MARKER'D
Qadr head with the print's sukun-on-waw spelling '97 سُوْرَةُ الْقَدْرِ
مَكِّيَّةٌ' MID-p.431 char 650, the needle BYTE-IDENTICAL to OVERRIDES[96].cut
one line two roles + MARKER'D Bayyinah head '98 سُورَةُ الْبَيِّنَةِ
مَدَنِيَّةٌ' (print count 8 = Tanzil surah-98) MID-p.432 char 143, the 97
tail spills onto p.432 -> hi=432 + keep-TO cut; needles count=1 each in the
pp.431-432 blob, leak-checks clean), Majma 5/5 (4 anchored + 1 merged 97:2,
vol 10 pp.784-790, Bayyinah head opens p.791 — no cut), Al-Mizan 5/5 (ALL
anchored, vol 20 pp.330-335, NO HEAD_CUT — the FIRST page-top-head span of
this Mizan stretch: the Qadr head sits at CHAR 0 of p.330, byte-identical to
END_CUT[96], END_CUT '( سورة البينة' p.335 char 961 MID-PAGE,
NEXT_OPENER (98,1)). Ayah count 5 (substrate-derived FIRST, all three print
heads agree). Consolidated pre-fetch gate 23/23 PASS before any fetch; the
documented fetch-re-segmentation GOTCHA handled (drift reverted, only the
surah-97 report/plan entries re-merged via recover_s97_eshia.py, all three
eshia sources, expected 8-file modified set matched exactly); the session-38
resplit registration gap reconciled (TRAIN_SURAHS +96/+97); dataset verify.py
G1–G6 PASS (1,354 raw files); QA battery re-baselined (1,354/1,322/36) ALL
PASS with a new surah-97 integrity block.

## v0.26.0 — Al-Alaq (96) joins the KB: 35 surahs / 1,349 verses / KB 7,672 (session 38)

s96 asserts cover all works: the FIRST revelation — 19 verses, 113 units.
Tabari 18/19 (ONE new upstream 404: 96:7 'Tafsir not found for ayah' —
retried live, genuine upstream hole, honest gap kept), Ibn Kathir 19/19,
Qurtubi 19/19 (all other new keys fetched clean), Qummi 19/19 (13 anchored +
SIX cat2 merged recoveries of 96:7/10/11/12/16/17 — the EIGHTH full-Qummi
surah after 83/84/86/90/93/94/95 — the COMPOSITE head+hi+cut override class:
MARKER'D Alaq head '96 سُورَةُ الْعَلَقِ مَكِّيَّةٌ' MID-p.430 char 281, the
needle BYTE-IDENTICAL to OVERRIDES[95].cut one line two roles, keep-FROM-needle
head key + MARKER'D Qadr head with the print's sukun-on-waw spelling
'97 سُوْرَةُ الْقَدْرِ مَكِّيَّةٌ' (the documented diacritic-composition
trap, the session-34 Dhuha class sibling; print count 5 = Tanzil surah-97)
MID-p.431 char 650, the 96 tail spills onto p.431 -> hi=431 + keep-TO cut;
needles count=1 each in the pp.430-431 blob, leak-checks clean), Majma 19/19
(12 anchored + 7 merged, vol 10 pp.778-783, Qadr head opens p.784 — no cut),
Al-Mizan 19/19 (13 anchored + 6 merged 96:10/12/13/16/17/18, vol 20
pp.322-330, HEAD_CUT one line two roles with END_CUT[95], END_CUT
'( سورة القدر' p.330 char 0 PAGE-TOP, NEXT_OPENER (97,1)). Ayah count 19
(substrate-derived FIRST, all three print heads agree). Consolidated
pre-fetch gate 24/24 PASS before any fetch; the documented
fetch-re-segmentation GOTCHA handled (drift reverted, only the surah-96
report/plan entries re-merged via recover_s96_eshia.py, all three eshia
sources); dataset verify.py G1–G6 PASS (1,349 raw files); QA battery
re-baselined (1,349/1,317/35) ALL PASS with a new surah-96 integrity block.

## v0.25.0 — At-Tin (95) joins the KB: 34 surahs / 1,330 verses / KB 7,559 (session 37)

s95 asserts cover all works: the SECOND consecutive gapless surah — 48 units
= 8/8 from all six works, ZERO honest gaps on every fetched work. Tabari 8/8,
Ibn Kathir 8/8, Qurtubi 8/8 (ZERO new upstream 404s — the twelve documented
404/empty keys are all pre-95, retried, honest), Qummi 8/8 (7 anchored + ONE
cat2 merged recovery of 95:2 — the SEVENTH full-Qummi surah after
83/84/86/90/93/94 — the COMPOSITE head+hi+cut override class: MARKER'D Tin
head '95 سُورَةُ التِّينِ مَكِّيَّةٌ' MID-p.429 char 247, the needle
BYTE-IDENTICAL to OVERRIDES[94].cut one line two roles, keep-FROM-needle head
key + MARKER'D Alaq head '96 سُورَةُ الْعَلَقِ مَكِّيَّةٌ' MID-p.430 char 281
(print count 19 = Tanzil surah-96), the 95 tail spills onto p.430 -> hi=430 +
keep-TO cut; needles count=1 each in the pp.429-430 blob, leak-checks clean;
UPSTREAM QUIRK recorded: the print's TOC pericope for surah 95 covers ayahs
1-7 ONLY (b=7 vs Tanzil 8) — 95:8 still anchored via content-grounded
extension and carries a unit; the cat2 recovery needed TWO grounded
refinements, both persisted in recover_qummi_merged_s95.py: (a) head-key
spans carry NO page marker for the blob's first page — the lo start is
synthesized from the plan span; (b) next-pericope-inside-span windows run to
the blob end — the cut IS the true end), Majma 8/8 (4 anchored + 4 merged
95:1/2/3/8, vol 10 pp.774-777, Tin head TOP p.774 — a 614-byte pure head
page — refs pp.775-777 incl. 95:4-95:7, Alaq head opens p.778 — a 490-byte
pure head page — no cut), Al-Mizan 8/8 (6 anchored + 2 merged 95:1/95:2,
vol 20 pp.318-322, HEAD_CUT one line two roles with END_CUT[94], END_CUT
'( سورة العلق' p.322 MID-PAGE char 316 — print count 19 via the wa-compound
words_count, NEXT_OPENER (96,1)), Kenz/Ayyashi 0 = honest work-scope. Ayah
count 8 derived from the pinned Tanzil substrate FIRST; all three print heads
agree; scaffold 8/8 fold-verified zero mismatches, metadata At-Tin/التين
mushaf page 597; pre-fetch gate 24/24 PASS (prefetch_gate_s95.py) BEFORE any
fetch; the documented fetch-re-segmentation GOTCHA hit and was handled (drift
reverted via git checkout raw/, only the surah-95 report/plan entries
re-merged, recovery script recover_s95_eshia.py persisted, covering ALL
THREE eshia sources). verify.py G1-G6 PASS (1,330 raw files); QA battery
re-baselined (1,330/1,298/34) ALL PASS with a new surah-95 integrity block;
SFT train 1,290 -> 1,298 (+8, surah 95 = TRAIN split), flats 1,298/32/364/32.
DPO/probe deliberately untouched (documented policy).

## v0.24.0 — Ash-Sharh (94) joins the KB: 33 surahs / 1,322 verses / KB 7,511 (session 36)

s94 asserts cover all works: the dataset's FIRST surah with ZERO honest gaps
on every fetched work — 48 units = 8/8 from all six works. Tabari 8/8, Ibn
Kathir 8/8, Qurtubi 8/8 (ZERO new upstream 404s — the twelve documented
404/empty keys are all pre-94, retried, honest), Qummi 8/8 ALL anchored (the
SIXTH full-Qummi surah after 83/84/86/90/93 — the COMPOSITE head+hi+cut
override class: MARKER'D Sharh head '94 سُورَةُ الْإِنْشِرَاحِ مَكِّيَّةٌ'
MID-p.428 char 585, the needle BYTE-IDENTICAL to OVERRIDES[93].cut one line
two roles, keep-FROM-needle head key + MARKER'D Tin head '95 سُورَةُ
التِّينِ مَكِّيَّةٌ' MID-p.429 char 247, the 94 tail spills onto p.429 ->
hi=429 + keep-TO cut; needles count=1 each in the pp.428-429 blob, leak-checks
clean), Majma 8/8 (2 anchored + 6 merged, vol 10 pp.769-773, Sharh head TOP
p.769 — a 760-byte pure head page — refs pp.770-772 incl. 94:3/94:5, Tin head
opens p.774 — a 614-byte pure head page — no cut), Al-Mizan 8/8 (5 anchored +
3 merged 94:3/7/8, vol 20 pp.313-318, HEAD_CUT one line two roles with
END_CUT[93], END_CUT '( سورة التين' p.318 MID-PAGE char 761, NEXT_OPENER
(95,1)), Kenz/Ayyashi 0 = honest work-scope. Ayah count 8 derived from the
pinned Tanzil substrate FIRST; all three print heads agree; scaffold 8/8
fold-verified zero mismatches, metadata Ash-Sharh/الشرح mushaf page 596;
pre-fetch gate 24/24 PASS (prefetch_gate_s94.py) BEFORE any fetch; the
documented fetch-re-segmentation GOTCHA hit and was handled (drift reverted
via git checkout raw/, only the surah-94 report/plan entries re-merged,
recovery script recover_s94_eshia.py persisted, covering ALL THREE eshia
sources). verify.py G1-G6 PASS (1,322 raw files); QA battery re-baselined
(1,322/1,290/33) ALL PASS with a new surah-94 integrity block; SFT train
1,282 -> 1,290 (+8, surah 94 = TRAIN split), flats 1,290/32/364/32.
DPO/probe deliberately untouched (documented policy).

## v0.23.0 — Ad-Duhaa (93) joins the KB: 32 surahs / 1,314 verses / KB 7,463 (session 35)

s93 asserts cover all works: Tabari 11/11, Ibn Kathir 11/11, Qurtubi 11/11
(ZERO new upstream 404s — the twelve documented 404/empty keys are all pre-93,
retried, honest), Majma 11/11 (3 anchored + 8 merged 93:1/2/3/5/6/7/8/10, vol 10
pp.762-768, Dhuha head TOP p.762 char 6 — a 510-byte pure head page — refs
pp.764-768 incl. 93:9/93:11, Sharh head opens p.769 — a 760-byte pure head page
— no cut; print count 11 = Tanzil surah-93, NO upstream anomaly this time),
Qummi 11/11 with ZERO honest gaps (10 anchored + ONE cat2 merged recovery of
93:1 — the pericope carries anchored verses 2-11 so the window opens at the
93:2 anchored boundary, page-fallback variant NOT needed; the FIFTH full-Qummi
surah after 83/84/86/90; hi+cut override, the session-20 surah-78 class with
NO head key: the span's first page p.427 STARTS with the MARKER-LESS Dhuha
head 'سُورَةُ الضُّحَى مَكِّيَّةٌ' (print count 11 = Tanzil surah-93,
session-34 pinned evidence re-verified by the probe) and the MARKER'D Sharh
head '94 سُورَةُ الْإِنْشِرَاحِ مَكِّيَّةٌ' (print count 8 = Tanzil surah-94,
the print's Inshirah spelling) sits MID-p.428 at orig char 585 — the 93 tail
(the Abu Jarud riwaya on 'ما وَدَّعَكَ رَبُّكَ وَ ما قَلى' = 93:3) SPILLS onto
p.428 -> hi=428 + keep-TO cut at the Sharh needle, cut count=1 in the
pp.427-428 blob, leak-checks clean), Mizan 11/11 ALL anchored, zero merged,
zero honest gaps (vol 20 pp.309-313, HEAD_CUT at the Dhuha head p.309 MID-PAGE
char 1105 — one line two roles with END_CUT[92], END_CUT '( سورة ألم نشرح' —
the print's Alam-Nashrah spelling, TWO name words — p.313 MID-PAGE char 749,
NEXT_OPENER (94,1)), Kenz/Ayyashi 0 = honest work-scope. Consolidated
pre-fetch gate 22/22 PASS before any fetch (prefetch_gate_s93.py); probe
artifacts saved (qummi_s93_needles.json / majma_s93_spans.json /
mizan_s93_needles.json).

## v0.22.0 — Al-Layl (92) joins the KB: 31 surahs / 1,303 verses / KB 7,397 (session 34)

s92 asserts cover all works: Tabari 21/21, Ibn Kathir 21/21, Qurtubi 21/21
(ZERO new upstream 404s — the twelve documented 404/empty keys are all pre-92,
retried, honest), Majma 21/21 (9 anchored + 12 merged, vol 10 pp.757-761,
Layl head TOP p.757 — a 313-byte pure head page — refs pp.759-761 incl. 92:20
the LAST ayah surfaced on p.761, Dhuha head opens p.762 — a 510-byte pure head
page — no cut; the print's own Layl head-line 'إحدى و عشر' (11) is an upstream
print anomaly, Tanzil surah-92 = 21, informational only), Qummi 15/21 (15
anchored + SIX honest gaps 92:4/6/9/13/18/21 kept — the cat2 merged recovery
was attempted 2026-12-13 and none of the six pericopes is inside the cached
pp.425-426 span; head-ONLY override, the session-32 surah-90 class — the
MARKER'D Layl head sits MID-p.425 char 143 (print count 21 = Tanzil surah-92),
the needle BYTE-IDENTICAL to OVERRIDES[91].cut one line two roles, NO hi
override, NO end cut — the MARKER-LESS Dhuha head 'سُورَةُ الضُّحَى مَكِّيَّةٌ'
(print count 11 = Tanzil surah-93) sits at CHAR 0 of p.427 OUTSIDE the TOC
plan end 426; the folded Dhuha needle is 'سوره الضحي' — the documented
ى->ي fold trap, extract-never-type; honest gaps deepEqual [4,6,9,13,18,21]),
Al-Mizan 21/21 (17 anchored + 4 merged 92:5/8/9/10, vol 20 pp.301-309,
HEAD_CUT one line two roles with END_CUT[91], END_CUT at the Dhuha head p.309
MID-PAGE char 1105, NEXT_OPENER (93,1)), Kenz/Ayyashi 0 = honest work-scope.
Ayah count 21 derived from the pinned Tanzil substrate FIRST; all three print
heads agree; scaffold 21/21 fold-verified zero mismatches, metadata
Al-Layl/الليل mushaf pages 595-596; pre-fetch gate 23/23 PASS
(prefetch_gate_s92.py) BEFORE any fetch; the documented fetch-re-segmentation
GOTCHA hit and was handled (298 drifted segments reverted via git checkout
raw/, only the surah-92 report/plan entries re-merged, recovery script
recover_s92_eshia.py persisted, covering ALL THREE eshia sources).
verify.py G1-G6 PASS (1,303 raw files); QA battery re-baselined
(1,303/1,271/31) ALL PASS with a new surah-92 integrity block; SFT train
1,250 -> 1,271 (+21, surah 92 = TRAIN split), flats 1,271/32/364/32. DPO/probe
deliberately untouched (documented policy).

## v0.21.0 — Ash-Shams (91) joins the KB: 30 surahs / 1,282 verses / KB 7,277 (session 33)

s91 asserts cover all works: Tabari 15/15, Ibn Kathir 15/15, Qurtubi 15/15
(ZERO new upstream 404s — the twelve documented 404/empty keys are all pre-91,
retried, honest), Majma 15/15 (5 anchored + 10 merged, vol 10 pp.752-756,
Shams head TOP p.752 char 6, refs pp.753-756 incl. 91:13/14 the LAST ayahs
surfaced on p.756, Layl head opens p.757 — a 313-byte pure head page — no cut;
the print's own Layl head-line 'إحدى و عشر' (11) is an upstream print anomaly,
Tanzil surah-92 = 21, informational only), Qummi 12/15 (12 anchored with 3
honest gaps [5,6,13] asserted deepEqual — the cat2 merged recovery was
attempted 2026-12-13 and none of the three is recoverable from the cached
span; head+cut override, the session-23 surah-81 class with a SPILL TWIST: the
TOC plan (424,424) under-counts the 91:14-15 tail which spills onto p.425 up
to the MARKER'D Layl head '92 سُورَةُ اللَّيْلِ مَكِّيَّةٌ' at orig char 146
(print 21 = Tanzil surah-92) -> hi=425 + keep-TO cut at the Layl needle,
byte-identical to the future OVERRIDES[92].head — one line two roles; the
MARKER-LESS Shams head 'سُورَةُ الشَّمْسِ مَكِّيَّةٌ آيَاتُهَا خَمْسَ
عَشْرَةَ 15' sits at CHAR 0 of p.424, print count 15 = Tanzil surah-91; both
needles count=1 in the pp.424-425 blob, leak-checks clean), Al-Mizan 15/15
(13 anchored + 2 merged 91:5/91:6, vol 20 pp.295-301, HEAD_CUT '( سورة الشمس'
char 1194 of p.295 MID-PAGE — the same needle as END_CUT[90], one line two
roles, byte-identity asserted — + END_CUT '( سورة الليل' char 694 of p.301
MID-PAGE, NEXT_OPENER (92,1), both needles count=1 in the pp.295-301 blob
pre-fetch gate PASS), Kenz/Ayyashi 0 = honest work-scope. Data session 33:
+87 units, deltas reconcile exactly; the Qummi fetch re-segmentation GOTCHA
hit (314 drifted committed segments — pages served differently than the
committed cache) and was handled per the documented procedure: git checkout
raw/ reverted the drift, only the surah-91 report/plan entries re-merged
(recover_s91_qummi.py). verify.py G1-G6 PASS (1,282 raw files); QA battery
re-baselined (1,282/1,250/30) ALL PASS with a new surah-91 integrity block;
SFT 1,235 -> 1,250 (+15, TRAIN_SURAHS +91). 9/9 tests PASS.


## v0.20.0 — Al-Balad (90) joins the KB: 29 surahs / 1,267 verses / KB 7,190 (session 32)

s90 asserts cover all works: Tabari 20/20, Ibn Kathir 20/20, Qurtubi 20/20
(ZERO new upstream 404s — the eleven documented 404s are all pre-90, retried,
honest), Majma 20/20 (11 anchored + 9 merged, vol 10 pp.743-751, Balad head
TOP p.743 char 6 — a 495-byte pure head page, refs pp.744-751 incl. 90:20 the
LAST ayah on p.751, Shams head opens p.752 — a 792-byte page — no cut), Qummi
20/20 (16 anchored + 4 pericope-bounded merged recoveries 90:3/9/13/14 — the
FOURTH full-Qummi surah after 83/84/86, ZERO honest gaps; head-ONLY override,
the session-29 surah-87 class: the marker'd head '90 سُورَةُ الْبَلَدِ
مَكِّيّةٌ' MID-p.422 char 740 (the session-31 pinned evidence, extracted via
folded coordinates, typed forms count=0 — the documented extract-never-type
trap; the 89:27-28 tail precedes on the same page -> "head" key
keep-FROM-needle, the session-23 surah-81 class; byte-identical to
OVERRIDES[89].cut — one line two roles), NO hi override (the TOC's next
pericope 91:1-4 starts p.424 -> plan end 423) and NO end cut — the
marker-less Shams head 'سُورَةُ الشَّمْسِ مَكِّيَّةٌ آيَاتُهَا خَمْسَ
عَشْرَةَ 15' sits at CHAR 0 of p.424 OUTSIDE the TOC plan end, print count 15
= Tanzil surah-91), Al-Mizan 20/20 (18 anchored + 2 merged 90:14/90:15, vol
20 pp.288-295, HEAD_CUT '( سورة البلد' — the same needle as END_CUT[89], one
line two roles, byte-identity asserted — + END_CUT '( سورة الشمس' char 1194
of p.295 MID-PAGE, NEXT_OPENER (91,1), the (91,8) quote on p.292 is a
Balad-discussion cross-reference; both needles count=1 in the pp.288-295
blob, pre-fetch gate 25/25 PASS). Sunni text-substrate rebuild 3,729 -> 3,789
ran BEFORE the eshia fetches (the Mizan fetcher self-seeds its per-verse
targets from the Sunni text/ substrates). Imami restore: Qummi 1,161, Majma
891, Mizan 865, Ayyashi 46, Kenz 438 -> 3,401. SFT 1,215 -> 1,235 (TRAIN
set refreshed to 25 surahs), flats 1,235/32/364/32. Data-repo gates:
verify.py G1-G6 PASS (1,267 raw files), QA battery re-baselined
(1,267/1,235/29) ALL PASS + surah-90 integrity block 2s.

## v0.19.0 — Al-Fajr (89) joins the KB: 28 surahs / 1,247 verses / KB 7,070 (session 31)

s89 asserts cover all works: Tabari 30/30, Ibn Kathir 30/30, Qurtubi 30/30
(ZERO new upstream 404s — the eleven documented 404s are all pre-89, retried,
honest), Majma 30/30 (18 anchored + 12 merged, vol 10 pp.730-742, Fajr head
TOP p.730 char 6 — head-marker '(89)', a 671-byte pure head page, first walk
to p.742 stopped with 89 refs still running and was extended once, Balad head
opens p.743 — a 495-byte pure head page — no cut), Qummi 26/30 (22 anchored +
4 pericope-bounded merged recoveries — FOUR honest gaps 89:11/89:12/89:13/89:24
deepEqual, the Najaf print discusses without reproducing; span (419,422) with
the marker'd head '89 سُورَةُ الْفَجْرِ مَكِّيَّةٌ' MID-p.419 char 1059 (the
session-30 pinned evidence, extracted via folded coordinates, typed forms
count=0 — the documented extract-never-type trap; the 88:22-26 tail precedes
on the same page -> "head" key keep-FROM-needle, the session-23 surah-81
class) + cut at the Balad head '90 سُورَةُ الْبَلَدِ مَكِّيّةٌ' MID-p.422
char 740 (print count 20 = Tanzil surah-90 count; the 89:27-30 pericope
TOC-starts the SAME page p.422), both needles count=1 in the pp.419-422 blob,
leak-check p.423 clean), Al-Mizan 30/30 (22 anchored + 4 merged 89:7/11/12/26,
vol 20 pp.277-288, HEAD_CUT '( سورة الفجر' — same needle as END_CUT[88], one
line two roles, byte-identity asserted — plus END_CUT '( سورة البلد' char 444
of p.288 MID-PAGE, print count 20 = Tanzil surah-90 count, NEXT_OPENER (90,1);
zero honest gaps), Kenz/Ayyashi 0 = honest work-scope. Ayah count derived from
the pinned Tanzil substrate FIRST (30 ayat; all three print heads agree);
scaffold gate 30/30, zero mismatches, mushaf pages 593-594. The Sunni
text-substrate rebuild ran BEFORE the eshia fetches (the Mizan fetcher
self-seeds its per-verse targets from the Sunni text/ substrates — an initial
0/30 Mizan pass diagnosed the self-seeding order and the session-30 chain
order was preserved). Consolidated pre-fetch gate 24/24 PASS before any fetch.
v0.18.0 -> 0.19.0; suite 9/9 PASS.

## v0.18.0 — Al-Ghashiyah (88) joins the KB: 27 surahs / 1,217 verses / KB 6,894 (session 30)

s88 asserts cover all works: Tabari 26/26, Ibn Kathir 26/26, Qurtubi 26/26
(ZERO new upstream 404s — the eleven documented 404s are all pre-88, retried,
honest), Majma 26/26 (16 anchored + 10 merged, vol 10 pp.723-729, Ghashiyah
head TOP p.723 char 6 — head-marker '(88)', 88:26 the LAST ayah surfaced on
p.729, Fajr head opens p.730 — a 671-byte pure head page — no cut), Qummi
25/26 (23 anchored + 2 pericope-bounded merged recoveries 88:9/88:12 — ONE
honest gap 88:10, the Najaf print discusses without reproducing; span (418,419)
with NO head key — the MARKER-LESS Ghashiyah head 'سُورَةُ الْغَاشِيَةٍ'
sits at CHAR 0 of served p.418 with nothing preceding it, the session-22
Takwir class, extracted via folded 'سوره الغاشيه', typed forms count=0 —
the documented extract-never-type trap; the Fajr head
'89 سُورَةُ الْفَجْرِ مَكِّيَّةٌ' sits MID-p.419 char 1059 (print count 30
= Tanzil surah-89 count; the Fajr pericope 1-5 TOC-starts the SAME page) ->
hi=419 (belt-and-suspenders: the TOC plan end is already 419) + cut needle,
both needles count=1 in the pp.418-419 blob, leak-check pp.420+ clean),
Al-Mizan 26/26 (23 anchored + 3 merged 88:6/7/10, vol 20 pp.272-277,
HEAD_CUT '( سورة الغاشية' — same needle as END_CUT[87], one line two roles,
byte-identity asserted — plus END_CUT '( سورة الفجر' char 951 of p.277
MID-PAGE, print count 30 = Tanzil surah-89 count, NEXT_OPENER (89,1); zero
honest gaps), Kenz/Ayyashi 0 = honest work-scope. Ayah count derived from the
pinned Tanzil substrate FIRST (26 ayat; all three print heads agree); scaffold
gate 26/26, zero mismatches. Consolidated pre-fetch gate 24/24 PASS before any
fetch. v0.17.0 -> 0.18.0; suite 9/9 PASS.

## v0.17.0 — Al-A'la (87) joins the KB: 26 surahs / 1,191 verses / KB 6,739 (session 29)

s87 asserts cover all works: Tabari 19/19, Ibn Kathir 19/19, Qurtubi 19/19
(ZERO new upstream 404s — the eleven documented 404s are all pre-87, retried,
honest), Majma 19/19 (11 anchored + 8 merged, vol 10 pp.717-722, A'la head
TOP p.717 char 6 — head-marker '(87)', 87:18 the max surfaced ref, Ghashiyah
head opens p.723 — a 431-byte pure head page — no cut), Qummi 18/19 (13
anchored + 5 pericope-bounded merged recoveries 87:5/10/11/16/17 — ONE honest
gap 87:2, the Najaf print discusses without reproducing; span (416,417) with
the head-ONLY override: the head needle byte-identical to OVERRIDES[86]["cut"]
one line two roles, NO end cut — the TOC plan end 417 is already exact and the
MARKER-LESS Ghashiyah head 'سُورَةُ الْغَاشِيَةٍ' sits at char 0 of p.418
outside the span, the session-22 Takwir class; head extracted via folded
'سوره الاعلي', the typed form count=0 — the ى->ي fold trap this session),
Al-Mizan 19/19 (19 anchored ZERO flags — the first fully-anchored Mizan span
since 83, vol 20 pp.263-272, HEAD_CUT '( سورة الأعلى' — same needle as
END_CUT[86], one line two roles — plus END_CUT '( سورة الغاشية' char 224 of
p.272, print count 26 = Tanzil surah-88 count parsed from the wa-prefixed
compound 'ست وعشرون', NEXT_OPENER (88,1); zero honest gaps), Kenz/Ayyashi 0 =
honest work-scope. Ayah count derived from the pinned Tanzil substrate FIRST
(19 ayat; all three print heads agree); scaffold gate 19/19, zero mismatches.
v0.16.0 -> 0.17.0; suite 9/9 PASS.

## v0.16.0 — At-Tariq (86) joins the KB: 25 surahs / 1,172 verses / KB 6,626 (session 28)

s86 asserts cover all works: Tabari 17/17, Qurtubi 17/17, Ibn Kathir 16/17
(ONE new upstream 404 on 86:16 — retried live, honest, joins the eleven
documented 404s), Majma 17/17 (9 anchored + 8 merged, vol 10 pp.712-716,
Tariq head TOP p.712 — a 433-byte pure head page — 86:17 the LAST ayah on
p.716, A'la head opens p.717, no cut), Qummi 17/17 (12 anchored +
5 pericope-bounded merged recoveries — ZERO honest gaps, THIRD full-Qummi
surah after 83/84; span (415,416) with the head-cut needle byte-identical to
OVERRIDES[85]["cut"] one line two roles, plus the cut at the A'LA head
'87 سُورَةُ الْأَعْلَى مَكِّيَّةٌ' char 1123 of p.416 — print count 19 =
Tanzil surah-87 count — both needles extracted programmatically via
folded-coordinate back-mapping, typed forms count=0, leak-check clean),
Al-Mizan 17/17 (15 anchored + 2 merged, vol 20 pp.257-263, HEAD_CUT
'( سورة الطارق' — same needle as END_CUT[85], one line two roles — plus
END_CUT '( سورة الأعلى' char 114 of p.263, print count 19 = Tanzil surah-87
count, NEXT_OPENER (87,1); zero honest gaps), Kenz/Ayyashi 0 = honest
work-scope. Ayah count derived from the pinned Tanzil substrate FIRST
(17 ayat; all three print heads agree); scaffold gate 17/17, zero
mismatches. v0.15.0 -> 0.16.0; suite 9/9 PASS.

## v0.15.0 — Al-Buruj (85) joins the KB: 24 surahs / 1,155 verses / KB 6,525 (session 27)

s85 asserts cover all works: Tabari 22/22, Ibn Kathir 22/22, Qurtubi 22/22
(ZERO new upstream 404s — the eleven documented 404s are all pre-85, retried,
honest), Majma 22/22 (14 anchored + 8 merged, vol 10 pp.703-711, Buruj head
TOP p.703 — a 461-byte pure head page — 85:22 the LAST ayah on p.711, Tariq
head opens p.712, no cut), Qummi 14/22 (11 anchored + 3 pericope-bounded
merged recoveries; span (413,415) with the head-cut needle byte-identical to
OVERRIDES[84]["cut"] one line two roles, plus the cut at the TARIQ head
'86 سُورَةُ الطَّارِقِ مَكِّيَّةٌ' char 248 of p.415 — print count 17 =
Tanzil surah-86 count; the session-26 queue note's "A'la" label was a
mislabel — both needles extracted programmatically via folded-coordinate
back-mapping, typed forms count=0; 8 honest gaps 6/7/9/16/17/18/19/20 — the
Najaf print discusses without reproducing), Al-Mizan 22/22 (18 anchored +
4 merged, vol 20 pp.247-257, HEAD_CUT '( سورة البروج' — same needle as
END_CUT[84], one line two roles — plus END_CUT '( سورة الطارق' char 1257 of
p.257, print count 17 = Tanzil surah-86 count, NEXT_OPENER (86,1); zero
honest gaps), Kenz/Ayyashi 0 = honest work-scope. Ayah count derived from
the pinned Tanzil substrate FIRST (22 ayat; all three print heads agree);
scaffold gate 22/22, zero mismatches. v0.14.0 -> 0.15.0; suite 9/9 PASS.

## v0.14.0 — Al-Inshiqaq (84) joins the KB: 23 surahs / 1,133 verses / KB 6,401 (session 26)

s84 asserts cover all works: Tabari 25/25, Ibn Kathir 25/25, Qurtubi 25/25
(ZERO new upstream 404s), Majma 25/25 (12 anchored + 13 merged, vol 10
pp.695-702, Inshiqaq head TOP p.695, Buruj head opens p.703 — a 461-byte pure
head page with zero 84 content, no cut), Qummi 25/25 (15 anchored + 10
pericope-bounded merged recoveries, ZERO honest gaps — SECOND full-Qummi
surah after 83; span (412,413) with the head-cut needle byte-identical to
OVERRIDES[83]["cut"] one line two roles, plus the cut at the Buruj head
'85 سُورَةُ الْبُرُوجِ مَكِّيَّةٌ' char 1612 of p.413 — both needles extracted
programmatically via folded-coordinate back-mapping, typed forms count=0),
Al-Mizan 24/25 (23 anchored + 1 merged, vol 20 pp.240-247, HEAD_CUT
'( سورة الانشقاق' — same needle as END_CUT[83], one line two roles — plus
END_CUT '( سورة البروج' char 1479 of p.247, print count 22 = Tanzil surah-85
count, NEXT_OPENER (85,1); honest gap 84:11), Kenz/Ayyashi 0 = honest
work-scope. Ayah count derived from the pinned Tanzil substrate FIRST (25
ayat; all three print heads agree — Majma's own apparatus transparently
notes the 22/25 Basri-Shami count variant, the substrate governs); scaffold
gate 25/25, zero mismatches. v0.13.0 -> 0.14.0; suite 9/9 PASS.

## v0.13.0 — Al-Mutaffifin (83) joins the KB: 22 surahs / 1,108 verses / KB 6,252 (session 25)

s83 asserts cover all works: Tabari 36/36, Ibn Kathir 36/36, Qurtubi 36/36
(ZERO new upstream 404s), Majma 36/36 (23 anchored + 13 merged, vol 10
pp.685-694, Mutaffifin head TOP p.685, 83:36 the LAST ayah, Inshiqaq head
opens p.695 — no cut), Qummi 36/36 (24 anchored + 12 pericope-bounded merged
recoveries, ZERO honest gaps — first full-Qummi surah since 4; span (410,412)
with the head-cut at the Mutaffifin head MID-p.410 after the 82 theology tail
+ the cut at the Inshiqaq head char 895 of p.412 — both needles extracted
programmatically via folded-coordinate back-mapping, typed forms count=0),
Al-Mizan 34/36 (32 anchored + 2 merged, vol 20 pp.229-240, HEAD_CUT
'( سورة المطففين' — same needle as END_CUT[82], one line two roles — plus
END_CUT '( سورة الانشقاق' char 1241 of p.240, print count 25 = Tanzil
surah-84 count, NEXT_OPENER (84,1); honest gaps 83:5 + 83:16), Kenz/Ayyashi
0 = honest work-scope. Ayah count derived from the pinned Tanzil substrate
FIRST (36 ayat; all three print heads agree); scaffold gate 36/36, zero
mismatches. v0.12.0 -> 0.13.0; suite 9/9 PASS.

## v0.12.0 — Al-Infitar (82) joins the KB: 21 surahs / 1,072 verses / KB 6,038 (session 24)

s82 asserts cover all works: Tabari 18/19 (82:2 upstream by_ayah 404 — retried +
direct API confirmed twice, recorded honest gap), Ibn Kathir 19/19, Qurtubi
19/19, Majma 19/19 (8 anchored + merged flags, vol 10 pp.679-683, Infitar head
TOP p.679, p.684 205-byte divider excluded per the session-18 precedent,
Mutaffifin head opens p.685), Qummi 18/19 (16 anchored + 2 merged recoveries;
session-24 HEAD-cut machinery added to QUMMI_SPAN_OVERRIDES — the Infitar head
sits MID-p.409 with the 81:29 tail preceding it, keep-FROM-needle-onward, same
needle string as OVERRIDES[81]["cut"] one line two roles; honest gap 82:11),
Al-Mizan 19/19 (17 anchored + 2 merged, vol 20 pp.222-229, HEAD_CUT
'( سورة الانفطار' — same needle as END_CUT[81], one line two roles — plus
END_CUT '( سورة المطففين' char 547 of p.229, print count 36 = Tanzil surah-83
count, NEXT_OPENER (83,1); both needles count=1 pre-fetch gate PASS), Kenz/
Ayyashi 0 = honest work-scope. Ayah count derived from the pinned Tanzil
substrate FIRST (19 ayat; all three print heads agree); scaffold gate 19/19,
zero mismatches. v0.11.0 -> 0.12.0; suite 9/9 PASS.

## v0.11.0 — At-Takwir (81) joins the KB: 20 surahs / 1,053 verses / KB 5,926 (session 23)

s81 asserts cover all works: Tabari 28/29 (81:9 upstream by_ayah 404 — retried +
direct API confirmed, recorded honest gap), Ibn Kathir 29/29, Qurtubi 29/29,
Majma 29/29 (8 anchored + merged flags, vol 10 pp.670-678, Infitar head opens
p.679 — page-aligned end), Qummi 27/29 (21 anchored + 6 merged recoveries via
the QUMMI_SPAN_OVERRIDES machinery — the TOC hi=408 would have truncated
81:22-29, override extends to 409 with the PROGRAMMATICALLY-extracted Infitar
head-line cut needle from served p.409; honest gaps 81:14 no-TOC-pericope +
81:26), Al-Mizan 27/29 (24 anchored + 3 merged 81:9/19/21, vol 20 pp.212-222,
HEAD_CUT '( سورة التكوير' — same needle as END_CUT[80], one line two roles —
plus END_CUT '( سورة الانفطار' on p.222, NO head on p.223; honest gaps 81:8 +
81:29 apparatus-split), Kenz/Ayyashi 0 = honest work-scope. Ayah count derived
from the pinned Tanzil substrate FIRST (29 ayat; all three print heads agree);
scaffold gate 29/29, zero mismatches. v0.10.0 -> 0.11.0; suite 9/9 PASS.

## v0.10.0 — Abasa (80) joins the KB: 19 surahs / 1,024 verses / KB 5,757 (session 22)

s80 asserts cover all works: Sunni 42/42/42 (zero new upstream 404s), Majma
42/42 (24 anchored + merged flags, vol 10 pp.661-669), Qummi 41/42 (20
anchored + 21 merged recoveries via the QUMMI_SPAN_OVERRIDES machinery with
the PROGRAMMATICALLY-extracted Takwir head-line cut needle at p.407 top —
spelled سِورَةُ التَّكْوِيرُ kasra/damma with no '81 ' print marker; honest
gap 80:18), Al-Mizan 41/42 (31 anchored + 10 merged, vol 20 pp.199-212,
END_CUT '( سورة التكوير' mid-p.212 char 1013; honest gap 80:16), Kenz/Ayyashi
0 = honest work-scope. SUBSTRATE CORRECTION: the sha256-anchored Tanzil
uthmani substrate counts 42 ayat for surah 80 (Kufan split: غبرة/قترة =
separate ayat 40+41) — the classical prints' 42 MATCHES the substrate
(scaffold gate 42/42, zero mismatches). v0.9.0 -> 0.10.0; suite 9/9 PASS.

## v0.6.0 — Full Sunni-side fill: surahs 3+4 now carry BOTH traditions (session 17)

Surahs 3 and 4 had ZERO Sunni units (both onboardings were Kenz-only). Filled:
1,128 new PD Arabic units via api.quran.com (Tabari 200+176, Ibn Kathir
200+176, Qurtubi 200+176); the four known Tabari 404s (55:36/51/53, 72:2)
remain the only honest Sunni gaps dataset-wide. Sunni 1,313 -> 2,441; total
KB 3,058 -> 4,186. s3/s4 asserts extended to the Sunni works + a
both-traditions check on An-Nisa. 9/9 tests PASS.

## v0.5.0 — Kenz reaches An-Nisa: queue item 4 CLOSED (session 17)

Surah 4 (An-Nisa) onboarded end-to-end — 176 verses scaffolded (api.quran.com
v4), arabic_text fold-verified 176/176 against the stored sha256-anchored
Tanzil uthmani (zero mismatches), corpus morphology re-ingested (815 verse
files), Kenz vol2 pp. 335-703 (an-Nisa, span pre-wired session 16) extracted
— 176/176 units anchored, ZERO honest gaps. Kenz 262 -> 438; dataset
2,882 -> 3,058 units (imami 1,745), 14 surahs, 815 verses. SFT train layer
expanded 407 -> 783 (surah 3 backfilled +200, surah 4 +176; flats rebuilt).
verify.py G1-G6 PASS; QA battery ALL PASS (re-baselined); plugin 9/9.

## v0.4.0 — Kenz reaches Ali 'Imran: first new-surah onboarding (session 16)

Queue item 4 partial: surah 3 (Ali 'Imran) onboarded end-to-end — 200 verses
scaffolded (api.quran.com; scaffold fixed for the by_key chapter-object removal
via page_number + /chapters), arabic_text fold-verified 200/200 against the
stored Tanzil, corpus morphology attached, Kenz vol2 pp. 8-334 (al-Imran,
page-chrome header boundaries) extracted — 200/200 units anchored, ZERO honest
gaps. Kenz 62 -> 262; dataset 2,682 -> 2,882 units (imami 1,569), 13 surahs,
639 verses. s3 asserts added (kenz 200, gapless). 9/9 tests PASS.

## v0.3.9 — Al-Mizan 2:135 nospace-locus recovery (session 16)

Extraction machinery hardened in the dataset repo: multi-occurrence candidate
loci + whitespace-free containment fallback. 2:135 recovered (42/55 now; its
text sat verbatim in the 2:133-141 group block p.309 all along — the spaced
matcher missed it because the uncorrected transcription writes 'تهتد وا').
The containment contract is unchanged; the stored quote stays a raw verbatim
substring. s2 asserts re-baselined: al-mizan 42, honest gap 13 refs.
Dataset total 2,682 units (imami 1,369, Al-Mizan 420).

## v0.3.8 — Majma' al-Bayan reaches Ya-Sin (queue item 2)

Dataset surah-036-majma session-15: 83/83 Ya-Sin Majma' units via eshia 86854
vol 8 pp. 646-680 (TOC-pinned both ends: يس 646 / الصافات 681; the 2026-12-04
stub audit superseded — the vol-8 tail serves content again). 57 anchored +
26 merged-with-neighbor honest flags; list_coverage asserts added for surah 36
(majma 83, zero per-verse gaps). Dataset total 2,681 units (imami 1,368).

## v0.3.7 — Al-Mizan reaches al-Baqarah + the containment contract

Dataset-driven update (2026-12-08, session 13): Al-Mizan filled its Baqarah
range — 41/55 of the ingested 2:1-141 target set from eshia book 12016 vol 1
pp.43-314 (head verified at the top of p.43; 2:142 "سيقول السفهاء" first
needle hit at p.315 pins the end; volume map corrected: vols 1-2 carry all of
Baqarah). The fill drove an extraction hardening: locus-based merged
bracketing + the **containment contract** — every produced unit now provably
contains its own ayah verbatim; segments that cannot are SKIPPED as honest
gaps (never shipped with a wrong window). Under the contract surah-19 went
97/98 (19:48 honest gap) and surah-2 reports 41/55 with 14 honest gaps.
`list_coverage` asserts: s2 al-mizan 41 with the 14-ref gap deepEqual; s19
al-mizan 97 with gap [48]. 9/9 tests PASS.

## v0.3.6 — Al-Mizan reaches Maryam (98/98)

Dataset-driven update (2026-12-08, session 12): Al-Mizan filled Maryam — surah 19
ingested from eshia book 12016 vol 14 pp.5–117 (head «سورة مريم مكية وهي ثمان
وتسعون آية» verified at the top of p.5; the Taha head at p.118 pins the end;
span located by content walk after the stride locator returned a documented
cross-quote false positive at vol 13 p.190). `list_coverage` now reports
**al-mizan 98/98 for surah 19 — the largest single-surah Al-Mizan fill to date**
(92 bracketed-anchored + 6 honest merged flags; al_mizan is gapless on this
surah so verses_without_unit omits the key). Surah-19 asserts added: qummi 89
with the honest gap [32,33,35-38,58,63,64] asserted as deepEqual, ayyashi 0
(all 98 = work-scope gap, print ends at surah 18). New extraction lesson recorded
in the dataset SPANS[19]: the degenerate NEXT_OPENER cut for 20:1 (single word
'طه') fired on a Dahr 76:22 cross-quote «شراباً طهوراً» — removed in favor of
structural span-end enforcement (Fatihah precedent). 9/9 tests PASS.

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
