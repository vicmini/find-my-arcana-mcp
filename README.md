# Find My Arcana MCP Server

Official Model Context Protocol (MCP) server for [Find My Arcana](https://findmyarcana.com).

Give Claude, Cursor, Windsurf, or any MCP-compatible AI agent a deterministic [arcana calculator](https://findmyarcana.com) to [find your arcana](https://findmyarcana.com) birth card, calculate your [yearly arcana](https://findmyarcana.com/yearly-arcana), check compatibility, and generate a 32-number [arcana chart](https://findmyarcana.com/arcana-chart) — with zero external dependencies and 100% local math.

## Why use an MCP server for arcana calculations?

LLMs frequently make digit-addition errors when reducing dates of birth, computing 3-card karmic tails, or filling out a 32-number destiny matrix star. This MCP server runs the exact same deterministic formulas used on [Find My Arcana](https://findmyarcana.com) locally over stdio, so every card number and score is reproducible.

## Tools Included

| Tool | What it calculates | Interactive web version |
|---|---|---|
| `calculate_birth_arcana` | Major Arcana birth card (1–22), step-by-step digit sum, keywords, and daily prompt | [Arcana Calculator](https://findmyarcana.com) |
| `calculate_yearly_arcana` | Yearly tarot card for 2027 (or any year 1900–2099) from birth month & day | [2027 Arcana Calculator](https://findmyarcana.com/yearly-arcana) |
| `calculate_arcana_compatibility` | Match score (total, attraction, talking, staying) and the card two people make together | [Arcana Compatibility Calculator](https://findmyarcana.com/compatibility) |
| `calculate_karmic_tail` | Three-card karmic tail code (e.g. `18-9-9`) and repeating pattern summary | [Karmic Tail Calculator](https://findmyarcana.com/karmic-tail-calculator) |
| `calculate_arcana_chart` | All 32 numbers of a destiny matrix star (center, day/month/year/sum, love line, money line, karmic tail) | [Arcana Chart](https://findmyarcana.com/arcana-chart) |

## Quick Start

Requires Node.js 18+. Runs completely locally with no API keys or network requests.

### Claude Desktop / Cursor / Windsurf

Add this to your MCP config file (e.g. `claude_desktop_config.json` or `.cursor/mcp.json`):

```json
{
  "mcpServers": {
    "find-my-arcana": {
      "command": "npx",
      "args": ["-y", "find-my-arcana-mcp"]
    }
  }
}
```

### Claude Code

```bash
claude mcp add find-my-arcana -- npx -y find-my-arcana-mcp
```

### Run from source

```bash
git clone https://github.com/vicmini/find-my-arcana-mcp.git
cd find-my-arcana-mcp
npm test
npm start
```

## Example Prompts

- *"What is my arcana number if I was born on July 24, 1995?"*
- *"Calculate my 2027 yearly arcana for March 14."*
- *"Check arcana compatibility between 1995-07-24 and 1998-06-12."*
- *"Find the karmic tail and full 32-number arcana chart for 1990-11-08."*

## Calculation Method

- **Deck & numbering**: Rider-Waite Major Arcana where **8 = Strength**, **11 = Justice**, and **22 = The Fool**.
- **Birth card**: Add every individual digit of `DDMMYYYY`. If the total exceeds 22, add its digits once more.
- **Privacy**: 100% local stdio execution. Birth dates are never sent to any remote server.
- **Disclaimer**: Built for fun and self-reflection only — not predictions, medical, legal, or financial advice.

## Related

- **Glama MCP Directory**: Browse tools, quality score, and test online with MCP Inspector on [Glama](https://glama.ai/mcp/servers/vicmini/find-my-arcana-mcp).
- **Full readings & interactive charts**: Visit [Find My Arcana](https://findmyarcana.com) for full 5-part card readings, interactive star diagrams, and 12-month breakdowns.
- **Agent Skill**: Looking for a lightweight `SKILL.md` workflow without running an MCP server? See [find-my-arcana-skill](https://github.com/vicmini/find-my-arcana-skill).

## License

MIT
