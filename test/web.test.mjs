// The app in the browser: it answers this computer only, and what a page saves lands in the set.
import assert from 'node:assert/strict';
import fs from 'node:fs'; import http from 'node:http'; import os from 'node:os'; import path from 'node:path';
import { after, test } from 'node:test';

const HOME = process.env.RECOMPOSER_HOME = fs.mkdtempSync(path.join(os.tmpdir(), 'recomposer-')); fs.mkdirSync(path.join(HOME, 'videos'));
const line = (a, t) => ({ a, b: a + 4, t, w: t.split(' ').map((_, i) => +(a + i*.5).toFixed(2)) });
fs.writeFileSync(path.join(HOME, 'videos/ccccccccccc.json'), JSON.stringify({ id: 'ccccccccccc', kind: 'talk', title: 'A talk', by: 'A show', dur: 600, views: 5, loud: -15, bars: [0, 0], heat: Array.from({ length: 100 }, (_, i) => [i*6, i === 40 ? .9 : .2]), words: { kind: 'written', lines: [line(100, 'We walked for an hour.'), line(105, 'Then she stopped and said it.'), line(110, 'I am not coming back.')] } }));
fs.writeFileSync(path.join(HOME, 'mine.txt'), 'song tune aaaaaaaaaaa Somebody | A Tune\nfeel loss\nland 30-60\n\nvideo aaaaaaaaaaa 200 - Somebody | A Tune\nlevel aaaaaaaaaaa -14\n');
const { serve } = await import('../lib/web.mjs'), server = await serve([0]), port = server.address().port, at = `http://127.0.0.1:${port}`; after(() => { server.closeAllConnections(); server.close(); fs.rmSync(HOME, { recursive: true, force: true }) });
const get = async p => (await fetch(at + p)).json(), post = (p, v, headers = {}) => fetch(at + p, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(v) });
const raw = headers => new Promise((ok, no) => http.get({ host: '127.0.0.1', port, path: '/api/shelf', headers }, r => { r.resume(); ok(r.statusCode) }).on('error', no));

test('nobody else gets an answer', async () => {
  assert.equal(await raw({ Host: 'evil.example' }), 403); assert.equal(await raw({ Host: `127.0.0.1:${port}`, Origin: 'https://evil.example' }), 403); assert.equal(await raw({ Host: `localhost:${port}` }), 200);
  assert.equal((await fetch(at + '/api/mine', { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: '{"do":"hit","what":"x"}' })).status, 403); for (const p of ['/lib/store.mjs', '/flow/../package.json', '/library/..%2f..%2fpackage.json', '/frames/..%2fmine.jpg']) assert.equal((await fetch(at + p)).status, 404, p) });
test('the player comes with its own files and what was added around them', async () => { const html = await (await fetch(at + '/')).text(); for (const f of ['/app.js', '/mixer.js', '/score.js', '/keys.js', '/flow/before.js', '/flow/after.js', '/library/hill.js', '/library/library.js', '/library/library.css', '/style.css', '/flow/more.css']) assert.equal((await fetch(at + f)).status, 200, f); assert.ok(html.indexOf('/flow/before.js') < html.indexOf('/mixer.js') && html.indexOf('/app.js') < html.indexOf('/flow/after.js')) });
test('a hit marked in the words is kept, played, changed and taken out', async () => {
  const v = await get('/api/video/ccccccccccc'); assert.equal(v.kind, 'talk'); assert.equal(v.words.lines.length, 3); assert.equal(v.parts.length, 0);
  const kept = await (await post('/api/keep', { hit: { src: 'ccccccccccc', title: 'Not coming back', feel: 'loss', who: 'Her', pieces: [{ a: 100, b: 109 }, { a: 110, b: 114, hit: true }] } })).json(); assert.equal(kept.key, 'notcoming');
  const f = await get('/api/edits'); assert.equal(f.voices.length, 1); assert.equal(f.voices[0].on[0].song, 'tune', 'it got a song that feels the same'); assert.equal((await get('/api/edits?set=mine&feel=joy')).voices.length, 0); assert.equal((await get('/api/said?q=she%20stopped'))[0].at, 105);
  assert.equal((await get('/api/row?of=notcoming')).parts.length, 1); const bad = await post('/api/keep', { hit: { src: 'ccccccccccc', feel: 'loss', pieces: [{ a: 100, b: 109 }] } }); assert.equal(bad.status, 422); assert.match((await bad.json()).error, /has to be the hit/);
  const was = await (await post('/api/drop', { key: 'notcoming' })).json(); assert.equal((await get('/api/edits')).voices.length, 0); await post('/api/restore', was); assert.equal((await get('/api/edits')).voices.length, 1) });
test('what hits you is written down, and what you ask for opens Claude', async () => {
  await post('/api/mine', { do: 'hit', what: 'notcoming > tune 1' }); await post('/api/mine', { do: 'nonsense', what: 'x' }); assert.equal(fs.readFileSync(path.join(HOME, 'marks.jsonl'), 'utf8').trim().split('\n').length, 1); assert.ok((await get('/api/shelf')).sources.find(s => s.kind === 'talk').parts[0].hit);
  const r = await (await post('/api/ask', { text: 'something quiet', src: 'ccccccccccc' })).json(); assert.match(r.link, /^claude:\/\//); assert.match(decodeURIComponent(r.link), /something quiet[\s\S]*A talk[\s\S]*youtu\.be\/ccccccccccc/); assert.equal((await get('/api/shelf')).asks.length, 1) });
test('a cut goes into a category from the player, and out again', async () => {
  const put = async v => { const r = await post('/api/tag', v); return { status: r.status, ...await r.json() } }, t = await get('/api/tags?of=notcoming'); assert.deepEqual(t.in, ['loss']); assert.ok(t.all.some(g => g.name === 'grief' && !g.feeling), 'the ones of the world are there to explore');
  const now = await put({ of: 'notcoming', tag: '#Winter  walks' }); assert.deepEqual(now.in, ['loss', 'winter walks']); assert.equal(now.all[0].name, 'winter walks'); await put({ of: 'tune~1', tag: 'winter walks' });
  const f = await get('/api/edits?feel=winter%20walks'); assert.deepEqual(f.voices.map(v => v.key), ['notcoming']); assert.ok(f.songs['tune~1']); assert.equal(f.lanes, true); assert.deepEqual((await get('/api/row?of=notcoming&feel=winter%20walks')).parts.map(p => p.key), ['notcoming']);
  assert.equal((await put({ of: 'notcoming', tag: 'loss', on: false })).status, 422, 'its feeling stays'); assert.equal((await put({ of: 'nobody', tag: 'x' })).status, 422); assert.deepEqual((await put({ of: 'notcoming', tag: 'winter walks', on: false })).in, ['loss']); assert.ok((await get('/api/shelf')).groups.some(g => g.name === 'winter walks' && g.n === 1)) });
test('a landing can be moved by ear', async () => { await post('/api/nudge', { key: 'tune', n: 0, by: -.3 }); assert.match(fs.readFileSync(path.join(HOME, 'mine.txt'), 'utf8'), /land 29\.7-60/) });
test('an address that is taken is no reason to stop, and the app can be found where it is', async () => {
  const { running } = await import('../lib/home.mjs'), other = http.createServer(); await new Promise(ok => other.listen(0, '127.0.0.1', ok)); const taken = other.address().port, s = await serve([taken, 0]), now = s.address().port; assert.notEqual(now, taken); assert.equal((await running()).address, `http://127.0.0.1:${now}`);
  await assert.rejects(serve([taken]), /is taken on this computer/); other.close(); s.closeAllConnections(); s.close() });
