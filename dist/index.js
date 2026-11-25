#!/usr/bin/env node
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { CallToolRequestSchema, ListToolsRequestSchema, } from "@modelcontextprotocol/sdk/types.js";
import * as fs from "node:fs";
import * as path from "node:path";
const HF_BASE_URL = process.env.QURAN_MD_BASE_URL ||
    "https://huggingface.co/datasets/bravesigma/quran-md-data/resolve/main";
const LOCAL_DATA_DIR = process.env.QURAN_MD_LOCAL_DIR || "";
async function fetchDataFile(relPath) {
    if (LOCAL_DATA_DIR) {
        const localPath = path.join(LOCAL_DATA_DIR, relPath);
        if (fs.existsSync(localPath)) {
            return fs.readFileSync(localPath, "utf-8");
        }
    }
    const url = `${HF_BASE_URL}/${relPath}`;
    const res = await fetch(url);
    if (!res.ok) {
        throw new Error(`Failed to fetch ${relPath} from ${url} (${res.status})`);
    }
    return await res.text();
}
function pad3(n) {
    return String(n).padStart(3, "0");
}
async function getVerseJson(surah, ayah) {
    const relPath = `raw/${pad3(surah)}-${pad3(ayah)}.json`;
    const text = await fetchDataFile(relPath);
    return JSON.parse(text);
}
async function startMcpServer() {
    const server = new Server({ name: "quran-md", version: "0.1.0" }, { capabilities: { tools: {} } });
    server.setRequestHandler(ListToolsRequestSchema, async () => ({
        tools: [
            {
                name: "get_manifest",
                description: "Returns the root quran.md anti-bias grounding instructions and methodology.",
                inputSchema: { type: "object", properties: {} },
            },
            {
                name: "get_verse",
                description: "Fetch canonical Quranic verse analysis (Arabic roots, Sunni & Shia tafsirs/hadiths, Isnad/Matn audit).",
                inputSchema: {
                    type: "object",
                    properties: {
                        surah: { type: "number", description: "Surah number (1-114)" },
                        ayah: { type: "number", description: "Ayah number" },
                    },
                    required: ["surah", "ayah"],
                },
            },
            {
                name: "compare_traditions",
                description: "Compare Sunni and Shia canonical perspectives alongside the Isnad (chain) and Matn (logic) audit for a verse.",
                inputSchema: {
                    type: "object",
                    properties: {
                        surah: { type: "number", description: "Surah number (1-114)" },
                        ayah: { type: "number", description: "Ayah number" },
                    },
                    required: ["surah", "ayah"],
                },
            },
        ],
    }));
    server.setRequestHandler(CallToolRequestSchema, async (request) => {
        const { name, arguments: args } = request.params;
        try {
            if (name === "get_manifest") {
                const md = await fetchDataFile("quran.md");
                return { content: [{ type: "text", text: md }] };
            }
            if (name === "get_verse") {
                const surah = Number(args?.surah);
                const ayah = Number(args?.ayah);
                const data = await getVerseJson(surah, ayah);
                return {
                    content: [{ type: "text", text: JSON.stringify(data, null, 2) }],
                };
            }
            if (name === "compare_traditions") {
                const surah = Number(args?.surah);
                const ayah = Number(args?.ayah);
                const data = await getVerseJson(surah, ayah);
                const comparison = {
                    verse: data.verse_key,
                    arabic_text: data.arabic_text,
                    roots: data.roots,
                    sunni: data.sunni_perspectives,
                    shia: data.shia_perspectives,
                    isnad_matn_audit: data.isnad_matn_audit,
                };
                return {
                    content: [
                        { type: "text", text: JSON.stringify(comparison, null, 2) },
                    ],
                };
            }
            throw new Error(`Unknown tool: ${name}`);
        }
        catch (err) {
            return {
                content: [{ type: "text", text: `Error: ${err.message}` }],
                isError: true,
            };
        }
    });
    const transport = new StdioServerTransport();
    await server.connect(transport);
}
async function main() {
    const args = process.argv.slice(2);
    const cmd = args[0];
    if (cmd === "mcp") {
        await startMcpServer();
        return;
    }
    if (cmd === "init") {
        const md = await fetchDataFile("quran.md");
        fs.writeFileSync("quran.md", md, "utf-8");
        console.log("Created quran.md in current directory.");
        return;
    }
    if (cmd && cmd.includes(":")) {
        const [s, a] = cmd.split(":").map(Number);
        const data = await getVerseJson(s, a);
        console.log(JSON.stringify(data, null, 2));
        return;
    }
    console.log(`quran-md v0.1.0
Usage:
  npx quran-md mcp          Start MCP server (for Claude, Cursor, Windsurf, etc.)
  npx quran-md init         Download root quran.md manifest into current folder
  npx quran-md <surah:ayah> Fetch canonical JSON for a verse (e.g. 6:74)`);
}
main().catch((err) => {
    console.error(err);
    process.exit(1);
});
