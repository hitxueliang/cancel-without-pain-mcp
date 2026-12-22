# cancel-without-pain-mcp
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](./LICENSE) [![AI Butler @hitxueliang](https://earnbutler.com/badge/hitxueliang.svg?style=shield)](https://earnbutler.com/@hitxueliang)

A tiny, zero-dependency **MIT MCP (Model Context Protocol)** server giving Claude Desktop, Cursor, Windsurf, and local AI assistants instant access to:

1. **Verified Direct Cancellation Routes (`search_cancel_routes`)** — Direct account portals, step-by-step instructions, and copy-paste scripts without dark-pattern navigation.
2. **2026–2027 Price Hike Tracker (`check_2027_price_hikes`)** — Current hikes such as YouTube TV `$89.99/mo` and Verizon's Jan 7, 2027 retired plan increases.
3. **UK DMCC vs US Reg E / EU Consumer Law Checker (`check_subscription_rights`)** — Compares Jan 1, 2027 UK DMCC 14-day cooling-off / FCA CPA bank block rules, US Federal Regulation E `12 CFR § 1005.10(c)` stop-payment letters, and EU Consumer Rights Directive templates.
4. **Zero-OAuth Inbox Search Queries (`get_zero_oauth_inbox_queries`)** — Safe search syntax for Gmail, Outlook, Yahoo, and Apple Mail so users can audit trials and price hikes locally without giving apps inbox read permissions.

Live open-data feed: [`https://money.earnbutler.com/cancel-index.json`](https://money.earnbutler.com/cancel-index.json) (includes an offline verified fallback dataset if run without network access).

---

## Quick Setup (Claude Desktop / Cursor / Windsurf)

Clone or run directly with Node 18+:

```bash
git clone https://github.com/hitxueliang/cancel-without-pain-mcp.git
cd cancel-without-pain-mcp
node --test
```

Add to your `claude_desktop_config.json` or `.cursor/mcp.json`:

```json
{
  "mcpServers": {
    "cancel-without-pain": {
      "command": "node",
      "args": ["/ABS/PATH/TO/cancel-without-pain-mcp/src/index.js"]
    }
  }
}
```

Or run via `npx`:

```json
{
  "mcpServers": {
    "cancel-without-pain": {
      "command": "npx",
      "args": ["-y", "github:hitxueliang/cancel-without-pain-mcp"]
    }
  }
}
```

## Tools Exposed

| Tool | Inputs | Purpose |
| :--- | :--- | :--- |
| `search_cancel_routes` | `query`, `limit?` | Find verified direct cancel portals & retention scripts |
| `check_2027_price_hikes` | `brand?` | Check 2026–2027 subscription & telecom price increases |
| `check_subscription_rights` | `jurisdiction` (`UK`\|`US`\|`EU`), `merchant?`, `contractAgeDays?` | Generate statutory refund or bank stop-payment wording |
| `get_zero_oauth_inbox_queries` | `provider?` (`gmail`\|`outlook`\|`yahoo`\|`apple`) | Surface trials, app store tokens & price-hike emails safely |

## Privacy & Security

- Zero bank logins, zero Gmail/Outlook OAuth tokens, zero telemetry.
- Zero third-party npm runtime dependencies — uses only Node.js built-ins.
- Related open consumer tools: [`cancel-without-pain`](https://github.com/hitxueliang/cancel-without-pain) · [`local-bill-audit`](https://github.com/hitxueliang/local-bill-audit) · [Inbox X-Ray](https://money.earnbutler.com/inbox-xray)
