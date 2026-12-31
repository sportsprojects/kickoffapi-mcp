<p align="center">
  <a href="https://kickoffapi.com">
    <img src="https://raw.githubusercontent.com/sportsprojects/kickoffapi-mcp/main/assets/kickoffapi-logo.png" alt="KickoffAPI" width="320" />
  </a>
</p>

# KickoffAPI MCP Server

[![sportsprojects/kickoffapi-mcp MCP server](https://glama.ai/mcp/servers/sportsprojects/kickoffapi-mcp/badges/score.svg)](https://glama.ai/mcp/servers/sportsprojects/kickoffapi-mcp)
[![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-sportsprojects-kickoffapi-mcp-4fca67da/badge.svg)](https://www.tensorblock.co/mcp/servers/github-sportsprojects-kickoffapi-mcp-4fca67da)


Official Model Context Protocol (MCP) server for [KickoffAPI](https://kickoffapi.com) — real-time football scores, **1,245+ leagues across 171 countries**, **1872–2027 historical archives**, standings, lineups, odds, player stats, and xG/Dixon-Coles projections for AI agents, Claude Desktop, Cursor, Claude Code, and any MCP client.

We built KickoffAPI with flat-rate tiers and all 1,245+ leagues unlocked on every plan — no per-league upsells, and a free tier with **100 calls/day** (no credit card required).

- **npm package (stdio):** [`@kickoffapi/mcp`](https://www.npmjs.com/package/@kickoffapi/mcp) (`@kickoffapi/mcp@1.0.1`)
- **Hosted remote endpoint (SSE):** `https://api.kickoffapi.com/mcp/sse`
- **Auth:** `x-api-key` header or `KICKOFFAPI_KEY` env var — [get a free key](https://kickoffapi.com/pricing.html)

## Option 1: Quickstart via npm (stdio — recommended)

Use `npx -y @kickoffapi/mcp` with Claude Desktop, Cursor, or Claude Code:

```json
{
  "mcpServers": {
    "kickoffapi": {
      "command": "npx",
      "args": ["-y", "@kickoffapi/mcp"],
      "env": {
        "KICKOFFAPI_KEY": "YOUR_KICKOFFAPI_KEY"
      }
    }
  }
}
```

## Option 2: Hosted SSE remote

Connect directly to our hosted SSE endpoint with no local runtime required:

```json
{
  "mcpServers": {
    "kickoffapi": {
      "url": "https://api.kickoffapi.com/mcp/sse",
      "headers": {
        "x-api-key": "YOUR_KICKOFFAPI_KEY"
      }
    }
  }
}
```

## Tools

| Tool | Description |
|---|---|
| `get_live_scores` | All currently live matches with real-time scores, minute, status and events. Optional league filter. |
| `get_fixtures` | Fixtures, schedules and 1872–2027 historical results — filter by league, team, season, date range or status. |
| `get_fixture_details` | Lineups, goals, cards, substitutions and match statistics for one fixture. |
| `get_standings` | League standings tables. |
| `get_projections` | KickoffAPI xG/Dixon-Coles match projections. |
| `get_team_stats` | Team-level statistics. |
| `get_player_stats` | Player-level statistics. |
| `get_odds` | Pre-match odds. |
| `search_teams_and_leagues` | Resolve team and league IDs for the other tools. |
| `get_season_sim` | Season simulation. |

## Python example (SSE)

```python
# pip install mcp
import asyncio
from mcp import ClientSession
from mcp.client.sse import sse_client

async def main():
    async with sse_client(
        "https://api.kickoffapi.com/mcp/sse",
        headers={"x-api-key": "YOUR_KICKOFFAPI_KEY"},
    ) as (read, write):
        async with ClientSession(read, write) as session:
            await session.initialize()
            tools = await session.list_tools()
            print([t.name for t in tools.tools])
            result = await session.call_tool("get_live_scores", {})
            print(result.content)

asyncio.run(main())
```

## SDKs & Widgets

- **JavaScript / TypeScript SDK:** `npm i @kickoffapi/sdk` ([npm](https://www.npmjs.com/package/@kickoffapi/sdk))
- **Python SDK:** `pip install kickoffapi` ([PyPI](https://pypi.org/project/kickoffapi/))
- **React Widgets:** `npm i @kickoffapi/widgets-react` ([npm](https://www.npmjs.com/package/@kickoffapi/widgets-react))
- **Vue Widgets:** `npm i @kickoffapi/widgets-vue` ([npm](https://www.npmjs.com/package/@kickoffapi/widgets-vue))

## Try online on Glama

Browse our tools, check the live quality score, and test the server online with [MCP Inspector](https://glama.ai/mcp/inspector) on our [Glama MCP server listing](https://glama.ai/mcp/servers/sportsprojects/kickoffapi-mcp).

## Registry metadata

[`server.json`](server.json) follows the official MCP Registry schema (`io.github.sportsprojects/kickoffapi-mcp`). Domain ownership is proven via the well-known record at [kickoffapi.com/.well-known/mcp-registry-auth](https://kickoffapi.com/.well-known/mcp-registry-auth). [`smithery.yaml`](smithery.yaml) provides remote SSE configuration for Smithery.

## Links

- Website: https://kickoffapi.com/
- API docs: https://docs.kickoffapi.com/
- MCP reference guide: https://docs.kickoffapi.com/mcp.html
- OpenAPI v2 spec: https://kickoffapi.com/openapi-v2.yaml
- Pricing (free tier, 100 calls/day): https://kickoffapi.com/pricing.html
- System status: https://status.kickoffapi.com/
