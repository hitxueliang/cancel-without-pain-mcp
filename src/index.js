#!/usr/bin/env node
import readline from 'node:readline';
import { handleJsonRpc } from './mcp.js';

if (process.argv.includes('--self-test')) {
  const init = await handleJsonRpc({ jsonrpc: '2.0', id: 1, method: 'initialize', params: {} }, { forceFallback: true });
  const list = await handleJsonRpc({ jsonrpc: '2.0', id: 2, method: 'tools/list', params: {} }, { forceFallback: true });
  const call = await handleJsonRpc(
    { jsonrpc: '2.0', id: 3, method: 'tools/call', params: { name: 'search_cancel_routes', arguments: { query: 'youtube' } } },
    { forceFallback: true }
  );
  console.log(JSON.stringify({ ok: Boolean(init?.result && list?.result?.tools?.length === 4 && call?.result) }));
  process.exit(0);
}

const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });

rl.on('line', async (line) => {
  const trimmed = line.trim();
  if (!trimmed) return;
  let parsed;
  try {
    parsed = JSON.parse(trimmed);
  } catch {
    process.stdout.write(
      JSON.stringify({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } }) + '\n'
    );
    return;
  }
  const resp = await handleJsonRpc(parsed);
  if (resp) {
    process.stdout.write(JSON.stringify(resp) + '\n');
  }
});
