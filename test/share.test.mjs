// What goes out when a cut is shared: a link with nothing but seconds in it, words that name everybody, and a video this browser drew by itself. No network.
import assert from 'node:assert/strict';
import fs from 'node:fs'; import http from 'node:http'; import os from 'node:os'; import path from 'node:path'; import vm from 'node:vm';
import { after, test } from 'node:test';

const HOME = process.env.RECOMPOSER_HOME = fs.mkdtempSync(path.join(os.tmpdir(), 'recomposer-share-')); fs.mkdirSync(path.join(HOME, 'videos'));
const line = (a, t) => ({ a, b: a + 4, t, w: t.split(' ').map((_, i) => +(a + i*.5).toFixed(2)) }), heat = Array.from({ length: 100 }, (_, i) => [i*6, i === 40 ? .9 : .2]);
fs.writeFileSync(path.join(HOME, 'videos/ccccccccccc.json'), JSON.stringify({ id: 'ccccccccccc', kind: 'talk', title: 'A talk <live>', by: 'A show', dur: 600, views: 5, loud: -15, bars: [0, 0], embeds: true, heat, words: { kind: 'written', lines: [line(100, 'we waited all night'), line(110, 'nobody ever came back')] } }));
fs.writeFileSync(path.join(HOME, 'videos/aaaaaaaaaaa.json'), JSON.stringify({ id: 'aaaaaaaaaaa', kind: 'song', title: 'Somebody - A Tune', by: 'Somebody', dur: 200, views: 5, loud: -14, bars: [0, 0], embeds: true, heat, sung: [28, 30, 34] }));
fs.writeFileSync(path.join(HOME, 'mine.txt'), `song tune aaaaaaaaaaa Somebody | A Tune
feel loss
land 30-60

song open bbbbbbbbbbb A Composer | First Light
feel calm
credit Music: First Light by A Composer | License: Creative Commons, Attribution 4.0 | Music promoted by A Library
land 50-80

voice waited loss Ruth
title Nobody came back
tags winter walks
need The first voice is her son. She was eighty then.
. ccccccccccc 100-104
* ccccccccccc 110-112.4
on tune 1

voice quiet calm Ruth
title All night
* ccccccccccc 101-103
on open 1

video aaaaaaaaaaa 200 - Somebody | A Tune
video bbbbbbbbbbb 200 - A Composer | First Light
level aaaaaaaaaaa -14
level bbbbbbbbbbb -14
`);
const { serve } = await import('../lib/web.mjs'), { cutLink, readCut } = await import('../lib/set.mjs'), { shared, SITE } = await import('../lib/share.mjs'), { keepHit, keepSong } = await import('../lib/keep.mjs'), { videoId } = await import('../lib/youtube.mjs'), { change, mark, sets, standing } = await import('../lib/store.mjs');
const server = await serve([0]), port = server.address().port, at = `http://127.0.0.1:${port}`; after(() => { server.closeAllConnections(); server.close(); fs.rmSync(HOME, { recursive: true, force: true }) });
const browser = (...files) => { const w = { matchMedia: () => ({ matches: true }), Uint8Array, Math }; w.window = w; vm.createContext(w); for (const f of files) vm.runInContext(fs.readFileSync(new URL('../library/' + f, import.meta.url), 'utf8'), w); return w };

test('a cut as a link comes back as the same seconds', () => {
  const l = cutLink(SITE, 'ccccccccccc', [{ a: 100, b: 104.04 }, { a: 110, b: 112.4 }], { src: 'aaaaaaaaaaa', a: 30 }), r = readCut(l); assert.equal(l, SITE + '?cut=ccccccccccc_100-104_110-112.4&over=aaaaaaaaaaa_30');
  assert.deepEqual(r, { src: 'ccccccccccc', pieces: [{ a: 100, b: 104, hit: false }, { a: 110, b: 112.4, hit: true }], over: { src: 'aaaaaaaaaaa', a: 30 } }); assert.equal(videoId(l), 'ccccccccccc'); assert.deepEqual(readCut(l + '&fbclid=abc#x').pieces, r.pieces, 'what other sites hang on it does no harm');
  const on = cutLink(SITE, 'ccccccccccc', [{ a: 1, b: 4 }, { a: 6, b: 9.5, hit: true }, { a: 9.5, b: 20 }]); assert.equal(on, SITE + '?cut=ccccccccccc_1-4_h6-9.5_9.5-20'); assert.deepEqual(readCut(on).pieces.map(p => p.hit), [false, true, false], 'some go on after what hits') });
test('a link can hold nothing else, and nothing endless', () => {
  for (const bad of ['', '?cut=short_1-2', '?cut=ccccccccccc', '?cut=ccccccccccc_5-2', '?cut=ccccccccccc_1-2<b>', '?cut=ccccccccccc_0-900', '?cut=ccccccccccc' + '_1-2'.repeat(13), '?cut=ccccccccccc_1-2_x', '?cut=ccccccccccc_-5-2']) assert.equal(readCut(bad), null, bad);
  assert.equal(readCut('?cut=ccccccccccc_1-2&over=javascript:alert(1)').over, null) });
test('everybody who is in it is named, and nothing they said is written out', async () => {
  const s = await shared('waited'), site = JSON.parse(fs.readFileSync(new URL('../package.json', import.meta.url), 'utf8')).accounts; assert.match(s.text, site ? /\nHear it, and make your own/ : /\nMake your own/, 'only the website can play it'); assert.equal(s.link, SITE + '?cut=ccccccccccc_100-104_110-112.4&over=aaaaaaaaaaa_30'); for (const x of ['Ruth', 'A talk', 'A show', '1:50', 'https://youtu.be/ccccccccccc?t=110', '“A Tune” by Somebody', 'https://youtu.be/aaaaaaaaaaa?t=30', s.link, '#ruth', '#winterwalks']) assert.ok(s.text.includes(x), x);
  assert.doesNotMatch(s.text, /[<>]|nobody ever|we waited/); assert.ok(s.text.match(/#\S+/g).length <= 5); assert.equal(s.need, 'She was eighty then.', 'who speaks first is only of use where the lead-up plays'); assert.deepEqual(s.words.map(w => w[0]), ['nobody', 'ever', 'came', 'back']); assert.deepEqual([s.remix.from, s.remix.to], ['1:50', '1:52']) });
test('free music goes out with the credit its maker asks for', async () => { const { text } = await shared('quiet'); for (const x of ['Music: First Light by A Composer', 'License: Creative Commons, Attribution 4.0', 'Music promoted by A Library']) assert.ok(text.split('\n').includes(x), x) });
test('a song has only its name', async () => { const s = await shared('tune~1'); assert.equal(s.kind, 'song'); assert.deepEqual(s.words, []); assert.match(s.text, /“A Tune” by Somebody, 0:30: https:\/\/youtu\.be\/aaaaaaaaaaa\?t=30/); assert.equal(readCut(s.link).pieces[0].a, 30); await assert.rejects(shared('nobody'), /not saved/) });
test('a shared cut can be saved as it is, without its words', async () => { const p = readCut('?cut=ccccccccccc_100-103_110-111.4'), k = await keepHit({ link: SITE + '?cut=ccccccccccc_100-103_110-111.4', pieces: p.pieces, feel: 'loss', who: 'Ruth', title: 'From a friend' }); assert.deepEqual(k.cuts.map(c => [c.a, c.b, c.hit]), [[100, 103, false], [110, 111.4, true]]) });
test('the library reads the same link', async () => { const { GET } = await import('../lib/answers.mjs'), link = cutLink('', 'ccccccccccc', [{ a: 100, b: 103 }, { a: 110, b: 111.4, hit: true }], { src: 'aaaaaaaaaaa', a: 30 }), got = GET['/api/cut'](Object.fromEntries(new URLSearchParams(link))); assert.deepEqual(got.pieces.map(p => [p.a, p.b, p.hit]), [[100, 103, false], [110, 111.4, true]]); assert.deepEqual(GET['/api/cut']({ cut: '<b>' }), {}) });
test('places where a song plays alone stay apart from the ones it lands on', async () => {
  const k = await keepSong({ src: 'aaaaaaaaaaa', key: 'tune', bed: null, lands: [{ a: 30, b: 60 }], only: [{ a: 120, b: 150 }] }); assert.deepEqual([k.lands.map(l => l.a), k.only.map(l => l.a)], [[30], [120]]); await keepSong({ src: 'aaaaaaaaaaa', key: 'tune', bed: null, lands: [{ a: 31, b: 60 }] }); const s = sets()[0].songs.tune; assert.deepEqual([s.lands.map(l => l.a), s.only.map(l => l.a)], [[31], [120]]); assert.match((await shared('tune~2')).text, /2:00/) });
test('the places somebody chose in a song stay theirs', async () => {
  const save = x => keepSong({ src: 'aaaaaaaaaaa', key: 'tune', bed: null, ...x }), song = () => sets()[0].songs.tune, hits = () => [...standing().hits.keys()].filter(k => k.includes('tune')).sort(), on = () => sets()[0].voices.find(v => v.key === 'waited').on.map(o => `${o.song} ${o.land + 1}`);
  await save({ lands: [{ a: 31, b: 60 }, { a: 111.99, b: 117.2 }, { a: 140, b: 170 }], only: [] }); assert.deepEqual(song().lands.map(l => [l.a, l.b]), [[31, 60], [111.99, 117.2], [140, 170]], 'to the hundredth, and a short one stays short'); await assert.rejects(save({ lands: [{ a: 31, b: 34 }] }), /at least 4 seconds/);
  await save({ feels: ['calm'] }); assert.deepEqual(song().lands.map(l => l.a), [31, 111.99, 140], 'saving something else about it leaves them alone');
  change(set => { set.voices.find(v => v.key === 'waited').on = [{ song: 'tune', land: 2 }, { song: 'tune', land: 1 }] }); mark({ do: 'hit', what: ' > tune~3 1', from: 0, to: 12 }); mark({ do: 'hit', what: 'waited > tune 3', from: 2, to: 30 }); mark({ do: 'hit', what: ' > tune~2 1', from: 1, to: 5 }); mark({ do: 'tag', what: 'tune~3', tag: 'rain' });
  // The page says which one was which. One from before the others is new, and the second is gone
  await save({ lands: [{ a: 31, b: 60, was: 0 }, { a: 140.4, b: 170, was: 2 }, { a: 5, b: 20, was: null }], only: [] }); assert.deepEqual(on(), ['tune 2', 'tune 1']); assert.deepEqual(hits(), [' > tune~2 1', 'waited > tune 2']); assert.equal(standing().hits.get(' > tune~2 1').to, 12); assert.equal(standing().tags.get('tune~2').get('rain'), true); assert.equal(standing().tags.get('tune~3').get('rain'), false);
  // Claude gives only seconds. The nearest one is meant
  await save({ lands: [{ a: 141, b: 171 }] }); assert.deepEqual(on(), ['tune 1']); assert.deepEqual(hits(), [' > tune~1 1', 'waited > tune 1']); await save({ lands: [{ a: 30, b: 60 }] }) });

test('only a video goes into the folder for videos', async () => {
  const film = Buffer.concat([Buffer.from([0, 0, 0, 16]), Buffer.from('ftypisom'), Buffer.alloc(2000)]), send = (q, body, headers = {}) => fetch(at + '/api/film' + q, { method: 'POST', headers: { 'Content-Type': 'video/mp4', ...headers }, body }), r = await (await send('?of=waited&shape=phone', film)).json(); assert.equal(r.name, 'nobody-came-back-phone.mp4'); assert.equal(path.dirname(r.file), path.join(HOME, 'share')); assert.equal(fs.statSync(r.file).size, film.length);
  assert.equal((await send('?of=waited&shape=phone', Buffer.alloc(3000))).status, 422); assert.equal((await send('?of=waited&shape=../../x', film)).status, 422); assert.equal((await send('?of=nobody&shape=phone', film)).status, 422); assert.equal((await send('?of=waited&shape=phone', film, { 'Content-Type': 'text/plain' })).status, 403); assert.deepEqual(fs.readdirSync(path.join(HOME, 'share')), ['nobody-came-back-phone.mp4']); assert.equal((await shared('waited')).films[0].shape, 'phone');
  const other = await new Promise(ok => { const q = http.request({ host: '127.0.0.1', port, path: '/api/film?of=waited&shape=desktop', method: 'POST', headers: { Host: `127.0.0.1:${port}`, Origin: 'https://evil.example', 'Content-Type': 'video/mp4' } }, x => { x.resume(); ok(x.statusCode) }); q.end(film) }); assert.equal(other, 403); assert.equal((await fetch(at + '/api/film', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{"show":"../mine.txt"}' })).status, 422) });
test('the file is a whole mp4', () => {
  const { mp4 } = browser('film.js'), samples = Array.from({ length: 90 }, (_, i) => ({ data: Uint8Array.from({ length: 10 + i }, () => i), key: i % 30 === 0 })), b = Buffer.from(mp4({ width: 1080, height: 1920, rate: 60, setup: Uint8Array.of(1, 100, 0, 42), samples }));
  const boxes = (from, to) => { const all = []; for (let i = from; i < to;) { const n = b.readUInt32BE(i); assert.ok(n >= 8 && i + n <= to, 'every box ends inside the one around it'); all.push({ name: b.toString('latin1', i + 4, i + 8), a: i + 8, b: i + n }); i += n } return all }, find = (names, from = 0, to = b.length) => names.reduce((x, n) => boxes(x.a, x.b).find(y => y.name === n), { a: from, b: to });
  assert.deepEqual(boxes(0, b.length).map(x => x.name), ['ftyp', 'moov', 'mdat']); const table = ['moov', 'trak', 'mdia', 'minf', 'stbl'], size = find([...table, 'stsz']), start = find([...table, 'stco']), keys = find([...table, 'stss']); assert.equal(b.readUInt32BE(size.a + 8), 90); assert.equal(b.readUInt32BE(keys.a + 4), 3);
  const first = b.readUInt32BE(start.a + 8), data = find(['mdat']); assert.equal(first, data.a, 'the pictures begin where the table says'); assert.equal(data.b - data.a, samples.reduce((n, s) => n + s.data.length, 0)); const mvhd = find(['moov', 'mvhd']); assert.equal(b.readUInt32BE(mvhd.a + 16), 1500, 'ninety pictures at sixty a second') });
test('the picture carries the names and the way back, and of a song no words', async () => {
  const w = browser('teaser.js'), drawn = (d, shape, t) => { const said = [], x = new Proxy({ measureText: s => ({ width: s.length*20 }), createLinearGradient: () => ({ addColorStop() {} }), fillText: s => said.push(s) }, { get: (o, k) => o[k] ?? (() => {}), set: () => true }), f = w.teaser(d, shape); f.draw(x, t === undefined ? f.still : t); return { said: said.join(' | '), f } };
  const d = await shared('waited'); for (const shape of ['phone', 'desktop']) { const { said, f } = drawn(d, shape); for (const x of ['Ruth on A show, 1:50', 'over A Tune by Somebody', 'Make your own', d.site, 'Nobody', 'back']) assert.ok(said.includes(x), `${shape}: ${x}`); assert.ok(f.seconds < 30) }
  assert.match(drawn(d, 'phone', .1).said, /She was eighty then\./); const song = drawn(await shared('tune~1'), 'phone').said; assert.match(song, /A.*Tune.*Somebody, 0:3[01].*Make your own/); });
