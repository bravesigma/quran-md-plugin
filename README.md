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
npx quran-md init     # Download root quran.md manifest
npx quran-md 6:74     # Fetch canonical JSON for Surah 6, Ayah 74
```
