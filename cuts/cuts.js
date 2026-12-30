/* The hits in YouTube's own player. Every one is a clip of its own: a line from a talk with what leads up to it, or a song where it lands. One plays at a time, you
   see it whole, and nothing lies over it. So it works on a phone, and on a page that is open to everybody.
   Sideways is the next one in the same line. In a video that is its next chapter, and in a collection the next step, where talks and songs come one after the other.
   Up and down is another video, or another collection.
   What plays stands alone: the picture, who it is, what it is about, and the heart. Everything else opens with the three dots.
   Everything in one video is only another second of it: the next chapter, the hit alone, what builds up to it, the full video. Nothing of that is loaded again,
   and what belongs to both just goes on. What comes from another video is opened beforehand, silent, and stands there waiting. Safari only lets a player begin
   that you have touched, so there it is a single one, and another video takes as long as it takes to load. */
const $ = s => document.querySelector(s), body = document.body, el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e };
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), db = x => 10 ** (x/20);      // score.js counts with these
// IN: somebody is signed in, or it is the app on their computer. OWN: the picture itself may take the hand of its owner. For everybody else it is YouTube's.
const SITE = document.documentElement.dataset, IN = SITE.site !== 'out', OWN = !SITE.site || 'wide' in SITE, HERE = new URLSearchParams(location.search), HOME = location.pathname, calm = matchMedia('(prefers-reduced-motion: reduce)').matches, finger = () => matchMedia('(pointer: coarse)').matches;
// On a phone everything stands below the picture, or beside it when the phone lies down.
const fixed = matchMedia('(max-width: 860px) and (orientation: portrait), (max-height: 560px) and (orientation: landscape)');
// YouTube refuses the music of the big labels on a page whose address is a bare number. So a phone goes on to the name of the computer, where it can find that.
if (SITE.name && /^[\d.]+$/.test(location.hostname)) { const to = location.href.replace(location.hostname, SITE.name); fetch(new URL('/api/hello', to), { mode: 'no-cors', signal: AbortSignal.timeout?.(4000) }).then(() => location.replace(to), () => {}) }
const BROKE = 'The connection broke off.', broke = () => { throw new Error(BROKE) }, answer = async r => { const j = await r.json().catch(() => null); if (!r.ok || !j) throw Object.assign(new Error(j?.error ?? (r.ok ? BROKE : 'That did not work. Try it once more.')), { enter: j?.enter }); return j }, get = u => fetch(u).then(answer, broke), send = (u, v, more) => fetch(u, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(v), ...more }).then(answer, broke);
const S = { feed: [], i: 0, cur: null, hits: new Map(), q: Ways.read(location.search), goes: false, auto: { hit: true, ...JSON.parse(localStorage.auto ?? '{}') }, was: null, level: null, items: new Map(), rows: new Map(), known: new Map(), row: null, last: new Map(), stood: new Map(), since: 0, came: 0, rounds: 0, bad: new Set(), fell: new Map(), asked: new Set(), taught: {}, told: new Set(JSON.parse(localStorage.told ?? '[]')) };
const P = { decks: [], deck: null, begun: false, on: false, wait: false, list: [], i: 0, t: 0 };

// ---------- which one ----------
// key says which cut it is, v is a line from a talk and s a song at one of its places.
const now = () => S.cur, song = x => !x.v, cutOf = x => x.v ? x.v.cuts.find(c => c.hit) : { src: x.s.src, ...x.s.only[0] }, srcOf = x => cutOf(x).src, titleOf = x => (x.v ?? x.s).title ?? '', whoOf = x => x.v ? x.v.who : x.s.by, face = x => x.v ? 'v-' + x.key : x.key + '-only', pic = name => `/frames/${encodeURIComponent(name)}.jpg`;
// What somebody pressed the heart for. An older one names the song that lay under the words then, and it still counts for the words.
const id = x => x.v ? `${x.key} > - 1` : ` > ${x.key} 1`, keyIn = what => what.startsWith(' > ') ? what.slice(3).replace(/ \d+$/, '') : what.split(' > ')[0], hearts = x => [...S.hits.keys()].filter(k => x.v ? k.startsWith(x.key + ' > ') : k === id(x)), struck = x => hearts(x).length > 0;
// The place that is open, as an address says it. Somebody who is not signed in has what hit them in this browser only.
const at = () => Ways.address(S.q), mineHere = () => [...new Set([...S.hits.keys()].map(keyIn))].join(','), asks = q => Ways.address(!IN && q.hit ? { keys: mineHere() } : q), place = (q, more = '') => get(`/api/edits?${asks(q)}${more}`), from = key => key ? '&at=' + encodeURIComponent(key) : '';
// A line is what has an order of its own: a collection, what hit them, what somebody chose. In one of those sideways goes from step to step.
const lined = () => !!(E.run || S.q.hit || S.q.loose || S.q.keys), sort = () => S.q.hit ? 'hit' : at() || 'all';
const made = (k, d = E) => { const v = d.voices.find(v => v.key === k), s = d.songs[k]; return v ? { key: k, v } : s?.only?.length ? { key: k, s } : null };
// old: it was asked for a while ago, so it knows less than the page does about what they did since.
function take(d, old) {
  Object.assign(E, { songs: d.songs, voices: d.voices, lanes: d.lanes, order: d.order, more: d.more, light: d.light, run: d.run, name: d.name, bar: Ways.steady(E.bar, d.bar) }); Object.assign(E.media, d.media); S.items.clear(); S.rows.clear(); S.known.clear();
  if (!old) { if (d.mine.length || IN) { S.hits.clear(); for (const m of d.mine) { if (m.do === 'hit') S.hits.set(m.what, [m.from, m.to]); if (m.do === 'unhit') S.hits.delete(m.what) } } for (const m of waiting()) if (m.do === 'hit') S.hits.set(m.what, [m.from, m.to]) }
  S.feed = d.order.map(k => made(k)).filter(Boolean); for (const s of d.run?.steps ?? []) for (const a of s.all ?? []) { const x = made(a.key); if (x) S.items.set(a.key, x) }
  if (S.was !== at()) { S.was = at(); S.goes = d.run ? d.run.goes : !!S.auto[lined() ? sort() : 'all'] } }
// The next part of a long place comes before you are at the end of this one.
let growing = false; async function grow() { if (!E.more || growing) return; const a = at(), n = E.more; growing = true; const d = await place(S.q, `&from=${n}${from(S.first)}`).catch(() => null); growing = false; if (!d || a !== at() || E.more !== n) return; for (const [k, s] of Object.entries(d.songs)) E.songs[k] ??= s; for (const [k, m] of Object.entries(d.media)) E.media[k] ??= m; const had = new Set(E.voices.map(v => v.key)), more = d.order.filter(k => !E.order.includes(k)); E.voices.push(...d.voices.filter(v => !had.has(v.key))); E.order.push(...more); E.more = d.more; S.feed.push(...more.map(k => made(k)).filter(Boolean)) }
// Down goes on to the next talk or song. In a small place that is where you last were in it, or where people go back to most. A long one brings every talk once
// and then each of them again.
function near(i, d) {
  const n = S.feed.length, step = (i, ok) => { for (let k = 1; k <= n; k++) { const j = ((i + d*k) % n + n) % n; if (ok(S.feed[j])) return j } return i };
  const here = srcOf(S.feed[i]), j = step(i, x => srcOf(x) !== here); return srcOf(S.feed[j]) === here ? step(i, () => true) : best(j) }
const best = j => { if (!E.lanes || E.light) return j; const there = srcOf(S.feed[j]), top = S.feed.findIndex(x => x.v?.top && srcOf(x) === there); return S.last.get(there) ?? (top < 0 ? S.feed.findIndex(x => srcOf(x) === there) : top) };
// Which one of it plays then: the chapter they were in, if they have been there. What goes on by itself goes through a new video from its first chapter on.
const enters = j => { const x = S.feed[j], src = x && srcOf(x), r = S.goes && !S.last.has(src) && S.known.get(src); return E.light && found(S.stood.get(j)) || r && found(r.parts[0]?.key) || x };
// Sideways from this one, round and round in what it is in: the chapters of this video, or the steps of a line. Only from a video with a single one it goes on to the
// next of its kind.
const found = key => key && (S.feed.find(x => x.key === key) ?? S.items.get(key)), nth = () => S.row?.parts.findIndex(p => p.key === now().key) ?? -1;
function beside(d) { if (lined()) { const n = S.feed.length; return n > 1 ? S.feed[(S.i + d + n) % n] : null } const r = S.row, i = nth(), n = r?.parts.length; return i < 0 ? null : found(n > 1 ? r.parts[(i + d + n) % n].key : d > 0 ? r.next : r.prev) }

// ---------- one clip as what one player can do ----------
// A line from a talk is a few pieces of one video, and one of them is its hit. at: where a piece begins on the clock of the clip, which knows no gaps.
const lineOf = x => x.line ??= (() => { let at = 0; const all = (x.v?.cuts ?? [{ ...cutOf(x), hit: true }]).map(c => { const p = { kind: x.v ? 'voice' : 'song', src: c.src, a: c.a, b: c.b, hit: !!c.hit, at }; at += c.b - c.a; return p }); return { all, hit: all.find(p => p.hit).at, len: at } })();
// How much of it plays: the hit alone, or with everything that leads up to it. A song and what hit somebody are the hit, until they open it. whole is the full
// video, from its first second to just before YouTube shows other ones at its end. In there it goes on wherever they are (t), or at the second the list says.
const depth = (x = now(), level = S.level) => level ?? (song(x) || struck(x) ? 'hit' : 'lead'), INTO = 14, END = .8, opens = x => { const p = S.known.get(srcOf(x))?.parts.find(p => p.key === x.key); return p?.from ?? cutOf(x).a };
function parts(x, how, t) {
  if (how === 'whole') { const { src } = cutOf(x), long = (S.known.get(src)?.dur || (P.deck?.src === src && P.deck.long())) || 1e6; return [{ kind: song(x) ? 'song' : 'voice', src, a: 0, b: long - END, at: 0, whole: true, to: t ?? opens(x) }] }
  const { all } = lineOf(x), out = []; if (song(x)) { const back = how === 'lead' ? Math.min(INTO, all[0].a) : 0; return [{ ...all[0], a: all[0].a - back, at: -back }] }
  for (const p of how === 'hit' ? all.filter(p => p.hit) : all) { const l = out.at(-1); if (l && l.src === p.src && Math.abs(l.b - p.a) < .06) l.b = p.b; else out.push({ ...p }) } return out }
// Sideways in a talk you stay in what you are in: hit after hit, or each with its build-up. In a line every step comes as it is, until somebody chose.
const keeps = x => lined() || depth() === 'whole' ? S.level : depth() === 'lead' ? 'lead' : song(x) ? null : 'hit';

// ---------- the players ----------
// Words stand a little lower than music: that is how loud they seem next to each other. YouTube says how loud every video is.
const LEAD_IN = .5, BEFORE = .08, loudness = s => set(s.src, s.kind === 'voice' ? -18 : -16), ua = navigator.userAgent, SAFARI = /iP(hone|od|ad)/.test(ua) || (/Safari\//.test(ua) && !/Chrom|Android|Firefox|Edg/.test(ua));
const API = new Promise(ok => { window.onYouTubeIframeAPIReady = ok; const s = el('script'); s.src = 'https://www.youtube.com/iframe_api'; document.head.append(s) });
class Deck {
  constructor() {
    this.src = null; this.mode = 'empty'; this.at = 0; this.vol = -1; this.box = el('div', 'deck'); const at = el('div'); this.box.append(at); $('#picture').append(this.box);
    this.ready = API.then(() => new Promise(ok => { this.yt = new YT.Player(at, { width: '100%', height: '100%', host: 'https://www.youtube-nocookie.com', playerVars: { playsinline: 1, controls: 0, disablekb: 1, fs: 0, rel: 0, iv_load_policy: 3, origin: location.origin }, events: { onReady: () => { this.open_ = true; ok() }, onStateChange: e => this.changed(e.data), onError: e => failed(this, e.data), onAutoplayBlocked: () => this === P.deck && blocked() } }) })) }
  changed(s) { if (s === 1 && this.mode === 'opening') { if (Math.abs(this.time() - this.at) > 3) return void setTimeout(() => this.state() === 1 && this.changed(1), 200); this.mode = 'waiting'; this.yt.pauseVideo(); this.yt.seekTo(this.at, true) } if (this === P.deck) turned(s) }
  time() { return this.open_ ? this.yt.getCurrentTime?.() ?? 0 : 0 } state() { return this.open_ ? this.yt.getPlayerState?.() ?? -1 : -1 } long() { return (this.open_ && this.yt.getDuration?.()) || 0 } loaded() { return (this.yt?.getVideoLoadedFraction?.() ?? 0)*this.long() }
  volume(g) { const v = Math.round(clamp(g, 0, 1)*100); if (v === this.vol || !this.open_) return; if (!v) this.yt.mute(); else if (this.vol <= 0) this.yt.unMute(); this.vol = v; this.yt.setVolume(v) }
  // Opened beforehand: silent, and standing still at its second until it is its turn. One that has this video already only goes to another second of it.
  async open(src, at) { const here = this.src === src && this.mode === 'waiting'; this.src = src; this.at = at; this.left = 0; this.asked = performance.now(); if (here) return this.yt.seekTo(at, true); this.mode = 'opening'; await this.ready; if (this.src !== src || this.mode !== 'opening') return; this.volume(0); this.yt.loadVideoById({ videoId: src, startSeconds: at }) }
  // It goes on unheard for as long as its picture takes to go.
  rest() { if (this.mode !== 'on') return; this.left = performance.now(); this.volume(0); clearTimeout(this.off); this.off = setTimeout(() => { if (this === P.deck || this.mode !== 'on') return; this.mode = 'waiting'; this.at = this.time(); this.yt?.pauseVideo?.() }, 400) }
  // It makes way for what somebody wants to see now.
  makeWay() { if (this.mode !== 'opening') return; this.mode = 'empty'; this.src = null; this.yt?.stopVideo?.() }
}
// holds: it has this video. serves: it stands at this very second, or is on its way there. close: the one that is on has loaded it already.
const into_ = s => s.to ?? s.a, begins = (s, jump) => Math.max(0, into_(s) - (s.kind === 'song' ? 0 : jump ? LEAD_IN : BEFORE)), close = s => s.src === P.deck.src && into_(s) > P.deck.time() - 20 && into_(s) + 1 < P.deck.loaded(), holds = (d, s) => d.src === s.src && ['on', 'waiting', 'opening'].includes(d.mode), serves = (d, s) => d.src === s.src && ['waiting', 'opening'].includes(d.mode) && Math.abs(d.at - begins(s)) < .6;
function cue(i, melt) {
  P.turn?.(); const s = P.list[i], old = P.deck, others = P.decks.filter(d => d !== old);
  // It stands ready in another player. If not, the one that is on jumps, when it has this video. Only what no player has is loaded.
  const d = !P.begun && old ? old : (old && close(s) && holds(old, s) ? old : others.find(d => serves(d, s) && (d.src !== old?.src || d.mode === 'waiting'))) ?? (old && holds(old, s) ? old : others.filter(d => holds(d, s)).sort((a, b) => Math.abs(a.at - into_(s)) - Math.abs(b.at - into_(s)))[0] ?? others.find(d => d.mode === 'empty') ?? others.toSorted((a, b) => (b.want ?? 9) - (a.want ?? 9) || (a.left ?? 0) - (b.left ?? 0))[0] ?? old);
  Object.assign(P, { i, on: true, wait: true, asked: performance.now(), slow: false, deck: d }); if (!i) P.home = d;
  // A new piece in the same player starts a moment early and unheard, which is also the breath between the two.
  s.from = begins(s, i && d === old); if (!melt && (d.mode !== 'waiting' || !serves(d, s))) for (const x of others) if (x !== d) x.makeWay();
  // Within one clip the next picture comes when it moves. Until then the last one goes on, unheard, and then one melts into the other.
  if (d !== old) { P.turn = () => { clearTimeout(P.late); P.turn = null; for (const x of P.decks) x.box.classList.toggle('on', x === d); old?.rest() }; old?.volume(0); if (old && melt && P.begun) P.late = setTimeout(P.turn, 700); else P.turn() }
  const same = holds(d, s), had = d.mode; d.mode = P.begun ? 'on' : 'cued'; if (!d.open_) { d.src = s.src; d.ready.then(() => P.deck === d && P.list[P.i] === s && cue(i)); return } d.volume(s.kind === 'voice' && i ? 0 : loudness(s));
  if (!P.begun) { d.src = s.src; return d.yt.cueVideoById({ videoId: s.src, startSeconds: s.from }) }
  if (same && had !== 'opening') { if (Math.abs(d.time() - s.from) > .12) d.yt.seekTo(s.from, true); d.yt.playVideo() } else if (!same || Math.abs(d.at - s.from) > .6) { d.src = s.src; d.yt.loadVideoById({ videoId: s.src, startSeconds: s.from }) } }
const part = () => { const s = P.list[P.i], x = now(), c = cutOf(x); phase(s.kind === 'song' ? 'song' : (s.whole ? P.t < c.a - .1 || P.t > c.b : P.t < lineOf(x).hit - .1) ? 'before' : 'line') }, phase = p => { if (body.dataset.phase !== p) body.dataset.phase = p };
// t: from which second, in the full video. melt: the last picture stays until the new one moves.
function play(t, melt) { P.list = parts(now(), depth(), t); P.i = 0; P.t = P.list[0].to ?? P.list[0].at; part(); cue(0, melt); bar() }
// To a second on the clock of what plays
function goTo(t) { const i = Math.max(0, P.list.findLastIndex(s => s.at <= t + .001)), s = P.list[i], a = clamp(s.a + t - s.at, s.a, s.b - .4); if (i !== P.i) { s.to = a; cue(i); return void delete s.to } s.from = a; Object.assign(P, { wait: true, asked: performance.now(), slow: false }); P.deck.yt.seekTo(a, true); if (P.deck.state() !== 1) P.deck.yt.playVideo() }
// What comes next stands ready, one after the other and only while this one runs: the next piece of it, its own beginning for the next round, the clip beside it
// and the one below. What the player that is on has loaded already needs none of that: it only goes there. As many of them as there are players for. The one somebody has just left is kept the longest.
function ahead() {
  if (P.decks.length < 2 || P.wait || !fed() || P.decks.some(d => d !== P.deck && (d.mode === 'opening' || d.state() === 3) && performance.now() - d.asked < 30000)) return;
  const first = (x, level) => x && x !== now() ? parts(x, depth(x, level))[0] : null, side = beside(1), free = P.decks.filter(d => d !== P.deck && d.mode !== 'on'), left = [];
  const want = [P.list[P.i + 1], first(side, side && keeps(side)), S.goes || P.list[0].whole ? null : P.list[0], first(below(), null)].filter(s => s && !S.bad.has(s.src) && !close(s)).filter((s, i, all) => all.findIndex(q => q.src === s.src && Math.abs(into_(q) - into_(s)) < .5) === i).slice(0, P.decks.length - 1);
  for (const d of free) d.want = 9; for (const [i, s] of want.entries()) { const d = free.find(d => d.want === 9 && serves(d, s)); if (d) d.want = i; else left.push([i, s]) }
  for (const [i, s] of left) { const none = free.filter(d => d.want === 9).sort((a, b) => (a.left ?? 0) - (b.left ?? 0)), d = none.find(d => d.mode === 'waiting' && d.src === s.src) ?? none.find(d => d.mode === 'empty') ?? none[0]; if (d) { d.want = i; d.open(s.src, begins(s)) } return } }
// On a slow line what plays comes first: its next ten seconds, or all that is left of it.
const fed = () => P.deck.loaded() > Math.min(P.list[P.i].b, P.deck.time() + 10) - .3;
function tick() {
  const d = P.deck, ms = performance.now(); glass?.classList.toggle('on', P.begun && d?.mode === 'on' && (!P.wait || ms - P.asked < 4000)); if (!d?.open_ || !P.on || !P.begun) return; const s = P.list[P.i], st = d.state(), t = d.time(), last = P.i === P.list.length - 1;
  // Just after a jump YouTube still tells the second it came from. If it has not gone there a while later, it is told once more.
  if (P.wait) { const long = ms - P.asked, there = t > s.from - 1.5 && t < Math.min(s.b - .15, s.from + 2.5 + long/1000); body.classList.toggle('waits', long > 350); if (long > 9000 && !P.slow) { P.slow = true; hint('YouTube is taking its time.', 6000) } if (st !== 1 || !there) { if (st === 1 && long > 2500 && ms - (P.told ?? 0) > 2500) { P.told = ms; d.yt.seekTo(s.from, true) } return } P.wait = false; body.classList.remove('waits'); P.turn?.(); P.gap = long; S.failed = 0 }
  // It ran dry in the middle. Whatever is being loaded for later makes way.
  if (st !== 3) P.dry = ms; else if (ms - P.dry > 900) for (const x of P.decks) if (x !== d) x.makeWay();
  if (st !== 1) return; if (t < s.a - 2.5 || t > s.b + 2.5) return void d.yt.seekTo(s.a, true); P.t = s.at + t - s.a; part(); if (s.b > 9e5 && d.long()) { s.b = d.long() - END; bar() }
  // A voice comes in at its first word, and a song fades where it is left.
  d.volume(t < s.a - BEFORE - .02 && s.kind === 'voice' ? 0 : loudness(s)*(last && s.kind === 'song' ? clamp((s.b - t)/.5, 0, 1) ** 1.4 : 1)); if (P.held == null) shows(P.t);
  if (ms - (P.looked ?? 0) > 400) { P.looked = ms; ahead(); if (s.whole) along(t); if (ms - S.came > 9000) lesson() } if (t < s.b - .04) return; last ? round() : cue(P.i + 1, 1) }
// Each one comes round again until somebody goes on, or it goes on by itself: through the collection, or through the chapters of this video and then to the next one.
function round() { S.rounds++; if (S.goes && !Trim.isOpen() && onward()) return; P.list = parts(now(), depth(), 0); cue(0, 1); bar() }
function onward() { if (lined()) return sideways(1); const i = nth(); if (depth() !== 'whole' && i >= 0 && i < S.row.parts.length - 1) return sideways(1); const j = near(S.i, 1); if (S.feed[j] === now()) return false; show(j, 1, S.level, 0); return true }
// In the full video you come from one chapter into the next. Nothing jumps: only what is said about it changes, and what the heart means.
function along(t) { const r = S.row; if (lined() || r?.src !== P.list[P.i].src) return; const p = r.parts.findLast(p => (p.from ?? p.a) <= t + .5), x = found(p?.key); if (!x || x.key === now().key) return; const j = S.feed.findIndex(y => y.key === x.key); if (j >= 0 && !E.light) S.i = j; S.cur = x; named(); credit(); bar(); draw() }
function turned(s) { if (s === 1 && !P.begun) { P.begun = true; P.asked = S.came = performance.now(); P.deck.mode = 'on' } if (s === 1) { if ($('#hint').classList.contains('door')) hint(''); S.since ||= performance.now() } }
function blocked() { P.begun = false; hint('Press play in the picture once. After that it goes by itself.', 1e6); $('#hint').classList.add('door') }
function start() { if (P.begun || !P.deck?.open_) return; P.begun = true; P.deck.mode = 'on'; P.asked = S.came = performance.now(); P.deck.volume(loudness(P.list[P.i])); P.deck.yt.playVideo() }
const pause = () => { if (!P.begun) return start(); P.deck.state() === 1 ? P.deck.yt.pauseVideo() : P.deck.yt.playVideo() };
function skip(by) { const s = P.list[P.i]; if (!P.begun || !P.on || P.wait) return; const t = P.deck.time() + by; if (t < s.a && P.i) return cue(P.i - 1); if (t > s.b - .5 && P.i < P.list.length - 1) return cue(P.i + 1); P.deck.yt.seekTo(clamp(t, s.a, s.b - 1), true) }
for (let n = SAFARI ? 1 : 4; n--;) P.decks.push(new Deck()); { const w = new Worker('/cuts/clock.js'); w.onmessage = tick }      // a worker keeps time when this tab lies behind another one
// Its owner has the picture itself under the hand. It lets go of it as long as YouTube has something else to show or to ask there.
const glass = OWN ? $('#picture').appendChild(el('div')) : null; if (glass) glass.id = 'glass';
// A video YouTube will not play here: on to the next one, and it says so. Where only its player stumbled, that one begins again, twice at most.
function failed(d, code) {
  const { src } = d, n = S.fell.get(src) ?? 0, { key } = now(), number = /^[\d.]+$/.test(location.hostname); console.warn('YouTube refused', src, code); if (![100, 101, 150].includes(code) && n < 2) { S.fell.set(src, n + 1); d.mode = 'empty'; d.src = null; if (d === P.deck) cue(P.i); return } d.mode = 'failed'; S.bad.add(src); if (d !== P.deck) return; if ((S.failed = (S.failed ?? 0) + 1) > 6) return hint('YouTube is not playing anything here right now.', 1e6); number && SITE.home ? hint('YouTube holds this one back at this address.', 9000, 'Play it online', () => { leave(); location.href = `${SITE.home}/?${new URLSearchParams({ at: key })}` }) : hint(`YouTube will not play this one ${number ? 'at this address' : 'here'}.`, 5000); if (!(lined() ? sideways(1) : S.feed.length > 1 && (show(near(S.i, 1), 1), true))) P.on = false }

// ---------- moving ----------
function leave() { const x = now(); if (!S.since || !x) return; const secs = Math.round((performance.now() - S.since)/1000); if (secs > 4 && P.begun && IN) keep({ do: 'stay', what: id(x), secs, rounds: S.rounds }); S.since = 0 }
// The picture and what stands under it go along with the hand, leave together and come back as the next one.
// In one video the picture stays where it is and only goes to another second. Then nothing but the name of the chapter moves.
const ALL = () => (fixed.matches ? ['#frame', '#name', '#lane', '#know'] : ['#frame', '#credit']).map($), cards = () => fixed.matches && L.isOpen() ? [L.here()].filter(Boolean) : [$('#about'), $('#know')]; let stage = ALL(); const takes = x => { const on = now(), to = x && on && srcOf(x) === srcOf(on) ? cards() : ALL(); if (to.length === stage.length && to.every((e, i) => e === stage[i])) return; for (const e of stage) e.style.transform = ''; stage = to }, SOFT = 'cubic-bezier(.16, .8, .24, 1)', moved = (x, y) => `translate(${x}px, ${y}px)`; let off = [0, 0];
function drag(x, y) { off = [x, y]; for (const e of stage) e.style.transform = x || y ? moved(x, y) : '' }
function back() { const [x, y] = off; drag(0, 0); if ((x || y) && !calm) for (const e of stage) e.animate([{ transform: moved(x, y) }, { transform: 'none' }], { duration: 260, easing: SOFT }) }
function glide(dx, dy, then) {
  const [x, y] = off, FAR = 56; drag(0, 0); if (calm || !(dx || dy)) return then(); P.on = false; P.deck?.volume(0); for (const e of stage) e.animate([{ transform: moved(x, y), opacity: 1 }, { transform: moved(x - dx*FAR, y - dy*FAR), opacity: 0 }], { duration: 140, easing: 'ease-in', fill: 'forwards' });
  setTimeout(() => { then(); for (const e of stage) { e.getAnimations().forEach(a => a.cancel()); e.animate([{ transform: moved(dx*FAR, dy*FAR), opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 300, easing: SOFT }) } }, 140) }
// From one chapter to the next there is no way to go: it is there at once, and its name comes in from that side, or from below when it was chosen there.
function slips(dx, then) { const [x, y] = off, from = stage, side = S.lands ? moved(0, 20) : moved(dx*30, 0); drag(0, 0); then(); if (calm) return; if (x || y) for (const e of from) e.animate([{ transform: moved(x, y) }, { transform: 'none' }], { duration: 200, easing: SOFT }); for (const e of cards()) e.animate([{ transform: side, opacity: S.lands ? 0 : .4 }, { transform: 'none', opacity: 1 }], { duration: 320, easing: SOFT }) }
function show(i, d = 0, level = null, t) { leave(); takes(d ? null : S.feed[i]); const x = d ? enters(i) : S.feed[i]; S.i = i; S.level = level; S.cur = x; glide(0, d, () => arrive(x, t)) }
function sideways(d, key) { const x = key ? found(key) : beside(d), on = now(); if (!x || x.key === on.key) return false; const level = keeps(x), j = S.feed.findIndex(y => y.key === x.key); leave(); takes(x); if (j >= 0 && (lined() || !E.light)) S.i = j; S.level = level; S.cur = x; srcOf(x) === srcOf(on) ? slips(d, () => arrive(x, undefined, true)) : glide(d, 0, () => arrive(x)); return true }
const named = () => { const x = now(); $('#light').style.backgroundImage = `url("${pic(face(x))}")`; history.replaceState(null, '', `${HOME}?${[at(), 'at=' + encodeURIComponent(x.key)].filter(Boolean).join('&')}`) };
// What is known about this video already stands there at once. Only for a new one it is asked for.
async function arrive(x, t, melt) {
  Keep.hide(); S.cur = x; S.since = S.came = performance.now(); S.rounds = 0; S.last.set(srcOf(x), S.i); S.stood.set(S.i, x.key); G.spots.set(at(), x.key); S.row = has(x); credit(); play(t, melt); draw(); named();
  if (S.feed.length - S.i < 15) grow(); if (!S.row) { const r = await row(x); if (now() !== x && (lined() || srcOf(now()) !== srcOf(x))) return; S.row = r; draw() } if (lined()) return; const y = below(); if (y) row(y) }      // and what is in the next one is there before they are
// The talk or the song it is in, with everything in it. All of that can play as soon as it is here.
const cutsOf = x => JSON.stringify([titleOf(x), x.v?.cuts ?? x.s.only]), bring = r => { E.media = { ...r.media, ...E.media }; for (const k of [...r.parts.map(p => p.key), r.next, r.prev]) { const x = k && made(k, r), had = S.items.get(k); if (x && !(had && cutsOf(had) === cutsOf(x))) S.items.set(k, x) } return r }, has = x => { const r = S.known.get(srcOf(x)); return r?.parts.some(p => p.key === x.key) ? r : null };
function row(x) { const had = has(x), key = x.key; if (had) return Promise.resolve(had); if (!S.rows.has(key)) S.rows.set(key, get(`/api/row?of=${encodeURIComponent(key)}&${asks(S.q)}`).then(r => { if (!r.of) return null; S.known.set(r.src, bring(r)); return r }).catch(() => { S.rows.delete(key); return null })); return S.rows.get(key) }
// The hit alone, with what builds up to it, or the full video. What plays goes on when it belongs to that as well, and only the line under it changes. Whoever asks for what builds up to it hears it from its beginning.
function zoom(to) {
  const x = now(), was = depth(); tell('level'); if (to === was) return start(); const t = P.deck?.time() ?? 0, on = P.begun && P.on && !P.wait && P.deck.mode === 'on' && P.deck.src === srcOf(x); S.level = to;
  const list = parts(x, to, on ? t : undefined), i = list.findIndex(s => s.src === srcOf(x) && t > s.a - .1 && t < s.b - .5); if (on && i >= 0 && !(was === 'hit' && to === 'lead')) { Object.assign(P, { list, i, t: list[i].at + t - list[i].a }); delete list[i].to; part(); bar() } else play(); draw(); start() }

// ---------- from one collection to another ----------
const G = Steps.ring({ q: () => S.q, place, bring: d => E.media = { ...d.media, ...E.media } }), lines = () => IN && G.load();
function below() { if (!lined()) return S.feed.length > 1 ? enters(near(S.i, 1)) : null; const x = G.coming(1), key = G.entry(x); return key ? made(key, x.d) : null }
// They lie above the first one of everything, so up from there leads into them and down out again.
const above = () => !at() && near(S.i, -1) >= S.i && G.coming(-1);
async function cross(d) { const a = at(), x = G.coming(d), got = x && (x.d ?? await x.got); if (at() !== a) return; if (!got || !await into(x.q, null, d, got)) return back(); hint(E.run?.title ?? (S.q.hit ? 'What hit you' : 'Everything'), 2000) }
// Another part of the library takes the place of this one.
async function into(q, key, d = 1, old) {
  const got = old ?? await place(q, from(key)).catch(e => (hint(e.message, 4000), null)); if (!got) return false; if (!got.order.length) return hint('Nothing is in there yet.', 3000), false;
  leave(); const was = at(); S.q = q; S.first = key; S.row = null; S.last.clear(); S.stood.clear(); take(got, old); const to = key ?? (at() !== was ? G.spots.get(at()) : null), i = to ? S.feed.findIndex(x => x.key === to) : 0; if (IN && at()) keep({ do: 'go', what: at() }); show(Math.max(0, i), d); return true }

// ---------- what they keep ----------
// Somebody who is not signed in keeps it in this browser until they are.
const waiting = () => JSON.parse(localStorage.waiting ?? '[]'), keep = v => IN ? send('/api/mine', v, { keepalive: true }).catch(e => { if (e.enter) hint('You are signed out.', 9000, 'Sign in', enter); else hint(e.message, 4000) }) : v.do === 'stay' ? null : (localStorage.waiting = JSON.stringify([...waiting().filter(m => m.what !== v.what), ...(v.do === 'hit' ? [v] : [])].slice(-40)), v.do === 'hit' && hint('Kept in this browser.', 12000, 'Sign in to have it everywhere', enter));
const enter = () => location.href = '/enter?to=' + encodeURIComponent('/' + location.search);
// From the next round on only what hit them comes round again. The full video goes on.
function love(x, on, was) { if (!on) { for (const what of hearts(x)) { S.hits.delete(what); keep({ do: 'unhit', what }) } } else { const { hit, all } = lineOf(x), p = all.find(p => p.hit), [a, b] = was ?? [+hit.toFixed(2), +(hit + p.b - p.a).toFixed(2)]; S.hits.set(id(x), [a, b]); if (S.level !== 'whole') S.level = null; keep({ do: 'hit', what: id(x), from: a, to: b, when: +P.t.toFixed(2) }) } bar(); nav(); draw(); Press.beat($('#hit'), on); if (!on) Keep.hide() }
function hit() { const x = now(), on = !struck(x); tell('hit'); if (!IN) hint(''); love(x, on); if (on) teach() }
// That there is more than one press is said until somebody has done it, three times at most.
function teach() { const x = now(); if (!IN || S.told.has('keep') || (S.taught.keep = (S.taught.keep ?? 0) + 1) > 3) return; setTimeout(() => now() === x && !over() && !S.told.has('keep') && hint('Press the heart twice and it goes into a collection. Hold it to choose which.', 6000), 1500) }

// ---------- on screen ----------
let hintT; function hint(text, ms = 5000, act, does) { const h = $('#hint'); clearTimeout(hintT); h.classList.toggle('on', !!text); h.classList.remove('door', 'late'); if (!text) return; h.replaceChildren(text); if (act) { const b = el('button', '', act); b.onclick = () => { h.classList.remove('on'); does() }; h.append(b) } hintT = setTimeout(() => h.classList.remove('on'), ms) }
const tell = k => { if (S.told.has(k)) return; S.told.add(k); localStorage.told = JSON.stringify([...S.told]); if (S.lesson === k) $('#hint').classList.remove('on') };
// What there is besides pressing play is said one thing at a time, once for each clip and twice at most, until somebody has done it.
const LESSONS = {
  hit: () => !struck(now()) && 'Press the heart when it hits you. Then only that repeats.',
  next: () => !lined() && (finger() ? 'Swipe up for the next one.' : 'The arrow down brings the next one.'),
  side: () => beside(1) && (lined() || S.row?.parts.length > 1) && `${finger() ? 'Swipe sideways for' : 'The arrow right brings'} the next ${lined() ? 'step' : song(now()) ? 'part of this song' : 'chapter'}.`,
  glide: () => glides() && `Hold this empty space and slide: sideways for ${words().x}, up or down for ${words().y}.`,
  more: () => finger() ? `Hold ${!glides() ? `the screen${OWN ? '' : ' below the picture'}` : OWN ? 'the picture' : 'the name'} to keep it somewhere, or for more like it.` : `Hold the mouse down ${OWN ? 'on' : 'beside'} the picture to keep it somewhere, or for more like it.`,
  dots: () => !L.isOpen() && `${finger() ? 'Tap' : 'Click'} the three dots for ${lined() ? 'all of it' : 'the chapters'}, auto play and more.`,
  above: () => { const x = above(); return x && `${finger() ? 'Swipe down from here for' : 'The arrow up leads to'} ${x.q.hit ? 'what hit you' : 'your collections'}.` } };
function lesson() { const x = now(); if (S.lessonAt === x || over() || $('#hint').classList.contains('on')) return; S.lessonAt = x; for (const [k, says] of Object.entries(LESSONS)) { const text = !S.told.has(k) && (S.taught[k] ?? 0) < 2 && says(); if (text) { S.lesson = k; S.taught[k] = (S.taught[k] ?? 0) + 1; return hint(text, 7000) } } }
// Who it is and where it is from. Whoever gives their music away for free is named as they ask to be.
function credit() { const x = now(), free = x.s?.credit?.split(' | ').slice(0, 2).join('. '); $('#who').textContent = whoOf(x); $('#from').textContent = x.v?.from ?? ''; $('#from').hidden = song(x); $('#know').textContent = x.v?.need ?? free ?? ''; $('#know').classList.toggle('free', !!free); $('#know').title = x.s?.credit?.replaceAll(' | ', '\n') ?? ''; nav(); document.title = `${titleOf(x)}, ${whoOf(x)}` }
// Under the picture is what plays, from its first second to its last. The tick is where the hit begins, and rose is what hit them. Of the full video it shows every hit
// in there, and the second you are at.
function bar() {
  const x = now(), l = lineOf(x), p = l.all.find(p => p.hit), end = P.list.at(-1), whole = !!end.whole, had = struck(x), lit = Row.hit(S.hits), b = $('#bar'); P.from = P.list[0].at; P.to = end.at + end.b - end.a; const at = t => +(clamp((t - P.from)/(P.to - P.from), 0, 1)*100).toFixed(3), known = P.to < 9e5, marks = whole && known ? S.known.get(end.src)?.parts ?? [] : []; b.classList.toggle('whole', whole);
  b.firstChild.replaceChildren(...marks.map(q => { const s = el('s', lit(q) ? 'struck' : ''); s.style.left = at(q.a) + '%'; s.style.width = at(q.b) - at(q.a) + '%'; return s })); $('#bar u').hidden = whole || l.hit <= P.from; $('#bar u').style.left = at(l.hit) + '%'; $('#bar b').hidden = whole || !had; $('#bar b').style.left = at(l.hit) + '%'; $('#bar b').style.width = at(l.hit + p.b - p.a) - at(l.hit) + '%'; $('#hit').setAttribute('aria-pressed', had); shows(P.t) }
// Where it is, and at which second of the full video
function shows(t) { const b = $('#bar'), says = P.list.at(-1).whole && P.to < 9e5 ? `${Steps.clock(t)} of ${Steps.clock(P.to)}` : ''; const at = clamp((t - P.from)/(P.to - P.from), 0, 1); b.style.setProperty('--at', at.toFixed(5)); L.reach(at); if (b.lastChild.textContent !== says) b.lastChild.textContent = says }
// Above stands where you can go: everything, the few places you use most, what hit you, and behind the dots all the others. A line says where you are in it.
const dots = el('button', '', '…'); dots.id = 'dots'; dots.title = 'Where to, T'; dots.setAttribute('aria-label', 'Where to'); dots.onclick = () => { dots.blur(); where() };
function nav() { Ways.strip($('#feels'), { q: S.q, name: E.name, bar: E.bar ?? [], saved: S.hits.size, run: E.run, dots, go: q => into(q), open: () => where() }); $('#turn').hidden = !lined(); $('#turn').textContent = lined() ? `${S.i + 1} of ${E.more ? 'many' : S.feed.length}` : '' }
function where(more) { Ways.sheet({ ...more, below: fixed.matches && innerHeight > innerWidth ? $('#picture').getBoundingClientRect().bottom : 0, q: S.q, go: async (q, same) => { if (!same) return into(q); E.bar = Ways.steady(E.bar, await get('/api/bar').catch(() => null)); nav() }, anchor: dots, finger: finger(), plain: !IN, library: IN && (a => { leave(); location.href = '/library' + (a ? '?' + a : '') }) }) }
// Of a collection it is kept, and anywhere else it holds until they leave.
function goOn(on = !S.goes) { S.goes = on; tell('more'); if (E.run) E.run.goes = on; else { S.auto[lined() ? sort() : 'all'] = on; localStorage.auto = JSON.stringify({ all: !!S.auto.all, hit: !!S.auto.hit }) } nav(); L.draw(); hint(on ? 'One goes on to the next by itself.' : 'This one comes round again until you go on.', 2600); if (E.run?.mine && IN) send('/api/collect', { do: 'goes', key: E.run.key, on }).catch(e => hint(e.message, 3000)) }
// The steps of a line, with names and pictures. A collection brings them along, and anything else that has an order is made of what plays in it.
const card = x => x.card ??= { key: x.key, title: titleOf(x), who: whoOf(x), pic: face(x), long: lineOf(x).len, kind: song(x) ? 'song' : 'talk', from: x.v?.from ?? '' }, steps = () => E.run?.steps ?? S.feed.map(card);
function draw() {
  const r = S.row, x = now(), line = lined(), some = line ? S.feed.length > 1 : !!r, l = depth(), y = after(1)[0]; $('#who').title = $('#from').title = l === 'whole' ? 'Back to the hit' : 'The full video, from here'; for (const b of document.querySelectorAll('#lane [data-level]')) { b.classList.toggle('on', b.dataset.level === l); b.setAttribute('aria-pressed', b.dataset.level === l) } $('#down').replaceChildren(...(y ? [el('small', '', line ? 'Next collection' : 'Next'), y.title] : ['Next one'])); about(); L.draw(); $('#lane > div').style.visibility = some ? '' : 'hidden'; if (!some) return;
  const alone = !line && r.parts.length < 2 && !r.next; $('#before').style.visibility = $('#after').style.visibility = alone ? 'hidden' : ''; $('#graph').innerHTML = line ? Steps.strip(steps(), x.key, Row.hit(S.hits)) : Row.strip({ ...r, of: x.key }, Row.hit(S.hits)) }
// What comes when this is over: the next videos, or the next collections
function after(most) { if (lined()) return G.after(most); const out = [], had = new Set([srcOf(now())]); for (let i = near(S.i, 1), k = 0; k < most && S.feed[i] && !had.has(srcOf(S.feed[i])); k++) { had.add(srcOf(S.feed[i])); const x = S.feed[i]; out.push({ ...card(x), title: x.v?.from || titleOf(x), from: '', i }); i = near(i, 1) } return out }
// The title of the one that plays stands over the strip, or of the one you point at. Whoever presses it sees everything in here.
function about(p) { const x = now(), b = $('#about'); b.textContent = p?.title ?? titleOf(x); b.classList.toggle('other', !!p && p.key !== x.key); for (const r of document.querySelectorAll('#graph [data-key]')) r.classList.toggle('over', r.dataset.key === p?.key) }
const under = e => { const b = $('#graph').getBoundingClientRect(), t = clamp((e.clientX - b.x)/b.width, 0, 1), r = S.row; return lined() ? Steps.under(steps(), t) : r.parts.reduce((m, p) => Math.abs(p.a - t*r.dur) < Math.abs(m.a - t*r.dur) ? p : m) };
const jump = key => { const all = lined() ? steps() : S.row?.parts ?? [], i = k => all.findIndex(p => p.key === k); if (key === now().key) play(undefined, true); else sideways(i(key) < i(now().key) ? -1 : 1, key); start() };      // the one that plays begins once more

// ---------- everything in here ----------
// Behind the dots: the list, how much of it plays, auto play, and where it begins and ends. It stands in the room that is free: under the picture on a phone, and in a
// wide window beside it, where the picture gives way. A press on the title opens it too. It begins shut each time.
function makeRoom(on) { const f = $('#frame'), a = f.getBoundingClientRect(); $('main').classList.toggle('listing', on); if (on) tell('dots'); const b = f.getBoundingClientRect(); if (calm || Math.abs(a.width - b.width) < 2) return; f.animate([{ transform: `${moved(a.x + a.width/2 - b.x - b.width/2, a.y + a.height/2 - b.y - b.height/2)} scale(${a.width/b.width})` }, { transform: 'none' }], { duration: 300, easing: SOFT }) }
const L = Steps.list($('#steps'), { turned: makeRoom, go: jump, pick, goes: on => goOn(on), on: i => { const y = after(6)[i]; if (!y) return; y.q ? into(y.q).then(start) : (show(y.i, 1), start()) }, what: () => {
  const x = now(), line = lined(), lit = Row.hit(S.hits), r = S.row, n = S.feed.length, one = line && new Set(S.feed.map(srcOf)).size === 1; return { key: x.key, need: x.v?.need, goes: S.goes, struck: key => lit({ key }), after: after(6), ...(line ? { name: E.run?.title ?? (S.q.hit ? 'What hit you' : E.name), note: E.run ? one ? `${n} chapters of one video` : `Collection of ${n}` : `${E.more ? 'Many' : n} ${n === 1 ? 'hit' : 'hits'}`, steps: steps() } : { name: r?.title ?? x.v?.from ?? titleOf(x), note: r ? Steps.chapters(r) : '', row: r }) } } });
// Another one plays in this step from now on. When it is the step that plays, it plays at once, and only then its video is asked for.
function pick(of, to) {
  const all = E.run.steps, n = all.findIndex(s => s.key === of), a = all[n]?.all?.find(a => a.key === to), i = S.feed.findIndex(x => x.key === of), x = S.items.get(to); if (!a || !x || i < 0) return; const on = now().key === of; S.items.set(of, S.feed[i]); all[n] = { ...a, all: all[n].all }; S.feed[i] = x;
  if (on) { leave(); S.level = null; S.cur = x; glide(1, 0, () => arrive(x)); start() } else draw(); Keep.collect({ do: 'pick', key: E.run.key, of, to }).then(r => { G.clear(); if (r.key !== E.run?.key) renew({ run: r.key }) }, e => { hint(e.message, 4000); renew() }) }

// ---------- the empty space ----------
// Below the picture on a phone. Whoever holds it has everything around what plays under the finger: to the sides what is in here, up and down what lies around it.
const words = () => lined() ? { x: E.run ? 'its steps' : 'the others', y: 'other collections' } : { x: song(now()) ? 'its parts' : 'the chapters', y: 'other videos' }, glides = () => fixed.matches && !$('#glide').hidden;
function across() {
  const x = now(), line = lined(), r = S.row, lit = Row.hit(S.hits), all = line ? steps() : r?.parts ?? [], n = all.length, at = all.findIndex(p => p.key === x.key), nth = i => `${i + 1} of ${line && E.more ? 'many' : n}`; if (at < 0) return { list: [{ ...card(x), says: whoOf(x) }], at: 0 };
  if (line) { const places = Steps.lay(all); return { at, list: all.map((s, i) => ({ key: s.key, pic: s.pic, title: s.title, struck: lit(s), says: `${s.who}, ${nth(i)}` })), scale: { svg: Steps.strip(all, null, lit), at: i => [places[i].at, places[i].w] } } }
  const sung = r.kind === 'song', best = sung ? Steps.most(r) : null; return { at, list: all.map((p, i) => ({ key: p.key, pic: sung ? p.key + '-only' : 'v-' + p.key, title: sung ? `${Steps.clock(p.a)} to ${Steps.clock(p.b)}` : p.title, struck: lit(p), says: sung ? `${p === best ? 'Replayed most, ' : ''}${nth(i)}` : `${Steps.clock(p.from ?? p.a)}, ${nth(i)}` })), scale: { svg: Row.strip({ ...r, of: null }, lit, 'scale'), at: i => [(all[i].from ?? all[i].a)/r.dur*100, (all[i].b - all[i].a)/r.dur*100] } } }
// The videos stand in the order they come in, each of them once, and their collections above the first one. In a collection it is the others that stand around it.
function column() {
  const own = G.cards().map(c => ({ ...c, says: c.who })), all = { q: {}, title: 'Everything', says: 'One after the other' }; if (lined()) { const at = own.findIndex(c => c.key === sort()), x = now(); return at < 0 ? { at: 0, list: [{ title: E.run?.title ?? E.name ?? titleOf(x), says: whoOf(x), pic: face(x) }, ...own, all] } : { at, list: [...own, all] } }
  const x = now(), here = srcOf(x), had = new Set([here]), it = i => { const j = best(i), y = S.feed[j]; return { i: j, title: y.v?.from || titleOf(y), says: whoOf(y), pic: face(y), struck: struck(y) } }, fresh = i => { const y = S.feed[i], src = srcOf(y); return !S.bad.has(src) && !had.has(src) && !!had.add(src) };
  const list = [{ i: S.i, title: x.v?.from || titleOf(x), says: whoOf(x), pic: face(x), struck: struck(x) }]; let to = S.i + 1; const down = () => { for (; to < S.feed.length; to++) if (fresh(to)) list.push(it(to)) }; down(); const up = []; for (let i = S.i - 1; i >= 0; i--) if (fresh(i)) up.unshift(it(i)); if (IN && !at()) up.unshift(...own); list.unshift(...up); return { at: up.length, list, more: () => grow().then(down) } }
const Space = Glide.on($('#glide'), { across, column, words, to: () => $('#about'), still: () => where({ felt: true }), go(it, way, d) { S.lands = true; if (way === 'x') jump(it.key); else if (it.q) into(it.q, undefined, d).then(start); else { show(it.i, d); start() } S.lands = false } });
// It can be switched off with the account. Then holding there does what it does everywhere else.
const heeds = () => $('#glide').hidden = window.Feel?.how('hold') === 'off'; heeds(); addEventListener('pageshow', heeds);

// ---------- what can be done with one ----------
const it = key => found(key) ?? now(), H = Steps.hands({ run: () => IN && E.run, name: key => titleOf(it(key)), goes: () => S.goes, goOn: on => goOn(on), into: q => into(q), renew: q => renew(q), lines, hint: (...x) => hint(...x),
  more: (of, spot) => [...(IN ? [{ text: E.run ? 'Put it in another collection' : 'Put it in a collection', does: () => putIn(of, spot) }] : []), { text: 'More like this', does: () => into({ like: of }) }, ...(IN ? [{ text: 'Open in the library', does: () => { const x = it(of); leave(); location.href = `/video/${srcOf(x)}?t=${Math.floor(cutOf(x).a)}` } }, { text: 'Ask Claude to change it', does: () => wish(of) }, { text: 'Share', does: () => share(it(of)) }] : [{ text: 'Sign in to keep it', does: enter }])] });
const pop = (x, y, key = now().key) => { tell('more'); return H.pop(it(key).key, { x, y, below: $('#picture').getBoundingClientRect().bottom }) };
function putIn(of, { x, y }) { Keep.sheet({ of, anchor: Press.spot(x, y), finger: finger(), say: t => hint(t, 4000), done: kept }) }
const kept = () => { G.clear(); lines(); if (E.run) renew() };
// The place that is open as it is now. What plays goes on, and a long feed stays as it is, in the order they are going through it: only what has changed in it
// comes anew.
async function renew(q = S.q) {
  const x = now(), a = at(), old = E.light && { ...E, feed: S.feed }, d = await place(q, from(x.key)).catch(() => null); if (!d || at() !== a || now() !== x) return; const row_ = S.row; G.clear(); S.q = q; S.was = at(); take(d); if (row_) bring(row_); if (E.run) S.goes = E.run.goes; if (IN) answers(d.mine); let i = S.feed.findIndex(y => y.key === x.key);
  if (old && E.light) { const fresh = new Map(S.feed.map(y => [y.key, y])); for (const [k, s] of Object.entries(old.songs)) E.songs[k] ??= s; E.voices.push(...old.voices.filter(v => !fresh.has(v.key))); Object.assign(E, { order: old.order, more: old.more }); S.feed = old.feed.map(y => fresh.get(y.key) ?? y); i = S.feed.findIndex(y => y.key === x.key) }
  if (i < 0 && lined() && S.feed.length) return show(clamp(S.i, 0, S.feed.length - 1)); const same = y => JSON.stringify(y.v?.cuts ?? y.s.only) === JSON.stringify(x.v?.cuts ?? x.s.only); if (i >= 0) { S.i = i; if (same(S.feed[i])) S.feed[i] = x; else S.cur = S.feed[i] } nav(); bar(); draw(); row(now()).then(r => { if (!r || now() !== S.cur || !r.parts.some(p => p.key === now().key)) return; S.row = r; draw() }) }

// ---------- where it begins and ends ----------
// While somebody moves its ends a copy plays that has them where they are now, round after round. The cut itself stays as it was until they keep it.
function trim() {
  const x = now(); if (!IN || !x || Trim.isOpen() || over()) return; const src = srcOf(x), level = S.level, look = on => { $('main').classList.toggle('trims', on); $('#edit').setAttribute('aria-pressed', on) }, again = () => { credit(); play(undefined, true); draw() }; look(true); hint('');
  Trim.cut($('#trim'), { x, key: x.key, src, sung: song(x), dur: S.known.get(src)?.dur || P.deck.long(), struck: struck(x), now: () => P.deck.time(), say: hint, undone: () => { G.clear(); again(); renew() },
    more: () => { leave(); location.href = `/video/${src}?t=${Math.floor(cutOf(x).a)}&edit=${encodeURIComponent(x.key)}` },
    // free: a second that may lie outside of it, to hear what is said there
    play(y, t, free) { S.cur = y; S.level = song(y) ? 'hit' : 'lead'; let list = parts(y, S.level), i = list.findIndex(s => t > s.a - .06 && t < s.b - .1); if (i < 0) { if (free) list = [{ kind: list[0].kind, src, a: t, b: Math.min(t + 12, P.deck.long() - .5), at: 0 }]; i = 0 } Object.assign(P, { list, i, t: list[i].at + t - list[i].a }); list[i].to = Math.max(t, list[i].a); start(); cue(i, 1); delete list[i].to; part(); bar(); draw() },
    over(t) { P.on = false; P.deck.volume(0); P.deck.yt.seekTo(t, false) },
    shut(kept, own) { look(false); S.cur = x; S.level = level; if (own) return into(S.q, own).then(start); again(); if (kept) { G.clear(); renew() } } }) }

// ---------- what Claude should do ----------
// What it should change about a cut. A tap on what is said most often, or their own words. It is kept until Claude has done it, and the answer shows up here.
const sheet = $('#sheet'), field = $('#sheet input'), T = { at: -1, seen: [] }, WISH = { talk: ['It begins too late', 'It ends too soon', 'Make it shorter', 'Find more like this'], song: ['It opens up too early', 'It opens up too late', 'Take another part of it', 'Find more like this'] };
function wish(key = now().key) {
  if (sheet.open) return; T.key = key; T.at = -1; T.song = song(found(key) ?? now()); const says = 'What should be different?', b = $('#lane').getBoundingClientRect(); field.value = ''; field.placeholder = says; field.setAttribute('aria-label', says); sheet.setAttribute('aria-label', says); list(); sheet.style.setProperty('--x', clamp(b.x + b.width/2 - 250, 12, innerWidth - 512) + 'px'); sheet.style.setProperty('--b', innerHeight - b.y + 8 + 'px'); field.disabled = finger(); sheet.showModal(); field.disabled = false; if (!finger()) field.focus() }
function list() { const own = field.value.trim(); T.seen = own ? [own] : WISH[T.song ? 'song' : 'talk']; $('#sheet ul').replaceChildren(...T.seen.map((t, i) => { const li = el('li', i === T.at ? 'at' : ''), b = el('button', 'to', t); if (own) b.append(el('small', '', 'Ask')); b.onclick = () => wished(t); li.append(b); return li })) }
async function wished(text) { if (!text.trim()) return; sheet.close(); try { const r = await send('/api/ask', { text, key: T.key }); S.asked.add(r.id); S.quick = Date.now() + 900000; const way = () => { leave(); location.href = '/account#claude' }; r.claude ? hint('Kept for Claude. You hear about it here.', 9000, 'Open Claude now', () => window.open(r.link, '_blank', 'noopener')) : r.claude === 0 ? hint('Kept for Claude on your computer.', 9000, 'Do it from here', way) : hint('Kept. Claude does it once it is connected.', 9000, 'Connect Claude', way) } catch (e) { e.enter ? hint('Sign in to ask Claude.', 9000, 'Sign in', enter) : hint(e.message, 4000) } }
// What is still open, and what Claude has said since. An answer to something from this page is said right here, the others wait in the library.
function answers(mine) {
  const open = new Map(), said = new Map(); for (const m of mine) if (m.do === 'ask') open.set(m.id, m); else if (m.do === 'asked') { if (open.delete(m.id) && m.said) said.set(m.id, m) } else if (m.do === 'read') said.delete(m.id);
  S.open = [...open.values()].some(m => Date.now() - Date.parse(m.at + 'Z') < 900000); const told = [...said.values()].findLast(m => S.asked.has(m.id)); if (told) { S.asked.delete(told.id); said.delete(told.id); keep({ do: 'read', id: told.id }); const k = told.keys?.[0]; hint(told.said, 15000, k ? 'Play it' : '', k && (() => location.href = '/?' + new URLSearchParams({ keys: told.keys.join(','), at: k }))) }
  const l = $('#ways a[href="/library"]'); if (l) { l.replaceChildren('Library'); if (said.size) { const n = el('b', '', said.size); n.setAttribute('aria-label', `${said.size === 1 ? 'One answer' : said.size + ' answers'} from Claude`); l.append(n) } } }
field.oninput = () => { T.at = field.value.trim() ? 0 : -1; list() }; sheet.onclick = e => { if (e.target === sheet) sheet.close() };
field.onkeydown = e => { const k = e.key; if (k === 'ArrowDown' || k === 'ArrowUp') { e.preventDefault(); T.at = clamp(T.at + (k === 'ArrowDown' ? 1 : -1), 0, T.seen.length - 1); list() } else if (k === 'Enter') { e.preventDefault(); wished(field.value.trim() || T.seen[T.at] || '') } };
const share = (x = now()) => { leave(); location.href = `/video/${srcOf(x)}?t=${Math.floor(cutOf(x).a)}&share=${encodeURIComponent(x.key)}` };

// ---------- the hand ----------
// Something lies over the page, so that keys and swipes are not meant for the player.
const over = () => Space.isOpen() || sheet.open || Ways.isOpen() || Keep.isOpen() || Steps.isOpen() || Trim.isOpen();
// The heart: one press says that it hits, two put it in the collection used last as well, and a long one brings all of them up.
const hand = (x, y, more) => { if (!IN) return void hint('It goes into a collection once you are signed in.', 9000, 'Sign in', enter); const it = now(); tell('keep'); return { of: it.key, x, y, from: true, box: $('main'), pic: pic(face(it)), say: t => hint(t, 4000), still: () => now() === it, done: kept, more: () => putIn(it.key, { x, y }), ...more } }, again = (x, y, more) => { const h = hand(x, y, more); if (h) Keep.again(h) }; let was = null;
Press.on($('#hit'), { pull: true, at: () => Press.middle($('#hit')), soon: () => IN && Keep.soon(now().key), hold: (x, y) => { const h = hand(x, y); return h && Keep.reach(h) }, menu: (x, y) => IN && putIn(now().key, { x, y }), tap: (x, y, two) => { const it = now(); if (!two) { was = S.hits.get(hearts(it)[0]); return hit() } if (!struck(it) && was) love(it, true, was); again(...Press.middle($('#hit'))) } });
// The screen: two presses say that it hits, and it goes into the collection used last. A long one brings up what can be done. One alone does nothing, except on the
// picture of its owner, where it stops and goes on. A line in the list can be held too.
let resting; const tapped = (x, y, two, t) => { if (t.closest('button, a')) return false; clearTimeout(resting); if (!two) { if (t === glass) resting = setTimeout(pause, 345); return } const it = now(), had = struck(it); tell('hit'); Press.love(x, y); if (!had) love(it, true); if (IN) again(x, y, { from: false, easy: true }) };
Press.on($('main'), { ok: t => !t.closest('#hit, #steps, #trim, #glide, #bar, #hint :is(a, button), #saved') && !Trim.isOpen(), hold: (x, y) => pop(x, y), menu: (x, y) => pop(x, y), tap: tapped });
Press.on($('#glide'), { long: 270, hold: (x, y) => { tell('glide'); return Space.hold(x, y) }, menu: (x, y) => pop(x, y), tap: tapped });
Press.on($('#steps'), { ok: t => t.closest('[data-or], [data-key]'), tap: () => false, hold: (x, y, t) => pop(x, y, heldIn(t)), menu: (x, y, t) => pop(x, y, heldIn(t)) }); const heldIn = t => { const e = t.closest('[data-or], [data-key]'); return e.dataset.or ?? e.dataset.key };
const quiet = f => e => { e.currentTarget.blur(); f(e) }; $('#down').onclick = quiet(() => step(1)); $('#before').onclick = quiet(() => side(-1)); $('#after').onclick = quiet(() => side(1)); $('#who').onclick = $('#from').onclick = quiet(() => zoom(depth() === 'whole' ? depth(now(), null) : 'whole')); $('#edit').hidden = !IN; $('#edit').onclick = quiet(() => Trim.isOpen() ? Trim.shut() : trim()); $('#about').onclick = quiet(() => L.turn()); L.button.onclick = quiet(() => Trim.isOpen() ? Trim.shut() : L.turn()); for (const b of document.querySelectorAll('#lane [data-level]')) b.onclick = quiet(() => zoom(b.dataset.level));
// A press on the graph goes to the hit that is nearest, and in the full video to that very second.
const along_ = e => { const b = e.currentTarget.getBoundingClientRect(); return clamp((e.clientX - b.x)/b.width, 0, 1) }; $('#graph').onclick = quiet(e => P.list.at(-1)?.whole && !lined() ? (goTo(along_(e)*P.to), start()) : jump(under(e).key));
// The line under the picture goes along with the hand, and the video with it. In the full video it ticks where another chapter begins.
{ const b = $('#bar'), at = e => P.from + along_(e)*(P.to - P.from), in_ = t => S.row?.src === P.list.at(-1).src ? S.row.parts.findLastIndex(p => (p.from ?? p.a) <= t) : 0; let last = 0, was = 0; b.onpointerdown = e => { if (e.button || !P.begun || !P.on || P.to > 9e5) return; b.setPointerCapture(e.pointerId); b.classList.add('held'); shows(P.held = at(e)); was = in_(P.held) };
  b.onpointermove = e => { if (P.held == null) return; shows(P.held = at(e)); const ms = performance.now(), s = P.list.at(-1), n = in_(P.held); if (s.whole && n !== was) { was = n; window.Feel?.tick() } if (s.whole && ms - last > 300) { last = ms; P.deck.yt.seekTo(P.held, false) } };
  const let_ = went => () => { const t = P.held; if (t == null) return; P.held = null; b.classList.remove('held'); if (went) { goTo(t); if (P.list.at(-1).whole) along(t) } }; b.onpointerup = let_(true); b.onpointercancel = let_(false) }
$('#graph').onpointermove = e => e.pointerType === 'mouse' && about(under(e)); $('#graph').onpointerleave = () => about(); for (const [b, d] of [['#before', -1], ['#after', 1]]) { $(b).onpointerenter = e => { const y = e.pointerType === 'mouse' && beside(d); if (y) about({ key: y.key, title: titleOf(y) }) }; $(b).onpointerleave = () => about() }
// Up and down, and to the side. One move at a time.
let busy = 0; const free = () => performance.now() - busy > 420 && (busy = performance.now(), true);
function step(d) { if (!free()) return back(); if (lined() || (d < 0 && above())) { if (!lined()) tell('above'); return cross(d).then(start) } tell('next'); show(near(S.i, d), d); start() } function side(d) { if (!free()) return back(); tell('side'); if (!sideways(d)) back(); start() }
let sum = 0, rest; addEventListener('wheel', e => { if (over()) return; const across = Math.abs(e.deltaX) > Math.abs(e.deltaY) || e.shiftKey, by = across ? e.deltaX || e.deltaY : e.deltaY; if (!across && e.target.closest?.('#steps')) return; clearTimeout(rest); rest = setTimeout(() => sum = 0, 160); sum += by; if (Math.abs(sum) > 50 && Math.abs(sum) < 1e5) { across ? side(Math.sign(sum)) : step(Math.sign(sum)); sum = 1e6*Math.sign(sum) } }, { passive: true });
// The picture goes along with a finger, half as far, and hardly at all where there is nothing to go to.
// Up and down in a list goes through the list. At its end, and in one that is all there to see, it goes on to the next video.
let F = null; addEventListener('touchstart', e => { const t = e.touches[0], l = L.roll, inside = !!e.target.closest('.roll'), all = l.scrollHeight - l.clientHeight < 3; F = e.touches.length > 1 || over() || e.target.closest('#feels, dialog, #ways, #saved, #reach, #bar') ? null : { x: t.clientX, y: t.clientY, t: performance.now(), up: !inside || l.scrollTop + l.clientHeight > l.scrollHeight - 3, down: !inside || all, way: '' } }, { passive: true });
addEventListener('touchmove', e => { if (!F || over()) return; const dx = e.touches[0].clientX - F.x, dy = e.touches[0].clientY - F.y; if (!F.way) { if (Math.hypot(dx, dy) < 12) return; F.way = Math.abs(dx) > Math.abs(dy)*1.2 ? 'x' : 'y'; if (F.way === 'y' && !(dy < 0 ? F.up : F.down)) return void (F = null) } const to = F.way === 'x' ? beside(dx < 0 ? 1 : -1) : null; takes(to); F.way === 'x' ? drag(dx*(to ? .5 : .12), 0) : drag(0, dy*.5) }, { passive: true });
addEventListener('touchend', e => { const f = F; F = null; if (!f?.way) return; if (over()) return back(); const dx = f.x - e.changedTouches[0].clientX, dy = f.y - e.changedTouches[0].clientY, by = f.way === 'x' ? dx : dy; if (performance.now() - f.t > 1200 || Math.abs(by) < 48) return back(); if (f.way === 'y' || beside(Math.sign(dx))) window.Feel?.tick(); f.way === 'x' ? side(Math.sign(dx)) : step(Math.sign(dy)) }, { passive: true }); addEventListener('touchcancel', () => { F = null; back() });
const KEYS = [['Next chapter, or next step', '→ ←'], ['Next video, or next collection', '↓ ↑'], ['Chapters, auto play and more', 'The dots, G'], ['Hit, build-up, full video', '1 2 3'], ['This hits', 'The heart, Enter'], ...(IN ? [['Into the collection used last', 'Click twice, Shift P'], ['Choose a collection', 'Hold the heart']] : []), ['What can be done with it', 'Hold the screen, P'], ['Auto play', 'A'], ['Back or on 5 seconds', 'J L'], ['Pause', 'Space'], ...(IN ? [['Edit where it begins and ends', 'E']] : []), ['Where to', 'T'], ['More like this', 'M'], ...(IN ? [['Ask Claude to change it', 'C'], ['Share this one', 'S'], ['Library, search', '/']] : [])]; $('#help').append(...KEYS.map(([what, key]) => { const p = el('p', '', what); p.append(el('kbd', '', key)); return p })); $('#help').onclick = () => $('#help').hidden = true;
addEventListener('keydown', e => {
  if (Trim.isOpen() && !e.ctrlKey && !e.metaKey) { const does = { Escape: Trim.shut, e: Trim.shut, E: Trim.shut, ' ': pause }[e.key]; if (does) { e.preventDefault(); does() } return }
  if (over() || e.ctrlKey || e.metaKey || e.altKey) return; const k = e.key.length > 1 ? e.key : e.key.toLowerCase(), does = f => { e.preventDefault(); f() }, r = $('#lane').getBoundingClientRect(); if (!$('#help').hidden) return does(() => $('#help').hidden = true); if ((k === ' ' || k === 'Enter') && e.target.closest?.('button, a')) return; if (k === 'Escape' && L.isOpen()) return does(L.close);
  const act = ({ ArrowDown: () => step(1), PageDown: () => step(1), ArrowUp: () => step(-1), PageUp: () => step(-1), ArrowRight: () => side(1), ArrowLeft: () => side(-1), ' ': pause, k: pause, Enter: hit, h: hit, 1: () => zoom('hit'), 2: () => zoom('lead'), 3: () => zoom('whole'), j: () => skip(-5), l: () => skip(5), t: () => where(), '#': () => where(), e: trim, g: L.turn, m: () => into({ like: now().key }), a: () => goOn(), p: () => e.shiftKey ? IN && again(...Press.middle($('#hit'))) : pop(r.x + r.width/2, r.y), c: () => IN && wish(), s: () => IN && share(), '/': () => IN && (leave(), location.href = '/library' + (at() ? '?' + at() : '')), '?': () => $('#help').hidden = false })[k]; if (act) does(act) });
// After a click into YouTube's player the keys belong to it. They come back here, unless somebody went in there with the Tab key.
let tabbed = false; addEventListener('keydown', e => tabbed = e.key === 'Tab', true); addEventListener('blur', () => setTimeout(() => { if (document.activeElement?.tagName === 'IFRAME' && !tabbed) window.focus() }, 250));

// ---------- start ----------
// The dots stand beside the heart, and on a phone below it, at the end of the line with the title.
const seat = () => $(fixed.matches ? '#lane' : '#name').append(L.button); seat(); fixed.addEventListener('change', seat);
// Flow opens on the cut you are in, and the library on the place that plays.
const link = (text, to) => { const a = el('a', '', text); a.href = to; if (to === '/library') a.onpointerdown = a.onkeydown = () => a.href = to + (at() ? '?' + at() : ''); return a }; $('#ways').append(...(IN ? [link('Library', '/library'), ...(!SITE.site ? [] : [SITE.claude === 'no' ? link('Connect Claude', '/account#claude') : link('Account', '/account')])] : [link('Sign in', '/enter?to=/'), link('About', '/')]));
// It begins with the one the address names, or goes on where you were half an hour ago. One that is not in this part of the library comes with its row.
const first = d => { const last = d.mine.findLast(m => m.do === 'stay'), named = HERE.get('at'), key = named ?? (last && Date.now() - Date.parse(last.at + 'Z') < 1.8e6 ? keyIn(last.what) : null), i = key ? S.feed.findIndex(x => x.key === key || (song(x) && x.key.startsWith(key + '~'))) : 0; show(Math.max(0, i)); if (i < 0 && named) elsewhere(named) };
async function elsewhere(key) { const r = await get('/api/row?of=' + encodeURIComponent(key)).catch(() => null); if (!r?.of) return; S.known.set(r.src, bring(r)); const x = found(r.of); if (x) { S.cur = x; arrive(x) } }
(async () => {
  if (IN) for (const m of waiting()) await send('/api/mine', m).then(() => localStorage.removeItem('waiting')).catch(() => {});
  S.first = HERE.get('at') ?? undefined; const d = await place(S.q, from(S.first)); take(d); if (!S.feed.length) return location.replace(at() ? HOME : '/library');
  first(d); if (IN) answers(d.mine); lines()?.then?.(() => draw()); hint('Headphones on, then press play.', 1e6); $('#hint').classList.add('door');
  // Something was kept on another device, or by Claude: it is here a moment later, and what you are in goes on.
  let v = (await get('/api/version').catch(() => ({}))).v; const look = async () => { if (document.hidden || !IN) return; const n = (await get('/api/version').catch(() => ({ v }))).v; if (n === v) return; v = n; if (over()) return void (v = null); lines(); renew() };
  let last = Date.now(); setInterval(() => { if (Date.now() - last > (Date.now() < (S.quick ?? 0) || S.open ? 11000 : 59000)) { last = Date.now(); look() } }, 4000); addEventListener('visibilitychange', () => { if (document.hidden) leave(); else { S.since ||= performance.now(); look() } }); addEventListener('pagehide', leave) })().catch(e => hint(e.message, 1e6, 'Load it again', () => location.reload()));
