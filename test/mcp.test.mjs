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
test('no cut is left out of the library without a word', async () => {
  const file = path.join(HOME, 'mine.txt'), before = fs.readFileSync(file, 'utf8'), id = k => 'talk' + String(k).padStart(7, '0'), lib = async args => (await use('library', args)).content[0].text;
  fs.writeFileSync(file, before + '\n' + Array.from({ length: 63 }, (_, k) => Array.from({ length: k ? 1 : 50 }, (_, i) => `voice c${k}x${i} calm Somebody\ntitle Thought ${k} ${i}\n. ${id(k)} ${i * 20 + 1}-${i * 20 + 5}\n* ${id(k)} ${i * 20 + 6}-${i * 20 + 10}\n`).join('\n') + `\nvideo ${id(k)} 1200 - Somebody | Talk number ${k}\n`).join('\n'));
  const all = await lib({ set: 'mine', kind: 'talks' }), long = await lib({ query: `https://www.youtube.com/watch?v=${id(0)}&t=5` }), few = await lib({ query: 'Thought 0 7' }), whole = await lib({ query: 'talk number 62' }), end = await lib({ set: 'mine', kind: 'talks', from: 50 }); fs.writeFileSync(file, before);
  assert.match(all, /112 hits in 63 talks/); assert.match(all, /and 44 more\. All of them with query https:\/\/youtu\.be\/talk0000000/); assert.match(all, /There is more: 38 talks\. The next with from 25/); assert.match(end, /Talk number 62, Somebody \| https:\/\/youtu\.be\/talk0000062/); assert.doesNotMatch(end, /There is more/);
  assert.match(long, /50 hits in 1 talk\./); assert.equal(long.match(/\[c0x\d+\]/g).length, 50); assert.doesNotMatch(long, / more\./); assert.match(few, /Talk number 0/); assert.match(few, /\[c0x7\]/); assert.doesNotMatch(few, /\[c0x8\]/); assert.match(whole, /1 hit in 1 talk\./);
});
test('a cut takes its ends from words or from the clock', async () => {
  const said = 'the river does not ask the stone to move it goes around and still gets to the sea', id = 'talkoflines', cut = async (title, pieces) => (await use('save_hits', { hits: [{ link: 'https://youtu.be/' + id, title, feel: 'calm', who: 'Somebody', pieces }] })).content[0].text, kept = () => fs.readFileSync(path.join(HOME, 'talks', `${id}.txt`), 'utf8');
  fs.mkdirSync(path.join(HOME, 'videos'), { recursive: true }); fs.writeFileSync(path.join(HOME, 'videos', id + '.json'), JSON.stringify({ id, title: 'A talk of lines', by: 'Somebody', dur: 600, heat: [], got: new Date().toISOString(), kind: 'talk', words: { kind: 'auto', lang: 'en', lines: [{ a: 100, b: 109, t: said, w: said.split(' ').map((_, i) => 100 + i*.5) }] } }));
  assert.match(await cut('By the clock', [{ from: 20.25, to: '1:30.5' }, { from: '1:30.5', to: 95, hit: true }]), /^Saved \[byclock\]/); assert.match(kept(), /\. talkoflines 20\.25-90\.5\r?\n\* talkoflines 90\.5-95/); assert.match((await use('library', { query: 'by the clock' })).content[0].text, /1 hit in 1 talk\.[^]*calm 0:20 \[byclock\] By the clock/);
  assert.match(await cut('By its words', [{ from: 'the river does not', to: 'to move', at: 100 }, { from: 'it goes around', to: 'to the sea', at: '1:44', hit: true }]), /^Saved .*it goes around and still gets to the sea/); assert.match(await cut('Neither one', [{ from: 'the river does not', to: 95, hit: true }]), /NOT SAVED/);
});
test('a finished request is gone, and mistakes are said in words', async () => {
  assert.equal((await use('done', { id: 'x1' })).isError, false); assert.doesNotMatch((await use('library', {})).content[0].text, /something quiet/);
  for (const [name, args, says] of [['done', { id: 'x1' }, /no open request/], ['look', {}, /needs links/], ['look', { links: ['https://example.com/hello'] }, /^NOT FOUND OUT https:\/\/example\.com\/hello: .*not a link/], ['read', { link: 'aaaaaaaaaaa', page: 2 }, /does not know page/], ['remove', { keys: ['nothing'] }, /nothing called/]]) { const r = await use(name, args); assert.equal(r.isError, true, name); assert.match(r.content[0].text, says) }
  assert.equal((await ask('nothing/here')).error.code, -32601); assert.equal((await use('remove', { keys: ['tune'] })).isError, false); assert.doesNotMatch(fs.readFileSync(path.join(HOME, 'mine.txt'), 'utf8'), /^song tune/m); assert.match(fs.readFileSync(path.join(HOME, 'mine.before.txt'), 'utf8'), /^song tune/m);
});
test('prompts can be filled in', async () => { const { prompts } = (await ask('prompts/list')).result; assert.ok(prompts.length); const r = (await ask('prompts/get', { name: 'hits-from', arguments: { link: 'https://youtu.be/aaaaaaaaaaa' } })).result; assert.match(r.messages[0].content.text, /aaaaaaaaaaa/) });
