import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  calcBirthArcana,
  calcYearlyArcana,
  calcKarmicTail,
  calcCompatibility,
  calcArcanaChart,
} from '../src/engine.mjs';
import { CARDS, TAIL_LINES } from '../src/data.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const cliPath = path.join(__dirname, '..', 'bin', 'cli.mjs');

// 1. Deterministic math sanity checks
assert.equal(calcBirthArcana(12, 6, 1998).n, 9); // 1+2+0+6+1+9+9+8 = 36 -> 9 (The Hermit)
assert.equal(calcBirthArcana(6, 1, 1985).n, 3);  // 0+6+0+1+1+9+8+5 = 30 -> 3 (The Empress)
assert.equal(calcBirthArcana(30, 2, 1995), null);

const y2027 = calcYearlyArcana(24, 7, 2027);
assert.ok(y2027 && y2027.n >= 1 && y2027.n <= 22);
assert.ok(calcYearlyArcana(29, 2, 2027));

const tail = calcKarmicTail(24, 7, 1995);
assert.ok(tail && tail.cards.length === 3 && TAIL_LINES[tail.id]);

// 2. 32-number Arcana Chart consistency check
const chart = calcArcanaChart(24, 7, 1995);
assert.equal(Object.keys(chart.numbers).length, 32);
assert.deepEqual(chart.karmicTail, tail.cards);
assert.equal(chart.loveLine.length, 3);
assert.equal(chart.moneyLine.length, 3);

// 3. Compatibility matrix bounds check across all 484 pairs
for (let a = 1; a <= 22; a++) {
  for (let b = 1; b <= 22; b++) {
    const c = calcCompatibility(a, b);
    assert.ok(c && c.card >= 1 && c.card <= 22);
    assert.ok(c.total >= 50 && c.total <= 98);
  }
}

// 4. Data protection check: no full-reading sections leaked
const rawData = fs.readFileSync(path.join(__dirname, '..', 'src', 'data.mjs'), 'utf8');
assert.equal(Object.keys(CARDS).length, 22);
for (const forbidden of ['"good":', '"stuck":', '"love":', '"work":', '"about":', '"loop":', '"loosen":', '"pull":', '"clash":']) {
  assert.ok(!rawData.includes(forbidden), `Forbidden field leaked: ${forbidden}`);
}

// 5. End-to-end stdio MCP JSON-RPC protocol test
async function runStdioSession(requests) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [cliPath], { stdio: ['pipe', 'pipe', 'pipe'] });
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (chunk) => { stdout += chunk.toString(); });
    child.stderr.on('data', (chunk) => { stderr += chunk.toString(); });
    child.on('error', reject);
    child.on('close', (code) => {
      if (code !== 0) return reject(new Error(`CLI exited with ${code}: ${stderr}`));
      const lines = stdout.trim().split('\n').filter(Boolean).map((l) => JSON.parse(l));
      resolve(lines);
    });
    for (const req of requests) {
      child.stdin.write(JSON.stringify(req) + '\n');
    }
    child.stdin.end();
  });
}

const responses = await runStdioSession([
  { jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2024-11-05', clientInfo: { name: 'test', version: '1.0' } } },
  { jsonrpc: '2.0', method: 'notifications/initialized' },
  { jsonrpc: '2.0', id: 2, method: 'tools/list' },
  { jsonrpc: '2.0', id: 3, method: 'tools/call', params: { name: 'calculate_birth_arcana', arguments: { birth_date: '1998-06-12' } } },
  { jsonrpc: '2.0', id: 4, method: 'tools/call', params: { name: 'calculate_yearly_arcana', arguments: { birth_date: '1995-07-24', year: 2027 } } },
  { jsonrpc: '2.0', id: 5, method: 'tools/call', params: { name: 'calculate_arcana_compatibility', arguments: { first_birth_date: '1995-07-24', second_birth_date: '1998-06-12' } } },
  { jsonrpc: '2.0', id: 6, method: 'tools/call', params: { name: 'calculate_karmic_tail', arguments: { birth_date: '1995-07-24' } } },
  { jsonrpc: '2.0', id: 7, method: 'tools/call', params: { name: 'calculate_arcana_chart', arguments: { birth_date: '1995-07-24' } } },
]);

assert.equal(responses.length, 7);
assert.equal(responses[0].result.serverInfo.name, 'find-my-arcana-mcp');
assert.equal(responses[1].result.tools.length, 5);
assert.ok(responses[2].result.content[0].text.includes('The Hermit'));
assert.ok(responses[2].result.content[0].text.includes('https://findmyarcana.com/#dob=1998-06-12'));
assert.ok(responses[3].result.content[0].text.includes('https://findmyarcana.com/yearly-arcana#dob=1995-07-24'));
assert.ok(responses[4].result.content[0].text.includes('https://findmyarcana.com/compatibility'));
assert.ok(responses[5].result.content[0].text.includes('https://findmyarcana.com/karmic-tail-calculator#tail-'));
assert.ok(responses[6].result.content[0].text.includes('https://findmyarcana.com/arcana-chart#dob=1995-07-24'));

console.log('ALL MCP SERVER TESTS PASSED (math + 32-number chart + 484 pairs + data protection + stdio JSON-RPC).');
