export const REMOTE_INDEX_URL =
  process.env.CANCEL_INDEX_URL || 'https://money.earnbutler.com/cancel-index.json';

export const FALLBACK_INDEX = {
  verifiedAt: '2026-12-22',
  source: 'local-fallback',
  cancelGuides: [
    {
      slug: 'youtube-tv',
      type: 'cancel',
      name: 'YouTube TV ($89.99/mo Hike)',
      category: 'Live TV & Streaming',
      typicalPrice: '$89.99/mo ($1,080+/yr starting Jan 2027)',
      difficulty: 'Easy online (avoid cancelling inside iOS app)',
      directCancelUrl: 'https://tv.youtube.com/settings/subscriptions',
      guideUrl: 'https://money.earnbutler.com/cancel/youtube-tv',
      steps: [
        'Open tv.youtube.com/settings/subscriptions in a browser.',
        'Select Manage next to Base Plan ($89.99/mo) to inspect untouched genre bundles or choose Pause membership to keep cloud DVR intact.',
      ],
      script: 'I am downgrading/pausing my $89.99/mo Base Plan before the January 2027 cycle.',
    },
    {
      slug: 'adobe-creative-cloud',
      type: 'cancel',
      name: 'Adobe Creative Cloud',
      category: 'Creative Software',
      typicalPrice: '$22.99–$69.99/mo',
      difficulty: 'Medium (watch early-termination fee prompts)',
      directCancelUrl: 'https://account.adobe.com/plans',
      guideUrl: 'https://money.earnbutler.com/cancel/adobe-creative-cloud',
      steps: [
        'Visit account.adobe.com/plans -> Manage plan -> Cancel your plan.',
        'Inside the 14-day window you receive a full refund; if prompted for an ETF after 14 days, check plan-switch adjustment inside the same flow.',
      ],
      script: 'Please cancel my Creative Cloud plan immediately and confirm waiver/written cancellation number.',
    },
    {
      slug: 'rocket-money',
      type: 'cancel',
      name: 'Rocket Money (Truebill)',
      category: 'Finance & Budgeting App',
      typicalPrice: '$3–$12/mo + 35–60% negotiation fee',
      difficulty: 'High friction (up to 15-screen cancel flow reported in FTC settlement)',
      directCancelUrl: 'https://app.rocketmoney.com/settings',
      guideUrl: 'https://money.earnbutler.com/rocket-money-settlement',
      steps: [
        'Open Rocket Money Settings -> Subscription -> Cancel and screenshot confirmation.',
        'Revoke connected bank/Plaid access inside your bank security settings, then keep a Reg E stop-payment notice ready if debits continue.',
      ],
      script: 'Please cancel my Rocket Money Premium subscription and confirm no recurring ACH debits remain.',
    },
    {
      slug: 'google-play',
      type: 'cancel',
      name: 'Google Play Subscriptions',
      category: 'App Stores',
      typicalPrice: 'Varies by app',
      difficulty: 'Easy (uninstalling the app does NOT cancel billing)',
      directCancelUrl: 'https://play.google.com/store/account/subscriptions',
      guideUrl: 'https://money.earnbutler.com/cancel/google-play',
      steps: [
        'Sign in at play.google.com/store/account/subscriptions using the billed Google account.',
        'Select the subscription -> Manage -> Cancel subscription.',
      ],
      script: 'Cancelling app subscription directly through Google Play Billing.',
    },
    {
      slug: 'verizon-2027-hike',
      type: 'lower',
      name: 'Verizon Wireless (Jan 7, 2027 Retired Plan Hike)',
      category: 'Mobile & Telecom',
      typicalPrice: '+$5/line (Get/Play/Do More) or +$1/line older plans',
      difficulty: 'Easy via Number Transfer PIN retention flow',
      directCancelUrl: 'https://www.verizon.com/digital/nsa/secure/ui/ngd/myplan',
      guideUrl: 'https://money.earnbutler.com/lower-bill/verizon-2027-hike',
      steps: [
        'Keep 1 legacy line only if Disney+/Apple perks exceed $5/mo; move extra lines off retired plans before Jan 7, 2027.',
        'Generate a Number Transfer PIN in Account Settings to inspect automatic $10/line loyalty offers.',
      ],
      script: 'Before the Jan 7 rate increase takes effect, please check loyalty credits or migrate inactive perk lines.',
    },
    {
      slug: 'apple-subscriptions',
      type: 'cancel',
      name: 'Apple App Store / iCloud Subscriptions',
      category: 'App Stores',
      typicalPrice: 'Varies by app',
      difficulty: 'Easy via reportaproblem.apple.com',
      directCancelUrl: 'https://reportaproblem.apple.com/',
      guideUrl: 'https://earnbutler.com/vip-blackbook',
      steps: [
        'Open Settings -> Apple ID -> Subscriptions or reportaproblem.apple.com.',
        'Select Request a refund -> "Did not mean to renew" within 48h of accidental renewal.',
      ],
      script: 'Requesting accidental-renewal reversal under Apple billing review.',
    },
  ],
  priceHikes: [
    {
      brand: 'YouTube TV',
      category: 'Live TV',
      oldPrice: '$82.99/mo',
      newPrice: '$89.99/mo',
      delta: '+$84/yr',
      effectiveDate: '2026-12 / Jan 2027 cycle',
      difficulty: 'Easy online',
      actionUrl: 'https://money.earnbutler.com/cancel/youtube-tv',
    },
    {
      brand: 'Verizon Retired Unlimited Plans',
      category: 'Mobile',
      oldPrice: 'Base rate',
      newPrice: '+$5/line (5G Get/Play More, One) / +$1/line older',
      delta: '+$60–$240/yr family',
      effectiveDate: '2027-01-07',
      difficulty: 'Transfer PIN trick',
      actionUrl: 'https://money.earnbutler.com/lower-bill/verizon-2027-hike',
    },
  ],
};

let cache = { ts: 0, data: FALLBACK_INDEX };

export async function loadCancelIndex({ forceFallback = false } = {}) {
  if (forceFallback || process.env.CANCEL_MCP_OFFLINE === 'true') {
    return FALLBACK_INDEX;
  }
  const now = Date.now();
  if (now - cache.ts < 5 * 60 * 1000 && cache.data) {
    return cache.data;
  }
  try {
    const res = await fetch(REMOTE_INDEX_URL, {
      headers: { accept: 'application/json' },
      signal: AbortSignal.timeout(3000),
    });
    if (res.ok) {
      const json = await res.json();
      if (json && Array.isArray(json.cancelGuides) && json.cancelGuides.length > 0) {
        cache = { ts: now, data: json };
        return json;
      }
    }
  } catch {
    // Silent resilience: return verified bundled fallback dataset when offline or timed out
  }
  return cache.data || FALLBACK_INDEX;
}
