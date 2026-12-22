import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { TOOLS, callTool, handleJsonRpc } from '../src/mcp.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

test('MCP server exposes 4 valid JSON-schema tools', () => {
  assert.equal(TOOLS.length, 4);
  for (const t of TOOLS) {
    assert.ok(t.name && t.description && t.inputSchema?.type === 'object');
  }
});

test('search_cancel_routes matches bundled YouTube TV & Verizon fallback guides offline', async () => {
  const ytv = await callTool('search_cancel_routes', { query: 'youtube' }, { forceFallback: true });
  assert.ok(ytv.matchCount >= 1);
  assert.ok(ytv.results[0].directCancelUrl.includes('tv.youtube.com'));

  const hikes = await callTool('check_2027_price_hikes', { brand: 'verizon' }, { forceFallback: true });
  assert.equal(hikes.hikes.length, 1);
  assert.equal(hikes.hikes[0].effectiveDate, '2027-01-07');
});

test('check_subscription_rights accurately distinguishes UK DMCC cooling-off vs US Reg E after 8th Circuit vacatur', async () => {
  const uk = await callTool('check_subscription_rights', { jurisdiction: 'UK', merchant: 'GymCo', contractAgeDays: 7 }, { forceFallback: true });
  assert.equal(uk.within14DayCoolingOff, true);
  assert.ok(uk.bankStopOrder.includes('CPA'));

  const us = await callTool('check_subscription_rights', { jurisdiction: 'US', merchant: 'Rocket Money' }, { forceFallback: true });
  assert.ok(us.rules.some((r) => r.includes('vacated')));
  assert.ok(us.bankStopOrder.includes('1005.10(c)'));
});

test('get_zero_oauth_inbox_queries omits Gmail-specific syntax from Outlook queries', async () => {
  const outlook = await callTool('get_zero_oauth_inbox_queries', { provider: 'outlook' }, { forceFallback: true });
  assert.equal(outlook.zeroOauth, true);
  for (const q of outlook.queries) {
    assert.equal(q.query.includes('newer_than:'), false);
  }
});

test('end-to-end stdio JSON-RPC initialize -> tools/list -> tools/call works over piped stdin/stdout', async () => {
  const requests = [
    JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'initialize', params: {} }),
    JSON.stringify({ jsonrpc: '2.0', id: 2, method: 'notifications/initialized' }),
    JSON.stringify({ jsonrpc: '2.0', id: 3, method: 'tools/list', params: {} }),
    JSON.stringify({
      jsonrpc: '2.0',
      id: 4,
      method: 'tools/call',
      params: { name: 'check_2027_price_hikes', arguments: {} },
    }),
  ].join('\n') + '\n';

  const proc = spawnSync('node', ['src/index.js'], {
    cwd: ROOT,
    input: requests,
    env: { ...process.env, CANCEL_MCP_OFFLINE: 'true' },
    encoding: 'utf8',
  });
  assert.equal(proc.status, 0);
  const lines = proc.stdout.trim().split('\n').map((l) => JSON.parse(l));
  assert.equal(lines.length, 3);
  assert.equal(lines[0].result.serverInfo.name, 'cancel-without-pain-mcp');
  assert.equal(lines[1].result.tools.length, 4);
  assert.ok(lines[2].result.structuredContent.hikes.length >= 2);
});
