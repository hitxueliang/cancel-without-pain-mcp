import { loadCancelIndex } from './data.js';

export const TOOLS = [
  {
    name: 'search_cancel_routes',
    description:
      'Search verified direct subscription cancellation portals, difficulty notes, step-by-step instructions, and negotiation scripts across streaming, software, app stores, telecom, and finance.',
    inputSchema: {
      type: 'object',
      properties: {
        query: {
          type: 'string',
          description: 'Brand name, keyword, or category (e.g., "youtube", "adobe", "rocket", "verizon", "google play")',
        },
        limit: {
          type: 'number',
          description: 'Maximum results to return (default 5, max 20)',
        },
      },
      required: ['query'],
    },
  },
  {
    name: 'check_2027_price_hikes',
    description:
      'List recent 2026-2027 subscription & telecom price hikes (such as YouTube TV $89.99/mo and Verizon Jan 7, 2027 retired plan increases) with mitigation actions.',
    inputSchema: {
      type: 'object',
      properties: {
        brand: {
          type: 'string',
          description: 'Optional brand filter (e.g., "verizon", "youtube")',
        },
      },
    },
  },
  {
    name: 'check_subscription_rights',
    description:
      'Compare statutory subscription refund and recurring bank stop-payment rules (UK Jan 1 2027 DMCC 14-day cooling-off / FCA CPA vs US Regulation E & state ARLs vs EU 14-day withdrawal) and output a ready-to-send dispute notice.',
    inputSchema: {
      type: 'object',
      properties: {
        jurisdiction: {
          type: 'string',
          enum: ['UK', 'US', 'EU'],
          description: 'Consumer jurisdiction: UK, US, or EU',
        },
        merchant: {
          type: 'string',
          description: 'Merchant name for the draft stop-payment or refund notice',
        },
        contractAgeDays: {
          type: 'number',
          description: 'Days since subscription started, converted from trial, or renewed annually (optional)',
        },
      },
      required: ['jurisdiction'],
    },
  },
  {
    name: 'get_zero_oauth_inbox_queries',
    description:
      'Generate safe, copyable email search queries for Gmail, Outlook, Yahoo, or Apple Mail to locate silent price hikes, expiring free trials, and hidden App Store / PayPal recurring charges without granting OAuth permissions.',
    inputSchema: {
      type: 'object',
      properties: {
        provider: {
          type: 'string',
          enum: ['gmail', 'outlook', 'yahoo', 'apple'],
          description: 'Email client syntax to generate (default: gmail)',
        },
      },
    },
  },
];

export async function callTool(name, args = {}, opts = {}) {
  const index = await loadCancelIndex(opts);

  if (name === 'search_cancel_routes') {
    const q = String(args.query || '').trim().toLowerCase();
    const limit = Math.max(1, Math.min(20, Number(args.limit) || 5));
    const guides = index.cancelGuides || [];
    const matches = q
      ? guides.filter((g) =>
          `${g.name} ${g.slug} ${g.category} ${g.typicalPrice || ''} ${(g.steps || []).join(' ')}`
            .toLowerCase()
            .includes(q)
        )
      : guides;
    return {
      source: index.source || 'money.earnbutler.com',
      verifiedAt: index.verifiedAt || '2026-12-22',
      matchCount: matches.length,
      results: matches.slice(0, limit),
      directoryUrl: 'https://earnbutler.com/vip-blackbook',
    };
  }

  if (name === 'check_2027_price_hikes') {
    const brand = String(args.brand || '').trim().toLowerCase();
    const hikes = (index.priceHikes || []).filter((h) =>
      !brand || `${h.brand} ${h.category} ${h.effectiveDate}`.toLowerCase().includes(brand)
    );
    return {
      verifiedAt: index.verifiedAt || '2026-12-22',
      hikes,
      trackerUrl: 'https://money.earnbutler.com/tracker',
    };
  }

  if (name === 'check_subscription_rights') {
    const jur = String(args.jurisdiction || 'US').toUpperCase();
    const merchant = String(args.merchant || '[Merchant Name]').trim() || '[Merchant Name]';
    const age = Number.isFinite(Number(args.contractAgeDays)) ? Number(args.contractAgeDays) : 10;

    if (jur === 'UK') {
      const dmccWindow = age <= 14;
      return {
        jurisdiction: 'UK',
        rules: [
          'UK DMCC Act subscriptions regime (SI 2026/1275, effective Jan 1, 2027 for new contracts): straightforward online exit, advance reminder notices, and a 14-day cooling-off refund window on trial conversion or initial annual renewal.',
          'UK FCA Payment Services Regulations (Continuous Payment Authority / CPA): banks and card issuers must cancel recurring card payment authorities immediately upon customer instruction even on older contracts.',
        ],
        within14DayCoolingOff: dmccWindow,
        merchantTemplate: `Subject: Statutory Cancellation & Cooling-Off Notice (${merchant})\n\nUnder UK consumer subscription rules, I am exercising my right to cancel my subscription with ${merchant} immediately and revoke consent for future recurring debits. Please confirm cancellation in writing.`,
        bankStopOrder: `Under FCA Continuous Payment Authority (CPA) rules, I instruct my bank/card issuer to cancel all recurring payment authority for ${merchant} with immediate effect.`,
        checkerUrl: 'https://money.earnbutler.com/dmcc-vs-us',
      };
    }

    if (jur === 'EU') {
      return {
        jurisdiction: 'EU',
        rules: [
          'EU Consumer Rights Directive (2011/83/EU & Modernization Directive): 14-day right of withdrawal for online distance contracts and mandatory clear pre-contract renewal pricing.',
        ],
        merchantTemplate: `Subject: 14-Day Withdrawal / Subscription Cancellation (${merchant})\n\nPursuant to the EU Consumer Rights Directive, I hereby withdraw from / cancel my subscription contract with ${merchant} and revoke recurring payment authorization.`,
        bankStopOrder: `Under PSD2 / SEPA Direct Debit rules, please block further collections from ${merchant} and review any unauthorized recent debits.`,
        checkerUrl: 'https://money.earnbutler.com/dmcc-vs-us',
      };
    }

    return {
      jurisdiction: 'US',
      rules: [
        'Note: The federal FTC Click-to-Cancel rule was vacated by the Eighth Circuit in July 2025; strict affirmative-consent & online-cancel laws remain active at the state level (e.g., California ARL, New York, Illinois, Minnesota) and under ROSCA.',
        'Federal Regulation E (12 CFR § 1005.10(c)) gives every US bank customer the right to place a binding stop-payment order on preauthorized recurring electronic transfers.',
      ],
      merchantTemplate: `Subject: Cancellation & Revocation of Autopay Authorization (${merchant})\n\nPlease cancel my ${merchant} subscription immediately, stop all recurring billing, and send written confirmation. If any unauthorized charges occur after today, I will exercise my bank dispute rights under Regulation E.`,
      bankStopOrder: `Pursuant to Federal Regulation E (12 CFR § 1005.10(c)), I hereby revoke authorization for preauthorized recurring electronic transfers from ${merchant} and request an immediate stop-payment order.`,
      checkerUrl: 'https://money.earnbutler.com/dmcc-vs-us',
    };
  }

  if (name === 'get_zero_oauth_inbox_queries') {
    const p = ['gmail', 'outlook', 'yahoo', 'apple'].includes(args.provider) ? args.provider : 'gmail';
    const silentHike =
      p === 'gmail'
        ? '("price increase" OR "rate change" OR "monthly rate" OR "updating our pricing") (subscription OR plan) newer_than:8m'
        : '("price increase" OR "rate change" OR "updating our pricing") AND (subscription OR plan)';
    const trialEnds =
      p === 'gmail'
        ? '("free trial" OR "trial ends" OR "will automatically renew") ("cancel anytime" OR "manage subscription") newer_than:10m'
        : '("free trial" OR "trial ends" OR "will automatically renew")';
    const appTokens =
      p === 'gmail'
        ? '(from:no_reply@email.apple.com OR from:googleplay-noreply@google.com OR from:service@paypal.com) (subscription OR "automatic payment") newer_than:12m'
        : '("apple.com" OR "google.com" OR "paypal.com") AND (subscription OR "automatic payment")';

    return {
      provider: p,
      zeroOauth: true,
      queries: [
        { category: 'silent-hikes', query: silentHike },
        { category: 'trial-traps', query: trialEnds },
        { category: 'app-store-paypal-tokens', query: appTokens },
      ],
      interactiveWebTool: 'https://money.earnbutler.com/inbox-xray',
    };
  }

  throw new Error(`Unknown tool: ${name}`);
}

export async function handleJsonRpc(msg, opts = {}) {
  if (!msg || typeof msg !== 'object') return null;
  const { id, method, params } = msg;

  // Notifications without an id do not expect a response
  if (method === 'notifications/initialized' || id === undefined) {
    return null;
  }

  try {
    if (method === 'initialize') {
      return {
        jsonrpc: '2.0',
        id,
        result: {
          protocolVersion: '2024-11-05',
          capabilities: { tools: {} },
          serverInfo: {
            name: 'cancel-without-pain-mcp',
            version: '1.0.0',
          },
        },
      };
    }

    if (method === 'ping') {
      return { jsonrpc: '2.0', id, result: {} };
    }

    if (method === 'tools/list') {
      return { jsonrpc: '2.0', id, result: { tools: TOOLS } };
    }

    if (method === 'tools/call') {
      const toolName = params?.name;
      const toolArgs = params?.arguments || {};
      const data = await callTool(toolName, toolArgs, opts);
      return {
        jsonrpc: '2.0',
        id,
        result: {
          content: [{ type: 'text', text: JSON.stringify(data, null, 2) }],
          structuredContent: data,
        },
      };
    }

    return {
      jsonrpc: '2.0',
      id,
      error: { code: -32601, message: `Method not found: ${method}` },
    };
  } catch (err) {
    return {
      jsonrpc: '2.0',
      id,
      error: { code: -32603, message: err?.message || 'Internal error' },
    };
  }
}
