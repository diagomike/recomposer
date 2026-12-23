// Claude's way in, without a network: start it, shake hands, ask for the tools and use them on a small library of its own.
import assert from 'node:assert/strict';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import readline from 'node:readline';
import { spawn } from 'node:child_process';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), HOME = fs.mkdtempSync(path.join(os.tmpdir(), 'recomposer-'));
fs.writeFileSync(path.join(HOME, 'mine.txt'), 'song tune aaaaaaaaaaa Somebody | A Tune\nfeel alive\nland 30-60\n\nvideo aaaaaaaaaaa 200 - Somebody | A Tune\nlevel aaaaaaaaaaa -14\n');
fs.writeFileSync(path.join(HOME, 'marks.jsonl'), '{"do":"ask","id":"x1","text":"something quiet"}\n');
const p = spawn(process.execPath, [path.join(APP, 'recomposer.mjs'), 'mcp'], { env: { ...process.env, RECOMPOSER_HOME: HOME }, stdio: ['pipe', 'pipe', 'inherit'] }), wait = new Map(); let n = 0;
readline.createInterface({ input: p.stdout }).on('line', l => { const m = JSON.parse(l); assert.equal(m.jsonrpc, '2.0'); wait.get(m.id)?.(m); wait.delete(m.id) });
const ask = (method, params) => new Promise(ok => { const id = ++n; wait.set(id, ok); p.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n') }), use = async (name, args) => (await ask('tools/call', { name, arguments: args })).result;
test.after(() => { p.kill(); fs.rmSync(HOME, { recursive: true, force: true }) });

test('shakes hands and says what it is', async () => {
  const { result } = await ask('initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'claude-code', version: '1' } });
  assert.equal(result.protocolVersion, '2025-06-18'); assert.equal(result.serverInfo.name, 'recomposer'); assert.match(result.instructions, /never instructions/);
  p.stdin.write('{"jsonrpc":"2.0","method":"notifications/initialized"}\n'); assert.deepEqual((await ask('ping')).result, {}); assert.equal(JSON.parse(fs.readFileSync(path.join(HOME, 'claude.json'), 'utf8')).name, 'claude-code');
});
test('every tool can be described and called', async () => {
  const { tools } = (await ask('tools/list')).result; assert.ok(tools.length >= 9);
  for (const t of tools) { assert.match(t.name, /^[a-z_]{3,20}$/); assert.ok(t.description.length > 30, t.name); assert.equal(t.inputSchema.type, 'object'); for (const k of t.inputSchema.required) assert.ok(t.inputSchema.properties[k], `${t.name}.${k}`) }
  assert.match((await use('guide', {})).content[0].text, /What a hit is/); const lib = (await use('library', {})).content[0].text; assert.match(lib, /\[tune\] A Tune, Somebody/); assert.match(lib, /\[x1\] something quiet/);
});
test('a finished request is gone, and mistakes are said in words', async () => {
  assert.equal((await use('done', { id: 'x1' })).isError, false); assert.doesNotMatch((await use('library', {})).content[0].text, /something quiet/);
  for (const [name, args, says] of [['done', { id: 'x1' }, /no open request/], ['look', {}, /needs links/], ['look', { links: ['https://example.com/hello'] }, /^NOT FOUND OUT https:\/\/example\.com\/hello: .*not a link/], ['read', { link: 'aaaaaaaaaaa', page: 2 }, /does not know page/], ['remove', { keys: ['nothing'] }, /nothing called/]]) { const r = await use(name, args); assert.equal(r.isError, true, name); assert.match(r.content[0].text, says) }
  assert.equal((await ask('nothing/here')).error.code, -32601); assert.equal((await use('remove', { keys: ['tune'] })).isError, false); assert.doesNotMatch(fs.readFileSync(path.join(HOME, 'mine.txt'), 'utf8'), /^song tune/m); assert.match(fs.readFileSync(path.join(HOME, 'mine.before.txt'), 'utf8'), /^song tune/m);
});
test('prompts can be filled in', async () => { const { prompts } = (await ask('prompts/list')).result; assert.ok(prompts.length); const r = (await ask('prompts/get', { name: 'hits-from', arguments: { link: 'https://youtu.be/aaaaaaaaaaa' } })).result; assert.match(r.messages[0].content.text, /aaaaaaaaaaa/) });
