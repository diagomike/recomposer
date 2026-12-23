// The player of the Edits page, against a YouTube that is made up and a clock that runs as fast as it can. Every picture has to be there on its frame, on a
// quick line and on a slow one, and nothing here asks YouTube for anything.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm'; import { fileURLToPath } from 'node:url';
const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), code = f => fs.readFileSync(path.join(APP, f), 'utf8');

// How long YouTube takes, in seconds: to set up a player, to open a video in it, and to go to another place in a video that is open. Whatever else is
// loading at that moment makes it longer. These are times measured in December 2026.
const LINES = { quick: { setup: .3, open: 1.5, jump: .4 }, usual: { setup: .8, open: 3, jump: 1 }, slow: { setup: .8, open: 7, jump: 1.5 } };

// With a seed every one of them varies, from a little less to twice as long.
function world({ setup, open, jump }, { seed = 0, hangs = 0 } = {}) {
  let t = 0, id = 0, made = 0, loading = 0, s = seed*7919; const dice = () => { if (!seed) return 1; s = s*48271 % 2147483647; return .6 + 1.4*(s/2147483647)**2 }; const timers = new Map(), workers = [], el = () => ({ style: { setProperty() {} }, classList: { add() {}, remove() {}, toggle() {}, contains: () => false }, append() {}, remove() {}, dataset: {} });
  const later = (f, ms = 0) => { timers.set(++id, { at: t + ms, f }); return id }, w = { opened: 0 };
  class Player {
    constructor(_, how) { this.how = how; this.s = -1; this.at = 0; this.since = 0; this.rate = 1; this.n = ++made; w.opened++; later(() => how.events.onReady(), setup*1000) }
    state(s) { if (s === this.s) return; this.at = this.getCurrentTime(); this.since = t; this.s = s; this.how.events.onStateChange({ data: s }) }
    // there from this second on, once it is loaded
    fetch(ms, then) { if (this.job) { clear(this.job); loading-- } this.has = false; this.job = later(() => { this.job = null; loading--; this.has = true; then?.() }, ms*(1 + .15*loading++)*dice()) }
    loadVideoById({ startSeconds }) { this.s = -1; this.at = startSeconds; this.want = true; if (hangs === this.n) return; this.fetch(open*1000, () => this.want && this.state(1)) }
    playVideo() { this.want = true; if (this.has) this.state(1); else this.state(3) }
    pauseVideo() { this.want = false; this.state(2) }
    seekTo(to) { const now = this.getCurrentTime(); this.at = to; this.since = t; if (this.has && to >= now - 20 && to <= now + 8) return; if (this.want) this.state(3); this.fetch(jump*1000, () => this.want && this.state(1)) }
    stopVideo() { if (this.job) { clear(this.job); loading--; this.job = null } this.s = 5 }
    getCurrentTime() { return this.at + (this.s === 1 ? (t - this.since)/1000*this.rate : 0) } getPlayerState() { return this.s }
    getDuration() { return 600 } getVideoLoadedFraction() { return this.has ? (this.getCurrentTime() + 8)/600 : 1/600 }
    setPlaybackRate(r) { this.at = this.getCurrentTime(); this.since = t; this.rate = r } mute() {} unMute() {} setVolume(v) { this.volume = v } setOption() {} }
  const clear = n => timers.delete(n), box = { console, performance: { now: () => t }, setTimeout: later, clearTimeout: clear, setInterval: () => 0, clearInterval() {}, devicePixelRatio: 1, location: { origin: 'http://localhost' }, Blob: class {}, URL: { createObjectURL: () => '' }, Worker: class { constructor() { workers.push(this) } }, document: { createElement: el, head: el() }, YT: { Player } }; box.window = box;
  vm.createContext(box); vm.runInContext(code('player/mixer.js'), box); vm.runInContext(code('edits/reel.js'), box); box.onYouTubeIframeAPIReady(); const M = box.on = {}; Object.assign(w, { box, reel: how => { box.how = { fail() {}, tick() {}, shot() {}, round() {}, begin() {}, stopped() {}, next: r => [r.line, 0, r.line.len], ...how }; box.host = el(); return vm.runInContext('window.M = new Reel(host, 4, how)', box) }, eval: s => vm.runInContext(s, box), now: () => t/1000 });
  // time goes on in steps of a thirtieth of a second, the way the page's own clock does it
  w.run = async (seconds, each) => { const to = t + seconds*1000; while (t < to) { t += 33; for (const [n, x] of [...timers].filter(([, x]) => x.at <= t).sort((a, b) => a[1].at - b[1].at)) if (timers.delete(n)) { x.f(); await null } await new Promise(setImmediate); for (const x of workers) x.onmessage?.(); if (each?.() === false) return } }; return w }

// An edit as the page hands it to the player. pieces: [video, from, to] in a row; the song opens up on the one with a star.
function line(pieces, { bed = false } = {}) {
  let at = 0, land = 0; const sees = pieces.map(([src, a, b, hit]) => { const s = { kind: 'see', src, a, at, to: at + b - a, turn: !!hit }; if (hit) land = at; at = s.to; return s }), len = at, first = Math.min(4.6, 100);
  const sounds = bed ? [{ kind: 'bed', src: 'songbed0000', a: 20 - first, at: -first, to: land + .2 }, { kind: 'song', src: 'song0000000', a: 50, at: land, to: len }] : [{ kind: 'song', src: 'song0000000', a: 50 - land - first, at: -first, to: len }];
  return { spans: [...sounds, ...sees], len, land, shot: t => sees.findLast(s => t >= s.at - .001) ?? sees[0], gain: () => 1, leads: () => false } }

// Plays it for so many rounds and says for every shot when it was there, counted from its frame, and for how much of its time.
async function plays(w, l, { rounds = 1, crew, next } = {}) {
  let began = null, asked = 0; const M = w.reel({ begin: () => began ??= w.now() }), seen = new Map(), song = []; M.grow(crew ?? Math.min(12, Math.max(5, l.spans.length*2 + 2))); const t0 = w.now(); M.play(l, -4.6, l.len);
  await w.run(200, () => { if (!M.started) return; if (next && w.now() - asked > 1.5) { asked = w.now(); if (!M.busy) M.prime([[next, -4.6, 4]]) } const r = M.now(), t = M.place(); if (r.n >= rounds) return false; if (t < 0) return; const s = l.shot(t), key = `${r.n + 1}. ${s.at.toFixed(2)}`, x = seen.get(key) ?? { n: 0, up: 0, first: null }, i = M.live.find(i => i.s === s && i.r === r && i.state === 'on'), up = !!i && M.top === i.deck && Math.abs(i.deck.time() - (s.a + t - s.at)) < .15; x.n++; if (up) { x.up++; x.first ??= +(t - s.at).toFixed(2) } seen.set(key, x); const m = M.live.find(i => i.state === 'on' && i.s.kind === 'song' && i.end > M.t); if (m) song.push(Math.abs(m.deck.time() - (m.a + M.t - m.start))) });
  return { began: +(began - t0).toFixed(1), opened: w.opened, shots: [...seen].map(([at, x]) => ({ at, seen: Math.round(x.up/x.n*100), first: x.first })), song: Math.max(...song) } }


const V = 'video000001', CUTS = {
  'many short shots of one video': line([[V, 45.4, 47.7], [V, 47.8, 50.3], [V, 50.5, 52.4], [V, 56.5, 58.4], [V, 62.7, 64.8], [V, 64.8, 66.1, true], [V, 68.1, 70.2], [V, 72.3, 75.8], [V, 78.6, 81.8], [V, 95.5, 97.4], [V, 106, 109], [V, 116.4, 120.4]], { bed: true }),
  'a few shots of one video': line([[V, 150, 153.4], [V, 290, 293.4], [V, 344.6, 348.6], [V, 348.6, 350.8, true], [V, 320.4, 323.6], [V, 404, 406.1], [V, 419, 422.4], [V, 384.4, 390.2]]),
  'one long shot, then short ones': line([[V, 46.8, 57.6], [V, 57.6, 62, true], [V, 69, 73.4], [V, 78, 79.4], [V, 83, 85.2], [V, 87.6, 91.8]]),
  'a voice, then other videos': line([['voice000001', 100, 108], ['voice000001', 110, 114], ['other000001', 30, 32.5, true], ['other000002', 60, 62], ['other000003', 12, 14], ['other000001', 80, 83], ['other000004', 40, 44]]) };

// While this one plays, the next one wants its clips opened too, the way the page asks for them.
const next = line([['next0000001', 60, 64], ['next0000002', 80, 84, true], ['next0000003', 20, 24]]), least = { quick: 5, usual: 11, slow: 30 };
async function fine(speed, l, how) { const x = await plays(world(LINES[speed], how), l, { rounds: 2, next }); assert.deepEqual(x.shots.filter(s => s.seen < 95), [], `started after ${x.began} s with ${x.opened} players`); assert.ok(x.song < .1, `the song is ${x.song.toFixed(2)} s off`); assert.ok(x.began < least[speed], `it took ${x.began} s to begin`); return x }
for (const speed of Object.keys(LINES)) test(`YouTube is ${speed}: every picture is there on its frame`, async () => { for (const l of Object.values(CUTS)) await fine(speed, l) });
// When it takes twice as long now and then, one or the other comes late, and the shot before it runs on. That may not become many.
test('YouTube takes longer now and then: hardly a picture is missing', async () => { for (const speed of Object.keys(LINES)) { let late = 0, all = 0; for (const seed of [1, 2, 3]) for (const l of Object.values(CUTS)) { const x = await plays(world(LINES[speed], { seed }), l, { rounds: 2, next }); late += x.shots.filter(s => s.seen < 95).length; all += x.shots.length } assert.ok(late <= all*{ quick: 0, usual: .03, slow: .12 }[speed], `${speed}: ${late} of ${all} came late`) } });
test('a jump that takes longer than the others lately is reckoned with', async () => { const w = world({ setup: .3, open: 1.5, jump: 4 }), M = w.reel({}), l = CUTS['many short shots of one video']; M.grow(12); const was = w.eval('jump()'); M.play(l, -4.6, l.len); await w.run(60); assert.ok(w.eval('jump()') > was + 1, `${was} s before, ${w.eval('jump()')} s after`) });
test('a player that hangs while it opens is given up in time', async () => { for (const hangs of [2, 4]) { const x = await plays(world(LINES.usual, { hangs }), CUTS['a few shots of one video'], {}); assert.deepEqual(x.shots.filter(s => s.seen < 95), []); assert.ok(x.began < 30, `it took ${x.began} s to begin`) } });
test('a short edit needs few players, because a jump is quicker than opening', async () => { const w = world(LINES.quick), l = CUTS['many short shots of one video'], x = await plays(w, l); assert.ok(x.opened < l.spans.length, `${x.opened} players for ${l.spans.length} pieces`) });
