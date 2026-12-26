/* The hits in YouTube's own player. One plays at a time, you see it whole, and nothing lies over it. So it works on a phone, and on a page that is open to
   everybody. First the words, each piece at its second. Where the last one ends the song goes on, at the second it lands: it was opened beforehand, silent, and
   stands there waiting. Safari only lets a player begin that you have touched, so there it is a single one, and the song takes as long as it takes to load.
   What plays is a place in the library: everything, a person, a topic, a mood, what hit you, a collection. Down is a different talk or song in it. Sideways is
   the next thing in the same one: hit after hit, or each with its build-up, whichever you are in. In a collection up and down go through it in its order. And
   every hit can be opened: the hit, its build-up, the whole thing. */
const $ = s => document.querySelector(s), body = document.body, el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e };
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), db = x => 10 ** (x/20);      // score.js counts with these
const IN = document.documentElement.dataset.site !== 'out', HERE = new URLSearchParams(location.search), HOME = location.pathname, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const BROKE = 'The connection broke off.', broke = () => { throw new Error(BROKE) }, answer = async r => { const j = await r.json().catch(() => null); if (!r.ok || !j) throw Object.assign(new Error(j?.error ?? (r.ok ? BROKE : 'That did not work. Try it once more.')), { enter: j?.enter }); return j }, get = u => fetch(u).then(answer, broke), send = (u, v, more) => fetch(u, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(v), ...more }).then(answer, broke);
const S = { feed: [], i: 0, cur: null, hits: new Map(), pick: {}, q: Ways.read(location.search), goes: false, was: null, level: null, items: new Map(), rows: new Map(), row: null, last: new Map(), since: 0, rounds: 0, bad: new Set(), asked: new Set(), told: new Set(JSON.parse(localStorage.told ?? '[]')) };
const P = { decks: [], deck: null, begun: false, on: false, wait: false, list: [], i: 0, t: 0, way: 'down' };

// ---------- which one ----------
const now = () => S.cur, song = x => !x.v, songOf = x => E.songs[x.on.song], landOf = x => songOf(x).lands[x.on.land ?? 0] ?? songOf(x).only[0], keyOf = x => x.v?.key ?? x.on.song, srcOf = x => x.v ? x.v.cuts.find(c => c.hit).src : songOf(x).src, id = x => `${x.v?.key ?? ''} > ${x.on.song} ${(x.on.land ?? 0) + 1}`, struck = x => S.hits.has(id(x));
const pic = name => `/frames/${encodeURIComponent(name)}.jpg`, big = t => t[0].toUpperCase() + t.slice(1);
const item = v => { const over = E.run?.over?.[v.key]; return { v, feel: v.feel, on: over ? v.on.find(o => o.song === over.song && (o.land ?? 0) === over.land) ?? { ...over } : v.on[S.pick[v.key] ?? 0] ?? v.on[0] } }, tune = (k, s) => ({ v: null, feel: s.feels?.[0] ?? 'joy', on: { song: k, land: 0 } });
// The place that is open, as an address says it. Somebody who is not signed in has what hit them in this browser only.
const at = () => Ways.address(S.q), mineHere = () => [...S.hits.keys()].map(k => k.startsWith(' > ') ? k.slice(3).replace(/ \d+$/, '') : k.split(' > ')[0]).join(','), asks = q => Ways.address(!IN && q.hit ? { keys: mineHere() } : q), inOrder = () => !!(E.run || S.q.hit || S.q.loose || S.q.keys);
const made = k => { const v = E.voices.find(v => v.key === k), s = E.songs[k]; return v?.on.length ? item(v) : s?.only?.length ? tune(k, s) : null };
function take(d) {
  Object.assign(E, { songs: d.songs, voices: d.voices, lanes: d.lanes, order: d.order, more: d.more, light: d.light, run: d.run, name: d.name, bar: Ways.steady(E.bar, d.bar), saved: d.saved }); Object.assign(E.media, d.media); S.items.clear(); S.rows.clear();
  if (d.mine.length || IN) { S.hits.clear(); for (const m of d.mine) { if (m.do === 'hit') S.hits.set(m.what, [m.from, m.to]); if (m.do === 'unhit') S.hits.delete(m.what); if (m.do === 'song') S.pick[m.voice] = m.pick } } for (const m of waiting()) if (m.do === 'hit') S.hits.set(m.what, [m.from, m.to]);
  S.feed = d.order.map(made).filter(Boolean); if (S.was !== at()) { S.was = at(); S.goes = E.run ? E.run.goes : !!S.q.hit } }
// The next part of a long place comes before you are at the end of this one.
let growing = false; async function grow() { if (!E.more || growing) return; const a = at(), from = E.more; growing = true; const d = await get(`/api/edits?${asks(S.q)}&from=${from}${S.first ? '&at=' + encodeURIComponent(S.first) : ''}`).catch(() => null); growing = false; if (!d || a !== at() || E.more !== from) return; for (const [k, s] of Object.entries(d.songs)) E.songs[k] ??= s; for (const [k, m] of Object.entries(d.media)) E.media[k] ??= m; const had = new Set(E.voices.map(v => v.key)), more = d.order.filter(k => !E.order.includes(k)); E.voices.push(...d.voices.filter(v => !had.has(v.key))); E.order.push(...more); E.more = d.more; S.feed.push(...more.map(made).filter(Boolean)) }
// Down goes on to the next talk or song. In a small place that is where you last were in it, or where people go back to most. A long one brings every talk once
// and then each of them again, and what has an order of its own is gone through in it.
function near(i, d) {
  const n = S.feed.length, step = (i, ok) => { for (let k = 1; k <= n; k++) { const j = ((i + d*k) % n + n) % n; if (ok(S.feed[j])) return j } return i }; if (inOrder()) return step(i, () => true);
  const here = srcOf(S.feed[i]), j = step(i, x => srcOf(x) !== here), there = srcOf(S.feed[j]); if (there === here) return step(i, () => true); if (!E.lanes || E.light) return j; const top = S.feed.findIndex(x => x.v?.top && srcOf(x) === there); return S.last.get(there) ?? (top < 0 ? S.feed.findIndex(x => srcOf(x) === there) : top) }

// ---------- one cut as what one player can do ----------
const lineOf = x => { if (!x.line || x.line.on !== x.on) { x.line = score(x.v, x.on); x.line.on = x.on } return x.line };
const tight = l => l.v ? [Math.max(0, l.hit - 1.4), Math.min(l.len, l.land + 11)] : [0, Math.min(l.len, 15)];
// How much of it repeats, on the clock of the line: what hit you, or what you opened, or all of it. Of a song that is always the cut as it was made.
const depth = () => S.level ?? (song(now()) || struck(now()) ? 'hit' : 'lead'), range = (x, how) => { const l = lineOf(x), had = S.hits.get(id(x)); return song(x) || how === 'lead' ? [0, l.len] : had ?? (how === 'hit' ? tight(l) : [0, l.len]) };
function parts(x, how = S.level) {
  const l = lineOf(x), [from, to] = range(x, how), out = [], land = landOf(x);
  if (song(x)) { const back = how === 'lead' ? Math.min(14, land.a) : 0; return [{ kind: 'song', src: songOf(x).src, a: land.a + (back ? -back : from), b: back ? land.b : land.a + to, at: back ? -back : from }] }
  for (const s of l.spans) { if (s.kind !== 'voice') continue; let cut = Math.max(0, from - s.at); if (cut > .3 && from < l.hit) cut = Math.max(cut, l.hit - .06 - s.at); const a = s.a + cut, b = s.a + Math.min(s.to, to) - s.at; if (b - a > .3) out.push({ kind: 'voice', src: s.src, a, b, at: s.at + cut }) }      // never in the middle of a word: on the line itself
  if (to > l.land + .4) { const skip = Math.max(0, from - l.land); out.push({ kind: 'song', src: songOf(x).src, a: land.a + skip, b: land.a + to - l.land, at: l.land + skip }) } return out }

// ---------- the players ----------
const LEAD_IN = .5, BEFORE = .08, BREATH_ = .28, loudness = s => s.kind === 'voice' ? set(s.src, -20) : set(s.src, -15), ua = navigator.userAgent, SAFARI = /iP(hone|od|ad)/.test(ua) || (/Safari\//.test(ua) && !/Chrom|Android|Firefox|Edg/.test(ua));
const API = new Promise(ok => { window.onYouTubeIframeAPIReady = ok; const s = el('script'); s.src = 'https://www.youtube.com/iframe_api'; document.head.append(s) });
class Deck {
  constructor() {
    this.src = null; this.mode = 'empty'; this.at = 0; this.vol = -1; this.box = el('div', 'deck'); const at = el('div'); this.box.append(at); $('#picture').append(this.box);
    this.ready = API.then(() => new Promise(ok => { this.yt = new YT.Player(at, { width: '100%', height: '100%', host: 'https://www.youtube-nocookie.com', playerVars: { playsinline: 1, controls: 0, disablekb: 1, fs: 0, rel: 0, iv_load_policy: 3, origin: location.origin }, events: { onReady: () => { this.open_ = true; ok() }, onStateChange: e => this.changed(e.data), onError: e => failed(this, e.data), onAutoplayBlocked: () => this === P.deck && blocked() } }) })) }
  changed(s) { if (s === 1 && this.mode === 'opening') { if (Math.abs(this.time() - this.at) > 3) return void setTimeout(() => this.state() === 1 && this.changed(1), 200); this.mode = 'waiting'; this.yt.pauseVideo(); this.yt.seekTo(this.at, true) } if (this === P.deck) turned(s) }
  time() { return this.open_ ? this.yt.getCurrentTime?.() ?? 0 : 0 } state() { return this.open_ ? this.yt.getPlayerState?.() ?? -1 : -1 }
  volume(g) { const v = Math.round(clamp(g, 0, 1)*100); if (v === this.vol || !this.open_) return; if (!v) this.yt.mute(); else if (this.vol <= 0) this.yt.unMute(); this.vol = v; this.yt.setVolume(v) }
  // Opened beforehand: silent, and standing still at its second until it is its turn.
  async open(src, at) { if (this.src === src && Math.abs(this.at - at) < .05) return; const here = this.src === src && this.mode === 'waiting'; this.src = src; this.at = at; if (here) return this.yt.seekTo(at, true); this.mode = 'opening'; this.asked = performance.now(); await this.ready; if (this.src !== src || this.mode !== 'opening') return; this.volume(0); this.yt.loadVideoById({ videoId: src, startSeconds: at }) }
  // It goes on unheard for as long as its picture takes to go.
  rest() { if (this.mode !== 'on') return; this.volume(0); clearTimeout(this.off); this.off = setTimeout(() => { if (this === P.deck || this.mode !== 'on') return; this.mode = 'waiting'; this.at = this.time(); this.yt?.pauseVideo?.() }, 400) }
}
const holds = (d, s) => d.src === s.src && d.mode !== 'failed';
function cue(i, melt) {
  P.turn?.();
  const s = P.list[i], old = P.deck, d = old && (P.decks.length < 2 || holds(old, s)) ? old : P.decks.find(d => holds(d, s)) ?? P.decks.find(d => d.mode === 'empty') ?? P.decks.filter(d => d !== old).sort((a, b) => (a.want ?? 9) < (b.want ?? 9) ? 1 : -1)[0]; Object.assign(P, { i, on: true, wait: true, asked: performance.now(), slow: false, deck: d });
  // A new piece of the same video starts a moment early and unheard, which is also the breath between the two.
  s.from = Math.max(0, s.a - (s.kind !== 'voice' ? 0 : i && d === old ? LEAD_IN : BEFORE));
  // Within one cut the next picture comes when it moves. Until then the last one goes on, unheard, and then one melts into the other.
  if (d !== old) { P.turn = () => { clearTimeout(P.late); P.turn = null; for (const x of P.decks) x.box.classList.toggle('on', x === d); old?.rest() }; old?.volume(0); if (old && melt && P.begun) P.late = setTimeout(P.turn, 700); else P.turn() }
  const same = holds(d, s) && ['on', 'waiting', 'opening'].includes(d.mode), had = d.mode; d.mode = P.begun ? 'on' : 'cued';
  if (!d.open_) { d.src = s.src; d.ready.then(() => P.deck === d && P.list[P.i] === s && cue(i)); return } d.volume(s.kind === 'voice' && i ? 0 : loudness(s));
  if (!P.begun) { d.src = s.src; return d.yt.cueVideoById({ videoId: s.src, startSeconds: s.from }) }
  if (same && had !== 'opening') { if (Math.abs(d.time() - s.from) > .12) d.yt.seekTo(s.from, true); d.yt.playVideo() } else if (!same || Math.abs(d.at - s.from) > .5) { d.src = s.src; d.yt.loadVideoById({ videoId: s.src, startSeconds: s.from }) } }
function play() { const x = now(); P.list = parts(x); P.line = lineOf(x); P.t = P.list[0].at; phase('before'); cue(0); bar() }
const phase = p => { if (body.dataset.phase !== p) body.dataset.phase = p };
// What comes next, nearest first: the song of these words, or the words again, and then the next one. As many as there are players for.
function ahead() {
  if (P.decks.length < 2 || P.wait || P.decks.some(d => d.mode === 'opening' && performance.now() - d.asked < 12000)) return; const s = P.list[P.i], x = now(), lead = (y, how) => y && y !== x ? parts(y, how) : [], side = P.way === 'side' && !S.goes, next = lead(side ? beside(1) : S.feed[near(S.i, 1)], side ? S.level ?? 'hit' : S.goes ? S.level : null), want = [P.list.slice(P.i + 1).find(p => p.src !== s.src), ...(P.i ? [P.list[0]] : []), ...next].filter(p => p && p.src !== s.src).filter((p, i, all) => all.findIndex(q => q.src === p.src) === i).slice(0, P.decks.length - 1);
  for (const d of P.decks) d.want = d === P.deck ? -1 : want.findIndex(p => p.src === d.src); for (const d of P.decks) if (d.want < 0 && d !== P.deck) d.want = 9;
  for (const [i, p] of want.entries()) { const from = Math.max(0, p.a - (p.kind === 'voice' ? BEFORE : 0)), d = P.decks.find(d => holds(d, p)); if (d) { if (d.mode === 'waiting' && Math.abs(d.at - from) > .05) d.open(p.src, from); continue } const free = P.decks.find(d => d.want === 9 && d.mode !== 'on'); if (free) { free.want = i; free.open(p.src, from) } return } }
function tick() {
  const d = P.deck; if (!d?.open_ || !P.on || !P.begun) return; const s = P.list[P.i], st = d.state(), t = d.time(), l = P.line, last = P.i === P.list.length - 1, ms = performance.now();
  if (P.wait) {
    if (ms - P.asked > 9000 && !P.slow) { P.slow = true; hint('YouTube is taking its time.', 6000) } if (st !== 1 || t < s.from - 1.5 || t > s.b) return; P.wait = false; P.turn?.(); P.gap = ms - P.asked; S.failed = 0 }
  if (st !== 1) return; if (t < s.a - 2.5 || t > s.b + 2.5) return void d.yt.seekTo(s.a, true); P.t = s.at + t - s.a;
  // The voice comes in at its first word. The song fades where it is left.
  d.volume(t < s.a - BEFORE - .02 && s.kind === 'voice' ? 0 : loudness(s)*(last && s.kind === 'song' ? clamp((s.b - t)/(song(now()) ? .5 : 1.4), 0, 1) ** 1.4 : 1));
  phase(s.kind === 'voice' ? P.t < l.hit - .1 ? 'before' : 'line' : P.t < 0 ? 'before' : P.t < l.land + 1.6 && !song(now()) ? 'lands' : 'after'); $('#bar i').style.transform = `scaleX(${clamp((P.t - P.zero)/(l.len - P.zero), 0, 1)})`;
  if (!song(now()) && P.t > l.land + 2.5) { if (!S.told.has('hit') && !struck(now())) hint('Press the heart when it hits you. Then only that repeats.', 7000); else if (!S.told.has('next') && P.t > l.land + 13) hint(finger() ? 'Swipe up for the next one.' : 'The arrow down brings the next one.', 6000) }
  if (ms - (P.looked ?? 0) > 400) { P.looked = ms; ahead() }
  if (t < s.b - .04) return; if (last) return round(); if (P.list[P.i + 1].kind !== 'song') return cue(P.i + 1, 1);
  // No sound for a third of a second, and then everything.
  phase('breath'); d.volume(0); P.on = false; const x = now(), i = P.i + 1; setTimeout(() => { if (now() === x && !P.on) cue(i, 1) }, P.decks.length > 1 ? BREATH_*1000 : 0) }
// Where one goes on to the next by itself it comes in what you are in: only the hits, or each with its build-up.
function round() { S.rounds++; if (S.goes) { const j = near(S.i, 1); if (S.feed[j] !== now()) return show(j, 0, S.level) } P.list = parts(now()); if (P.list.length > 1) phase('before'); cue(0, 1) }
function turned(s) { if (s === 1 && !P.begun) { P.begun = true; P.asked = performance.now(); P.deck.mode = 'on' } if (s === 1) { if ($('#hint').classList.contains('door')) hint(''); S.since ||= performance.now() } body.classList.toggle('paused', s === 2 && P.on) }
function blocked() { P.begun = false; hint('Press play in the picture once. After that it goes by itself.', 1e6); $('#hint').classList.add('door') }
function start() { if (P.begun || !P.deck?.open_) return; P.begun = true; P.deck.mode = 'on'; P.asked = performance.now(); P.deck.volume(loudness(P.list[P.i])); P.deck.yt.playVideo() }
const pause = () => { if (!P.begun) return start(); P.deck.state() === 1 ? P.deck.yt.pauseVideo() : P.deck.yt.playVideo() }, finger = () => matchMedia('(pointer: coarse)').matches;
function skip(by) { const s = P.list[P.i]; if (!P.begun || !P.on || P.wait) return; const t = P.deck.time() + by; if (t < s.a && P.i) return cue(P.i - 1); if (t > s.b - .5 && P.i < P.list.length - 1) return cue(P.i + 1); P.deck.yt.seekTo(clamp(t, s.a, s.b - 1), true) }
for (let n = SAFARI ? 1 : 3; n--;) P.decks.push(new Deck()); { const w = new Worker('/cuts/clock.js'); w.onmessage = tick }      // a worker keeps time when this tab lies behind another one
// A video YouTube will not play here: another song after the same words, or on to the next one, and it says so.
function failed(d, code) {
  const { src } = d, x = now(); console.warn('YouTube refused', src, code); d.mode = 'failed'; S.bad.add(src); if (d !== P.deck && !P.list.some(s => s.src === src)) return; if ((S.failed = (S.failed ?? 0) + 1) > 6) return hint('YouTube is not playing anything here right now.', 1e6);
  if (!song(x) && src === songOf(x).src) { const other = x.v.on.filter(o => !S.bad.has(E.songs[o.song]?.src)); if (other.length) { x.on = other[0]; credit(); if (d === P.deck) return play(); P.list = parts(x); P.line = lineOf(x); return bar() } } if (d !== P.deck) return; hint('YouTube will not play this one here.', 3000); if (S.feed.length > 1) show(near(S.i, 1), 1) }

// ---------- moving ----------
function leave() { const x = now(); if (!S.since || !x) return; const secs = Math.round((performance.now() - S.since)/1000); if (secs > 4 && P.begun && IN) keep({ do: 'stay', what: id(x), secs, rounds: S.rounds }); S.since = 0 }
// The picture and what stands under it leave together and come back as the next one.
function glide(x, y, then) { if (calm || !(x || y)) return then(); const both = [$('#frame'), $('#credit')], far = k => `translate(${x*k}%, ${y*k}%)`; P.on = false; P.deck?.volume(0); for (const e of both) e.animate([{ transform: 'none', opacity: 1 }, { transform: far(-7), opacity: 0 }], { duration: 150, easing: 'ease-in', fill: 'forwards' }); setTimeout(() => { then(); for (const e of both) { e.getAnimations().forEach(a => a.cancel()); e.animate([{ transform: far(7), opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 300, easing: 'cubic-bezier(.16, .8, .24, 1)' }) } }, 150) }
function show(i, d = 0, level = null) { leave(); S.i = i; S.level = level && (song(S.feed[i]) && level === 'hit' ? null : level); P.way = 'down'; const x = S.feed[i]; S.cur = x; glide(0, d, () => arrive(x)) }
function sideways(d, key) { const x = key ? found(key) : beside(d); if (!x || keyOf(x) === keyOf(now())) return; tell('side'); leave(); const j = S.feed.indexOf(x), deep = depth() === 'lead'; if (j >= 0 && !E.light && !inOrder()) S.i = j; S.level = deep ? 'lead' : song(x) ? null : 'hit'; P.way = 'side'; S.cur = x; glide(d, 0, () => arrive(x)) }
const found = key => key && (S.feed.find(x => keyOf(x) === key) ?? S.items.get(key)), beside = d => { const r = S.row; if (!r || r.of !== keyOf(now())) return null; const at = r.parts.findIndex(p => p.key === r.of); return found(r.parts[at + d]?.key ?? (d > 0 ? r.next : r.prev) ?? r.parts.at(d > 0 ? 0 : -1)?.key) };
async function arrive(x) {
  Keep.hide(); S.cur = x; S.since = performance.now(); S.rounds = 0; S.last.set(srcOf(x), S.i); credit(); play(); draw(); $('#light').style.backgroundImage = `url("${pic(song(x) ? x.on.song + '-only' : `${x.on.song}-${(x.on.land ?? 0) + 1}`)}")`;
  history.replaceState(null, '', `${HOME}?${[at(), 'at=' + encodeURIComponent(keyOf(x))].filter(Boolean).join('&')}`); if (S.feed.length - S.i < 15) grow(); const r = await row(x); if (now() !== x) return; S.row = r; draw() }
function row(x) { const key = keyOf(x); if (!S.rows.has(key)) S.rows.set(key, get(`/api/row?of=${encodeURIComponent(key)}&${asks(S.q)}`).then(r => { if (!r.of) return null; for (const [k, s] of Object.entries(r.songs)) { E.songs[k] ??= s; if (s.only.length && !S.items.has(k)) S.items.set(k, tune(k, s)) } for (const [k, m] of Object.entries(r.media)) E.media[k] ??= m; for (const v of r.voices) if (v.on.length && !S.items.has(v.key)) S.items.set(v.key, item(v)); return r }).catch(() => null)); return S.rows.get(key) }
function zoom(to) { const x = now(), c = x.v?.cuts.find(c => c.hit); if (to === 'whole') { leave(); return location.href = `/video/${srcOf(x)}?t=${Math.max(0, Math.floor(c ? c.a - 6 : landOf(x).a))}` } S.level = to; play(); draw(); start() }
// Another song after the same words. While they are still said, only what comes after them changes.
function another(d) { const x = now(); if (song(x) || x.v.on.length < 2) return; const n = x.v.on.length, at = (x.v.on.indexOf(x.on) + d + n) % n, was = P.list[P.i]; x.on = x.v.on[at]; S.pick[x.v.key] = at; keep({ do: 'song', voice: x.v.key, pick: at }); credit(); $('#light').style.backgroundImage = `url("${pic(`${x.on.song}-${(x.on.land ?? 0) + 1}`)}")`;
  if (!P.begun) return play(); P.list = parts(x); P.line = lineOf(x); const last = P.list.length - 1; if (was.kind === 'song') { phase('breath'); cue(last, 1) } else P.i = Math.min(P.i, last); bar() }

// ---------- what you keep ----------
// Somebody who is not signed in keeps it in this browser until they are.
const waiting = () => JSON.parse(localStorage.waiting ?? '[]'), keep = v => IN ? send('/api/mine', v, { keepalive: true }).catch(e => { if (e.enter) hint('You are signed out.', 9000, 'Sign in', enter); else hint(e.message, 4000) }) : v.do === 'song' || v.do === 'stay' ? null : (localStorage.waiting = JSON.stringify([...waiting().filter(m => m.what !== v.what), ...(v.do === 'hit' ? [v] : [])].slice(-40)), v.do === 'hit' && hint('Kept in this browser.', 12000, 'Sign in to have it everywhere', enter));
const enter = () => location.href = '/enter?to=' + encodeURIComponent('/' + location.search);
function hit() {
  const x = now(), k = id(x), l = lineOf(x), t = P.t, had = S.hits.has(k); tell('hit'); if (!IN) hint('');
  if (had) { S.hits.delete(k); keep({ do: 'unhit', what: k }) } else { let [from, to] = tight(l); if (l.v && t < l.hit - 1) from = Math.max(0, (l.spans.findLast(s => s.kind === 'voice' && s.at <= t + .3)?.at ?? l.hit) - .4); to = Math.min(l.len, Math.max(to, t + 4)); if (song(x)) [from, to] = [0, l.len]; S.hits.set(k, [from, to]); S.level = null; keep({ do: 'hit', what: k, from: +from.toFixed(2), to: +to.toFixed(2), when: +t.toFixed(2) }) }
  // The round that is on ends where the new one does. The next one starts there.
  const end = P.list.at(-1), next = parts(x).at(-1); if (end?.src === next.src && end.kind === next.kind) end.b = Math.max(next.b, P.i === P.list.length - 1 && !P.wait ? P.deck.time() : 0); E.saved = S.hits.size; bar(); nav(); draw(); Press.beat($('#hit'), !had); if (had) return Keep.hide(); teach() }
// That there is more than one press is said until somebody has done it, three times at most.
function teach() { const x = now(); if (!IN || S.told.has('keep') || (S.taught = (S.taught ?? 0) + 1) > 3) return; setTimeout(() => now() === x && !over() && !S.told.has('keep') && hint('Press the heart twice and it goes into a collection. Hold it to choose which.', 6000), 1500) }

// ---------- on screen ----------
let hintT; function hint(text, ms = 5000, act, does) { const h = $('#hint'); clearTimeout(hintT); h.classList.toggle('on', !!text); h.classList.remove('door', 'late'); if (!text) return; h.replaceChildren(text); if (act) { const b = el('button', '', act); b.onclick = () => { h.classList.remove('on'); does() }; h.append(b) } hintT = setTimeout(() => h.classList.remove('on'), ms) }
const tell = k => { if (S.told.has(k)) return; S.told.add(k); localStorage.told = JSON.stringify([...S.told]); $('#hint').classList.remove('on') };
function credit() { const x = now(), s = songOf(x); $('#who').textContent = x.v?.who ?? s.title; $('#who').title = song(x) ? 'The whole song' : 'The whole talk, from here'; $('#know').textContent = x.v?.need ?? ''; $('#song').textContent = x.v ? `${s.title}, ${s.by}` : s.by; $('#song').title = s.credit?.replaceAll(' | ', '\n') ?? 'The whole song'; for (const b of ['#prev-song', '#next-song']) $(b).hidden = !(x.v?.on.length > 1); nav(); document.title = `${x.v?.who ?? s.title}, Recomposer` }
function bar() { const x = now(), l = lineOf(x), had = struck(x) && (song(x) ? [0, l.len] : S.hits.get(id(x))), first = P.list[0]?.at ?? 0; P.zero = song(x) ? Math.min(0, first) : first > 1 && P.list.length > 1 && depth() === 'lead' ? first : 0; const at = t => clamp((t - P.zero)/(l.len - P.zero), 0, 1)*100 + '%', b = $('#bar b'); $('#bar u').hidden = !(l.land || P.zero < 0); $('#bar u').style.left = at(l.land); b.hidden = !had; if (had) { b.style.left = at(had[0]); b.style.width = `calc(${at(had[1])} - ${at(had[0])})` } $('#hit').setAttribute('aria-pressed', !!had) }
// Above stands where you can go: everything, the few places you use most, what hit you, and behind the dots all the others. What has an order of its own says
// where you are in it, and whether it goes on by itself.
const dots = el('button', '', '…'); dots.id = 'dots'; dots.title = 'Where to, T'; dots.setAttribute('aria-label', 'Where to'); dots.onclick = () => { dots.blur(); where() };
function nav() { Ways.strip($('#feels'), { q: S.q, name: E.name, bar: E.bar ?? [], saved: S.hits.size, run: E.run, dots, go: q => into(q), open: where }); $('#turn').hidden = !(inOrder() || S.goes); $('#turn span').textContent = `${S.i + 1} of ${E.more ? 'many' : S.feed.length}`; $('#goes').setAttribute('aria-pressed', S.goes) }
function where() { Ways.sheet({ q: S.q, go: async (q, same) => { if (!same) return into(q); E.bar = Ways.steady(E.bar, await get('/api/bar').catch(() => null)); nav() }, anchor: dots, finger: finger(), plain: !IN, library: IN && (a => { leave(); location.href = '/library' + (a ? '?' + a : '') }) }) }
async function goOn() { S.goes = !S.goes; nav(); hint(S.goes ? 'One goes on to the next by itself.' : 'Each one comes round again until you go on.', 2600); if (E.run?.mine) { E.run.goes = S.goes; send('/api/collect', { do: 'goes', key: E.run.key, on: S.goes }).catch(e => hint(e.message, 3000)) } }
function draw() {
  marks(); const r = S.row, x = now(), mine = r && r.parts.some(p => p.key === r.of) && keyOf(x) === r.of, l = depth(); for (const b of document.querySelectorAll('#lane nav button')) b.classList.toggle('on', b.dataset.level === l); $('#lane [data-level=whole]').textContent = song(x) ? 'Whole song' : 'Whole talk'; about(); $('#lane > div').style.visibility = mine ? '' : 'hidden'; if (!mine) return;
  const alone = r.parts.length < 2 && !r.next; $('#before').style.visibility = $('#after').style.visibility = alone ? 'hidden' : '';
  $('#graph').innerHTML = Row.strip(r, Row.hit(S.hits)); if (r.parts.length > 1 && S.told.has('next') && !S.told.has('side')) setTimeout(() => now() === x && !S.told.has('side') && hint(finger() ? `Swipe sideways for the next hit ${song(x) ? 'of this song' : 'from ' + (r.who || 'here')}.` : `Shift and the arrow right bring the next hit ${song(x) ? 'of this song' : 'from ' + (r.who || 'here')}.`, 7000), 9000) }

// What it is about stands over the graph: the one that plays, or the one you point at.
function about(p) { const x = now(); $('#about').textContent = song(x) ? '' : (p ?? x.v).title ?? ''; $('#about').disabled = !(S.row?.parts.length > 1); $('#about').classList.toggle('other', !!p && p.key !== keyOf(x)); for (const r of document.querySelectorAll('#graph [data-key]')) r.classList.toggle('over', r.dataset.key === p?.key) }
const under = e => { const r = S.row, b = $('#graph').getBoundingClientRect(), t = (e.clientX - b.x)/b.width*r.dur; return r.parts.reduce((m, p) => Math.abs(p.a - t) < Math.abs(m.a - t) ? p : m) };

// ---------- where it belongs, and everything in one talk ----------
// Another part of the library takes the place of this one.
async function into(q, key) { const d = await get(`/api/edits?${asks(q)}${key ? '&at=' + encodeURIComponent(key) : ''}`).catch(e => (hint(e.message, 4000), null)); if (!d) return false; if (!d.order.length) return hint('Nothing is in there yet.', 3000), false; leave(); S.q = q; S.first = key; S.row = null; S.last.clear(); take(d); S.i = 0; const i = key ? S.feed.findIndex(x => keyOf(x) === key) : 0; if (IN && at()) keep({ do: 'go', what: at() }); show(Math.max(0, i), 1); return true }
function putIn(near = $('#putin')) { if (!IN) return enter(); Keep.sheet({ of: keyOf(now()), anchor: near, finger: finger(), say: t => hint(t, 4000), done: kept, more: [['More like this', alike], ['Ask Claude to change it', wish], ['Share it', share]] }) }
// In which collections this one is: the mark beside the heart is lit then, and says which.
const kept = () => { S.rows.clear(); row(now()).then(r => { if (r?.of !== keyOf(now())) return; S.row = r; draw() }) };
const marks = () => { const r = S.row; Keep.mark($('#putin'), r?.of, r && r.of === keyOf(now()) ? r.kept ?? [] : undefined) };
// What goes with this one, from everywhere in the library
const alike = () => into({ like: keyOf(now()) });
const sheet = $('#sheet'), field = $('#sheet input'), T = { at: -1, seen: [] };
function openSheet(kind, says, near) {
  T.kind = kind; T.at = -1; sheet.className = kind; field.value = ''; field.placeholder = says; field.setAttribute('aria-label', says); sheet.setAttribute('aria-label', says); list(); const b = near.getBoundingClientRect(); sheet.style.setProperty('--x', clamp(b.x + b.width/2 - 250, 12, innerWidth - 512) + 'px'); sheet.style.setProperty('--b', innerHeight - b.y + 8 + 'px'); field.disabled = finger(); sheet.showModal(); field.disabled = false; $('#sheet ul .on')?.scrollIntoView({ block: 'center' }); if (!finger()) field.focus() }
function list() {
  if (T.kind === 'index') { T.seen = Row.within(S.row, field.value); T.at = Math.min(T.at, T.seen.length - 1); return $('#sheet ul').replaceChildren(...Row.lines(S.row, field.value, T.at, picked, Row.hit(S.hits))) }
  const own = field.value.trim(); T.seen = own ? [own] : WISH[song(now()) ? 'song' : 'talk']; $('#sheet ul').replaceChildren(...T.seen.map((t, i) => { const li = el('li', i === T.at ? 'at' : ''), b = el('button', 'to', t); if (own) b.append(el('small', '', 'Ask')); b.onclick = () => wished(t); li.append(b); return li })) }
// Everything in the talk you are in, by what it is about. What you choose plays in the level you are in.
function index() { if (!sheet.open && now().v && S.row?.parts.length > 1) openSheet('index', 'Find something in here', $('#lane')) }
const jump = p => { const r = S.row; if (p.key !== r.of) sideways(r.parts.indexOf(p) < r.parts.findIndex(q => q.key === r.of) ? -1 : 1, p.key) }, picked = p => { sheet.close(); jump(p); start() };
// What Claude should change about the cut you are in. A tap on what is said most often, or your own words. It is kept until Claude has done it, and
// the answer shows up here.
const WISH = { talk: ['It begins too late', 'It ends too soon', 'Make it shorter', 'Find more like this'], song: ['It opens up too early', 'It opens up too late', 'Take another part of it', 'Find more like this'] };
function wish() { if (sheet.open) return; T.key = keyOf(now()); openSheet('wish', 'What should be different?', $('#putin')) }
async function wished(text) { if (!text.trim()) return; sheet.close(); try { const r = await send('/api/ask', { text, key: T.key }); S.asked.add(r.id); S.quick = Date.now() + 900000; const way = () => { leave(); location.href = '/account#claude' }; r.claude ? hint('Kept for Claude. You hear about it here.', 9000, 'Open Claude now', () => window.open(r.link, '_blank', 'noopener')) : r.claude === 0 ? hint('Kept for Claude on your computer.', 9000, 'Do it from here', way) : hint('Kept. Claude does it once it is connected.', 9000, 'Connect Claude', way) } catch (e) { e.enter ? hint('Sign in to ask Claude.', 9000, 'Sign in', enter) : hint(e.message, 4000) } }
// What is still open, and what Claude has said since. An answer to something from this page is said right here, the others wait in the library.
function answers(mine) {
  const open = new Map(), said = new Map(); for (const m of mine) if (m.do === 'ask') open.set(m.id, m); else if (m.do === 'asked') { if (open.delete(m.id) && m.said) said.set(m.id, m) } else if (m.do === 'read') said.delete(m.id);
  S.open = [...open.values()].some(m => Date.now() - Date.parse(m.at + 'Z') < 900000); const told = [...said.values()].findLast(m => S.asked.has(m.id)); if (told) { S.asked.delete(told.id); said.delete(told.id); keep({ do: 'read', id: told.id }); const k = told.keys?.[0]; hint(told.said, 15000, k ? 'Play it' : '', k && (() => location.href = '/?' + new URLSearchParams({ keys: told.keys.join(','), at: k }))) }
  const l = $('#ways a[href="/library"]'); if (l) { l.replaceChildren('Library'); if (said.size) { const n = el('b', '', said.size); n.setAttribute('aria-label', `${said.size === 1 ? 'One answer' : said.size + ' answers'} from Claude`); l.append(n) } } }
const share = () => { const x = now(), c = x.v?.cuts.find(c => c.hit); if (sheet.open) sheet.close(); leave(); location.href = `/video/${srcOf(x)}?t=${Math.floor(c ? c.a : landOf(x).a)}&share=${encodeURIComponent(keyOf(x))}` };
field.oninput = () => { T.at = field.value.trim() ? 0 : -1; list() }; sheet.onclick = e => { if (e.target === sheet) sheet.close() };
field.onkeydown = e => { const k = e.key; if (k === 'ArrowDown' || k === 'ArrowUp') { e.preventDefault(); T.at = clamp(T.at + (k === 'ArrowDown' ? 1 : -1), 0, T.seen.length - 1); list(); $('#sheet .at')?.scrollIntoView({ block: 'nearest' }) } else if (k === 'Enter') { e.preventDefault(); const x = T.kind === 'index' ? T.seen[Math.max(0, T.at)] : field.value.trim() || T.seen[T.at]; if (x) T.kind === 'index' ? picked(x) : wished(x) } };
// Something lies over the page, so that keys and swipes are not meant for the player.
const over = () => sheet.open || Ways.isOpen() || Keep.isOpen();

// ---------- what you press ----------
// The heart: one press says that it hits, two put it in the collection used last as well, and a long one brings all of them up. The mark beside it opens the
// sheet with everything. Only these two do that: the picture is YouTube's, and what somebody presses there belongs to its player.
const hand = (x, y) => { if (!IN) return void hint('It goes into a collection once you are signed in.', 9000, 'Sign in', enter); const it = now(); tell('keep'); return { of: keyOf(it), x, y, from: true, box: $('main'), pic: pic(song(it) ? it.on.song + '-only' : 'v-' + it.v.key), say: t => hint(t, 4000), still: () => now() === it, done: kept, more: () => putIn($('#hit')) } };
const again = (...m) => { const h = hand(...m); if (h) Keep.again(h) }, held = b => ({ pull: true, at: () => Press.middle(b), soon: () => IN && Keep.soon(keyOf(now())), hold: (x, y) => { const h = hand(x, y); return h && Keep.reach(h) }, menu: () => IN && putIn(b) }); let was = null;
Press.on($('#hit'), { ...held($('#hit')), tap: (x, y, two) => { const k = id(now()); if (!two) { was = S.hits.get(k); return hit() } if (!S.hits.has(k) && was) { S.hits.set(k, was); keep({ do: 'hit', what: k, from: +was[0].toFixed(2), to: +was[1].toFixed(2) }); E.saved = S.hits.size; bar(); nav(); draw(); Press.beat($('#hit'), true) } again(...Press.middle($('#hit'))) } });
Press.on($('#putin'), { ...held($('#putin')), tap: () => putIn() }); $('#putin').hidden = !IN;
// A line in the list of a talk can be held as well.
Keep.holds($('#sheet ul'), { at: t => IN && t.closest?.('[data-key]'), pic: e => Row.face(S.row, e.dataset.key), say: t => hint(t, 4000), done: (e, k) => k === keyOf(now()) && kept() });
const quiet = f => e => { e.currentTarget.blur(); f(e) }; $('#goes').onclick = quiet(goOn); $('#down').onclick = quiet(() => { step(1) }); $('#before').onclick = quiet(() => sideways(-1)); $('#after').onclick = quiet(() => sideways(1)); $('#prev-song').onclick = quiet(() => another(-1)); $('#next-song').onclick = quiet(() => another(1)); $('#who').onclick = quiet(() => zoom('whole')); $('#song').onclick = quiet(() => { leave(); location.href = `/video/${songOf(now()).src}` }); for (const b of document.querySelectorAll('#lane nav button')) b.onclick = quiet(() => zoom(b.dataset.level));
$('#graph').onpointermove = e => e.pointerType === 'mouse' && S.row && about(under(e)); $('#graph').onpointerleave = () => about(); for (const [b, d] of [['#before', -1], ['#after', 1]]) { $(b).onpointerenter = e => { const y = e.pointerType === 'mouse' && beside(d); if (y) about({ key: keyOf(y), title: y.v?.title }) }; $(b).onpointerleave = () => about() }
$('#graph').onclick = quiet(e => jump(under(e))); $('#about').onclick = quiet(index);
let busy = 0; function step(d) { if (performance.now() - busy < 420) return; busy = performance.now(); tell('next'); show(near(S.i, d), d); start() } const side = d => { if (performance.now() - busy < 420) return; busy = performance.now(); sideways(d); start() };
let sum = 0, rest; addEventListener('wheel', e => { if (over()) return; const across = Math.abs(e.deltaX) > Math.abs(e.deltaY) || e.shiftKey, by = across ? e.deltaX || e.deltaY : e.deltaY; clearTimeout(rest); rest = setTimeout(() => sum = 0, 160); sum += by; if (Math.abs(sum) > 50 && Math.abs(sum) < 1e5) { across ? side(Math.sign(sum)) : step(Math.sign(sum)); sum = 1e6*Math.sign(sum) } }, { passive: true });
let x0, y0, t0; addEventListener('touchstart', e => { [x0, y0, t0] = e.touches.length > 1 || e.target.closest('#feels, dialog, #ways, #saved, #reach') ? [null] : [e.touches[0].clientX, e.touches[0].clientY, performance.now()] }, { passive: true }); addEventListener('touchend', e => { if (x0 == null || over()) return; const dx = x0 - e.changedTouches[0].clientX, dy = y0 - e.changedTouches[0].clientY; if (performance.now() - t0 > 900) return; if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy)*1.3) side(Math.sign(dx)); else if (Math.abs(dy) > 48) step(Math.sign(dy)) }, { passive: true });
const KEYS = [['Next, back', '↓ ↑'], ['Next one in here', 'Shift → ←'], ['Everything in here', 'G'], ['Hit, build-up, whole', '1 2 3'], ['This hits', 'The heart, Enter'], ...(IN ? [['Into the collection used last', 'The heart twice, Shift P'], ['Choose a collection', 'Hold the heart, P']] : []), ['Another song after it', '→ ←'], ['Back or on 5 seconds', 'J L'], ['Pause', 'Space'], ['Where to', 'T'], ['More like this', 'M'], ['Goes on by itself', 'A'], ...(IN ? [['Ask Claude to change it', 'C'], ['Share this one', 'S'], ['Library, search', '/']] : [])]; $('#help').append(...KEYS.map(([what, key]) => { const p = el('p', '', what); p.append(el('kbd', '', key)); return p })); $('#help').onclick = () => $('#help').hidden = true;
addEventListener('keydown', e => {
  if (over() || e.ctrlKey || e.metaKey || e.altKey) return; const k = e.key.length > 1 ? e.key : e.key.toLowerCase(), does = f => { e.preventDefault(); f() }; if (!$('#help').hidden) return does(() => $('#help').hidden = true); if ((k === ' ' || k === 'Enter') && e.target.closest?.('button, a')) return;
  const act = ({ ArrowDown: () => step(1), PageDown: () => step(1), ArrowUp: () => step(-1), PageUp: () => step(-1), ArrowRight: () => e.shiftKey ? side(1) : another(1), ArrowLeft: () => e.shiftKey ? side(-1) : another(-1), ' ': pause, k: pause, Enter: hit, h: hit, 1: () => zoom('hit'), 2: () => zoom('lead'), 3: () => zoom('whole'), j: () => skip(-5), l: () => skip(5), t: where, '#': where, g: index, m: alike, a: goOn, p: () => IN && (e.shiftKey ? again(...Press.middle($('#hit'))) : putIn()), c: () => IN && wish(), s: () => IN && share(), '/': () => IN && (leave(), location.href = '/library' + (at() ? '?' + at() : '')), '?': () => $('#help').hidden = false })[k]; if (act) does(act) });
// After a click into YouTube's player the keys belong to it. They come back here, unless somebody went in there with the Tab key.
let tabbed = false; addEventListener('keydown', e => tabbed = e.key === 'Tab', true); addEventListener('blur', () => setTimeout(() => { if (document.activeElement?.tagName === 'IFRAME' && !tabbed) window.focus() }, 250));

// ---------- start ----------
// Flow opens on the cut you are in, and the library on the place that plays.
const link = (text, to) => { const a = el('a', '', text); a.href = to; if (to === '/flow') a.onpointerdown = a.onkeydown = () => a.href = to + location.search; if (to === '/library') a.onpointerdown = a.onkeydown = () => a.href = to + (at() ? '?' + at() : ''); return a }; $('#ways').append(...(IN ? [...('wide' in document.documentElement.dataset && matchMedia('(min-width: 1000px)').matches ? [link('Flow', '/flow'), link('Edits', '/edits')] : []), link('Library', '/library'), document.documentElement.dataset.claude === 'no' ? link('Connect Claude', '/account#claude') : link('Account', '/account')] : [link('Sign in', '/enter?to=/'), link('About', '/')]));
// It begins with the one the address names, or goes on where you were half an hour ago.
const first = d => { const last = d.mine.findLast(m => m.do === 'stay'), key = HERE.get('at') ?? (last && Date.now() - Date.parse(last.at + 'Z') < 1.8e6 ? last.what : null), i = S.feed.findIndex(x => keyOf(x) === key || id(x) === key || (song(x) && x.on.song.startsWith(key + '~'))); show(Math.max(0, i)); if (i < 0 && HERE.get('at')) elsewhere(HERE.get('at')) };
// Opened on a hit that is not in this part of the library: its row brings it.
async function elsewhere(key) { const r = await get('/api/row?of=' + encodeURIComponent(key)).catch(() => null); if (!r?.of) return; S.cur = { v: null, on: { song: '', land: 0 } }; for (const [k, s] of Object.entries(r.songs)) { E.songs[k] ??= s; if (s.only.length) S.items.set(k, tune(k, s)) } Object.assign(E.media, { ...r.media, ...E.media }); for (const v of r.voices) if (v.on.length) S.items.set(v.key, item(v)); const x = found(r.of); if (x) arrive(x) }
(async () => {
  if (IN) for (const m of waiting()) await send('/api/mine', m).then(() => localStorage.removeItem('waiting')).catch(() => {});
  S.first = HERE.get('at') ?? undefined; const d = await get(`/api/edits?${asks(S.q)}${S.first ? '&at=' + encodeURIComponent(S.first) : ''}`); take(d); if (!S.feed.length) return location.replace(at() ? HOME : '/library');
  first(d); if (IN) answers(d.mine); hint('Headphones on, then press play.', 1e6); $('#hint').classList.add('door');
  // Something was kept on another device, or by Claude: it is here a moment later, and what you are in goes on.
  let v = (await get('/api/version').catch(() => ({}))).v; const look = async () => { if (document.hidden || !IN) return; const n = (await get('/api/version').catch(() => ({ v }))).v; if (n === v) return; v = n; const x = now(), was = keyOf(x), old = E.light && { ...E, feed: S.feed }, d = await get(`/api/edits?${asks(S.q)}&at=${encodeURIComponent(was)}`).catch(() => null); if (!d || now() !== x) return; answers(d.mine); take(d); let i = S.feed.findIndex(y => keyOf(y) === was);
    // A long feed stays as it is, in the order you are going through it. Only what has changed in it comes anew.
    if (old && E.light) { const fresh = new Map(S.feed.map(y => [keyOf(y), y])); for (const [k, s] of Object.entries(old.songs)) E.songs[k] ??= s; E.voices.push(...old.voices.filter(v => !fresh.has(v.key))); Object.assign(E, { order: old.order, more: old.more }); S.feed = old.feed.map(y => fresh.get(keyOf(y)) ?? y); i = S.feed.findIndex(y => keyOf(y) === was) }
    if (i >= 0) { S.i = i; const y = S.feed[i]; if (JSON.stringify([y.v?.cuts, y.on]) === JSON.stringify([x.v?.cuts, x.on])) S.feed[i] = x; else S.cur = y } nav(); bar(); row(now()).then(r => { S.row = r; draw() }) };
  let last = Date.now(); setInterval(() => { if (Date.now() - last > (Date.now() < (S.quick ?? 0) || S.open ? 11000 : 59000)) { last = Date.now(); look() } }, 4000); addEventListener('visibilitychange', () => { if (document.hidden) leave(); else { S.since ||= performance.now(); look() } }); addEventListener('pagehide', leave) })().catch(e => hint(e.message, 1e6, 'Load it again', () => location.reload()));
