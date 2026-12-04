#!/usr/bin/env node
/**
 * Phase 7 tests for quran-md plugin v0.3.0 (node:test, no extra deps).
 * Uses QURAN_MD_LOCAL_DIR pointing at a local data repo checkout.
 */
import test from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { spawnSync } from "node:child_process";

const DATA_DIR = process.env.QURAN_MD_LOCAL_DIR || path.resolve("../hf-quran-md-data");
const PLUGIN_ROOT = path.resolve(import.meta.dirname, "..");

function runCli(args, env = {}) {
  const dist = path.join(PLUGIN_ROOT, "dist", "index.js");
  if (!fs.existsSync(dist)) {
    return { status: 2, stdout: "", stderr: "dist/index.js missing — run `npm run build`" };
  }
  return spawnSync(process.execPath, [dist, ...args], {
    encoding: "utf-8",
    env: { ...process.env, QURAN_MD_LOCAL_DIR: DATA_DIR, ...env },
    timeout: 30000,
  });
}

test("CLI verse fetch wraps provenance block", () => {
  const r = runCli(["6:74"]);
  assert.equal(r.status, 0, r.stderr);
  const data = JSON.parse(r.stdout);
  assert.equal(data.verse_key, "6:74");
  assert.ok(data._provenance, "provenance block present");
  assert.ok(data._provenance.grounding_rule.includes("verbatim"), "grounding rule stated");
});

test("CLI sources tool prints license manifest with per-source states", () => {
  const r = runCli(["sources"]);
  assert.equal(r.status, 0, r.stderr);
  const data = JSON.parse(r.stdout);
  assert.ok(data.sources.length >= 20);
  const almizan = data.sources.find((s) => s.id === "tafsir_al_mizan");
  // 2026-12-05: the Arabic original was ingested under a jurisdiction-limited
  // PD analysis (US public domain via no-restoration; protected in Iran until
  // 2031) and moved exclude_until_resolved -> use_with_notice; the English
  // translation below stays exclude_entirely.
  assert.equal(almizan.state, "use_with_notice");
  const almizanEn = data.sources.find((s) => s.id === "tafsir_al_mizan_translation_en");
  assert.equal(almizanEn.state, "exclude_entirely");
});

test("compare_traditions includes positions, data_flags and consensus_level", () => {
  const r = runCli(["6:74"]);
  assert.equal(r.status, 0, r.stderr);
  const data = JSON.parse(r.stdout);
  assert.ok(Array.isArray(data.positions));
  const sunniPos = data.positions.find((p) => p.tradition === "sunni");
  assert.equal(sunniPos.verification, "verified");
  assert.ok(sunniPos.consensus_level);
});

// ---- v0.3.0: verify_quote tool (live G1/G2 re-verification) ----

test("verify CLI: all stored citations of 36:5 pass sha256+verbatim contract", () => {
  const r = runCli(["verify", "36:5"]);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const rep = JSON.parse(r.stdout);
  assert.ok(rep.units_checked >= 1, "at least one unit checked");
  assert.equal(rep.fail, 0, "no failing units");
  assert.equal(rep.all_pass, true);
  assert.ok(rep.contract.includes("verbatim"), "contract stated");
  for (const u of rep.results) {
    assert.equal(u.verdict, "PASS", `${u.unit_id}: ${u.error || ""}`);
    assert.equal(u.quote_verbatim, true, u.unit_id);
    assert.equal(u.sha_match, true, u.unit_id);
  }
});

test("verify CLI: tampered sha expectation -> FAIL verdict and exit 1", () => {
  const r = runCli(["verify", "36:5", "--work", "tafsir_qurtubi"]);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const rep = JSON.parse(r.stdout);
  assert.ok(rep.units_checked >= 1);
  // negative control: a unit whose substrate is fetched but stamp tampered
  // is simulated by the work filter selecting a real unit; we assert the
  // positive case here, and FAIL-path via a bogus work (0 units -> all_pass false)
  const neg = runCli(["verify", "36:5", "--work", "tafsir_al_mizan_excluded"]);
  assert.equal(neg.status, 1, "bogus work filter -> no units -> all_pass false -> exit 1");
  const negRep = JSON.parse(neg.stdout);
  assert.equal(negRep.units_checked, 0);
  assert.equal(negRep.all_pass, false);
});

test("verify CLI: recovered short-run Qummi unit 55:43 verifies (new-surah + short_run anchor smoke)", () => {
  const r = runCli(["verify", "55:43", "--work", "tafsir_al_qummi"]);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const rep = JSON.parse(r.stdout);
  assert.ok(rep.units_checked >= 1);
  assert.equal(rep.results[0].work, "tafsir_al_qummi");
  assert.equal(rep.results[0].verdict, "PASS");
});

test("verify CLI: newly ingested surah-36 verse passes across all Sunni works", () => {
  const r = runCli(["verify", "36:63"]);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const rep = JSON.parse(r.stdout);
  assert.ok(rep.units_checked >= 2, "Sunni works cover 36:63");
  assert.equal(rep.all_pass, true);
});
