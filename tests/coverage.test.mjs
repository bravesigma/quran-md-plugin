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

test("list_coverage reports 9 surahs + honest gaps + provenance", async () => {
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
    assert.equal(payload.verse_count, 300, "verse_count is 300");
    const surahs = Object.keys(payload.surahs);
    assert.deepEqual(surahs, ["1", "2", "6", "9", "14", "19", "55", "60", "67"], "9 surahs");
    const s55 = payload.surahs["55"];
    assert.equal(s55.name_en, "Ar-Rahman");
    assert.equal(s55.ayahs.length, 78);
    assert.equal(s55.units_per_work.tafsir_ibn_kathir_ar, 78);
    assert.equal(s55.units_per_work.tafsir_tabari, 75, "tabari 75 (3 upstream-404 verses)");
    assert.ok(s55.verses_without_unit.tafsir_al_qummi.length === 25, "qummi honest gap 25");
    assert.ok(Array.isArray(s55.known_upstream_gaps) && s55.known_upstream_gaps.length > 0, "upstream gap note present");
    assert.ok(payload._provenance, "provenance attached");
    assert.ok(payload.note.includes("honest gaps"), "gap semantics disclosed");
  } finally { child.kill(); }
});
