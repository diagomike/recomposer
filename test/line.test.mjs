// What YouTube keeps back stands in line. The rest goes on, and what was kept back comes in later by itself. Nothing in here goes out: fetch is replaced.
import assert from 'node:assert/strict';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { after, test } from 'node:test';
const HOME = process.env.RECOMPOSER_HOME = fs.mkdtempSync(path.join(os.tmpdir(), 'recomposer-line-')); after(() => fs.rmSync(HOME, { recursive: true, force: true }));
const heat = { macroMarkersListEntity: { markersList: { markerType: 'MARKER_TYPE_HEATMAP', markers: Array.from({ length: 100 }, (_, i) => ({ startMillis: String(i*2000), intensityScoreNormalized: i > 24 && i < 30 ? 1 : .3 })) } } };
const page = (id, title, music) => `<script>var ytInitialPlayerResponse = ${JSON.stringify({ videoDetails: { videoId: id, title, author: 'Somebody', lengthSeconds: '200', viewCount: '9000000' }, playabilityStatus: { status: 'OK' }, microformat: { playerMicroformatRenderer: { category: music ? 'Music' : 'Education' } }, storyboards: { playerStoryboardSpecRenderer: { spec: 'https://i.ytimg.com/sb/x/storyboard3_L$L/$N.jpg?a=1|48#27#100#10#10#0#default#rs' } } })};var ytInitialData = ${JSON.stringify({ a: heat })};</script>`;
let words = 429, shut = false; const asked = [];
globalThis.fetch = async url => {
  const u = new URL(url), json = x => new Response(JSON.stringify(x)); asked.push(u.pathname);
  if (u.hostname === 'lrclib.net') return json([]); if (u.hostname === 'i.ytimg.com') return new Response('', { status: 404 }); if (shut) return new Response('', { status: 429 }); if (u.pathname === '/watch') return new Response(page(u.searchParams.get('v'), u.searchParams.get('v') === 'songaaaaaaa' ? 'Somebody - A Song' : 'A long talk', u.searchParams.get('v') === 'songaaaaaaa'));
  if (u.pathname === '/api/timedtext') return words === 200 ? json({ events: [{ tStartMs: 1000, dDurationMs: 3000, segs: [{ utf8: 'It began in winter.' }] }] }) : new Response('', { status: words }); if (u.pathname === '/oembed') return json({ title: 'x' });
  if (u.pathname === '/youtubei/v1/search') return json({ contents: [{ videoRenderer: { videoId: 'beddddddddd', title: { runs: [{ text: 'Somebody - A Song (Instrumental)' }] }, ownerText: { runs: [{ text: 'B' }] }, lengthText: { simpleText: '3:20' }, viewCountText: { simpleText: '5,000 views' } } }] });
  if (u.pathname === '/youtubei/v1/player') return json({ videoDetails: { title: 'x', author: 'y', lengthSeconds: '200' }, playabilityStatus: { status: 'OK' }, captions: { playerCaptionsTracklistRenderer: { captionTracks: [{ languageCode: 'en', kind: 'asr', baseUrl: 'https://www.youtube.com/api/timedtext?v=1' }] } } }); return new Response('', { status: 404 });
};
const { join, line, clear, next, when, work } = await import('../lib/line.mjs'), { pace, rested } = await import('../lib/net.mjs'), { known, sets } = await import('../lib/store.mjs'), wait = ms => new Promise(r => setTimeout(r, ms)); pace.by = .02;
test('a talk that has to wait does not hold up a song', { timeout: 15000 }, async () => {
  join([{ do: 'look', link: 'talkaaaaaaa', kind: 'talk' }, { do: 'song', link: 'songaaaaaaa', feels: ['loss'] }, { do: 'song', link: 'https://example.com/no', feels: ['joy'] }]); assert.equal(join([{ do: 'song', link: 'songaaaaaaa' }]).wait.length, 3, 'nobody stands in line twice');
  const stop = work({ breath: 40, away: 60000, mine: () => true }); for (let i = 0; i < 200 && !(line().bad.length && when(line())); i++) await wait(40); stop(); const l = line();
  // The song has no timed record, so it needs words too and waits with the talk. Nothing was asked again in the meantime.
  assert.deepEqual(l.wait.map(x => x.link).sort(), ['songaaaaaaa', 'talkaaaaaaa']); assert.match(l.bad[0].why, /not a link/); assert.ok(when(l) > Date.now() + 50000); assert.equal(asked.filter(p => p === '/api/timedtext').length <= 3, true) });
test('when the words are there again, both come in', { timeout: 15000 }, async () => {
  words = 200; fs.rmSync(path.join(HOME, 'break.txt'), { force: true }); const l = JSON.parse(fs.readFileSync(path.join(HOME, 'line.json'), 'utf8')); fs.writeFileSync(path.join(HOME, 'line.json'), JSON.stringify({ ...l, until: {} })); assert.equal(when(line()), 0); assert.ok(next(line()));
  rested(); const stop = work({ breath: 40, away: 60000, mine: () => true }); for (let i = 0; i < 300 && line().wait.length; i++) await wait(40); stop();
  assert.equal(known('talkaaaaaaa').words.lines[0].t, 'It began in winter.'); const s = Object.values(sets()[0].songs)[0]; assert.equal(s.title, 'A Song'); assert.equal(s.bed, 'beddddddddd'); assert.ok(s.lands.length); assert.equal(clear('bad').length, 1); assert.equal(line().bad.length, 0) });
test('one thing that came through does not make the next break short again', { timeout: 15000 }, async () => {
  const open = () => { shut = false; rested(); fs.rmSync(path.join(HOME, 'break.txt'), { force: true }); fs.writeFileSync(path.join(HOME, 'line.json'), JSON.stringify({ ...line(), until: {} })) }, go = async done => { const stop = work({ breath: 30, away: 60000, mine: () => true }); for (let i = 0; i < 200 && !done(line()); i++) await wait(30); stop() }, talks = n => join([...Array(n)].map((_, i) => ({ do: 'look', link: `talk${Date.now() % 1e4}${i}bbbbbbb`.slice(0, 11), kind: 'talk' }))), long = l => Math.round((l.until.youtube - Date.now())/60000);
  shut = true; talks(1); await go(when); assert.equal(long(line()), 1); open(); await go(l => !l.wait.length); assert.equal(line().rests.youtube, 1, 'one is not enough');
  shut = true; talks(1); await go(when); assert.equal(long(line()), 2); open(); talks(4); await go(l => !l.wait.length); assert.equal(line().rests.youtube, 0, 'a few in a row are') });
