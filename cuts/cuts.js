/* The hits in YouTube's own player. Every one is a clip of its own: a line from a talk with what leads up to it, or a song where it lands. One plays at a time, you
   see it whole, and nothing lies over it. So it works on a phone, and on a page that is open to everybody.
   Sideways is the next one in the same line. In a video that is its next chapter, and in a collection the next step, where talks and songs come one after the other.
   Up and down is another video, or another collection.
   What plays stands alone: the picture, who it is, what it is about, the heart, and how much of it plays: the hit, the build-up, the full video, or once more what they have just heard. Everything
   else comes up from its own edge at the lower end and goes down again there: on a phone rows of pictures to go through sideways, and a tap plays. Nothing has to be held.
   A cut is only a proposal. Whoever goes back past its beginning or on past its end is in the full video, and what they have just heard comes round for as long as they like.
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
const S = { feed: [], i: 0, cur: null, hits: new Map(), q: Ways.read(location.search), goes: false, auto: { hit: true, ...JSON.parse(localStorage.auto ?? '{}') }, was: null, level: null, items: new Map(), rows: new Map(), known: new Map(), row: null, last: new Map(), stood: new Map(), since: 0, came: 0, rounds: 0, wide: false, loop: null, mark: null, past: null, over: null, bad: new Set(), fell: new Map(), asked: new Set(), taught: {}, told: new Set(JSON.parse(localStorage.told ?? '[]')) };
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
  Object.assign(E, { songs: d.songs, voices: d.voices, lanes: d.lanes, order: d.order, more: d.more, light: d.light, run: d.run, name: d.name }); Object.assign(E.media, d.media); S.items.clear(); S.rows.clear(); S.known.clear();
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
const depth = (x = now(), level = S.wide ? 'whole' : S.level) => level ?? (song(x) || struck(x) ? 'hit' : 'lead'), INTO = 14, END = .8, opens = x => { const p = S.known.get(srcOf(x))?.parts.find(p => p.key === x.key); return p?.from ?? cutOf(x).a };
const lasts = src => S.known.get(src)?.dur || (P.deck?.src === src && P.deck.long()) || 1e6, full = (s, to) => ({ kind: s.kind, src: s.src, a: 0, b: lasts(s.src) - END, at: 0, whole: true, to });
function parts(x, how, t) {
  if (how === 'whole') return [full(lineOf(x).all.find(p => p.hit), t ?? opens(x))];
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
let veiled; const veil = on => { clearTimeout(veiled); $('#picture').classList.toggle('veil', on); if (on) veiled = setTimeout(veil, 1100, false) };
function cue(i, melt) {
  P.turn?.(); clearTimeout(P.soon); const s = P.list[i], old = P.deck, others = P.decks.filter(d => d !== old);
  // It stands ready in another player. If not, the one that is on jumps, when it has this video. Only what no player has is loaded.
  const d = !P.begun && old ? old : (old && close(s) && holds(old, s) ? old : others.find(d => serves(d, s) && (d.src !== old?.src || d.mode === 'waiting'))) ?? (old && holds(old, s) ? old : others.filter(d => holds(d, s)).sort((a, b) => Math.abs(a.at - into_(s)) - Math.abs(b.at - into_(s)))[0] ?? others.find(d => d.mode === 'empty') ?? others.toSorted((a, b) => (b.want ?? 9) - (a.want ?? 9) || (a.left ?? 0) - (b.left ?? 0))[0] ?? old);
  Object.assign(P, { i, on: true, wait: true, asked: performance.now(), slow: false, deck: d }); if (!i) P.home = d;
  // A new piece in the same player starts a moment early and unheard, which is also the breath between the two.
  s.from = begins(s, i && d === old); if (!melt && (d.mode !== 'waiting' || !serves(d, s))) for (const x of others) if (x !== d) x.makeWay();
  // Within one clip the next picture comes when it moves. Until then the last one goes on, unheard, and then one melts into the other.
  // The still picture of another video stands there until that one moves, and never longer than a moment.
  if (P.begun && !melt && old?.src !== s.src) veil(true);
  if (d !== old) { P.turn = () => { clearTimeout(P.late); P.turn = null; for (const x of P.decks) x.box.classList.toggle('on', x === d); old?.rest() }; old?.volume(0); if (old && melt && P.begun) P.late = setTimeout(P.turn, 700); else P.turn() }
  const same = holds(d, s), had = d.mode; d.mode = P.begun ? 'on' : 'cued'; if (!d.open_) { d.src = s.src; d.ready.then(() => P.deck === d && P.list[P.i] === s && cue(i)); return } d.volume(s.kind === 'voice' && i ? 0 : loudness(s));
  if (!P.begun) { d.src = s.src; return d.yt.cueVideoById({ videoId: s.src, startSeconds: s.from }) }
  if (same && had !== 'opening') { if (Math.abs(d.time() - s.from) > .12) d.yt.seekTo(s.from, true); d.yt.playVideo() } else if (!same || Math.abs(d.at - s.from) > .6) { d.src = s.src; d.yt.loadVideoById({ videoId: s.src, startSeconds: s.from }) } }
const part = () => { const s = P.list[P.i], x = now(), c = cutOf(x); phase(s.kind === 'song' ? 'song' : s.loop ? 'line' : (s.whole ? P.t < c.a - .1 || P.t > c.b : P.t < lineOf(x).hit - .1) ? 'before' : 'line') }, phase = p => { if (body.dataset.phase !== p) body.dataset.phase = p };
// t: from which second, in the full video. melt: the last picture stays until the new one moves. rest: only so many seconds of it are left, because they went back into it.
function play(t, melt, rest) {
  S.wide = false; S.loop = S.mark = S.past = null; P.list = parts(now(), depth(), t); let i = 0; if (rest) { const { at, a, b } = P.list.at(-1), to = Math.max(P.list[0].at, at + b - a - rest); i = Math.max(0, P.list.findLastIndex(s => s.at <= to)); P.list[i].to = P.list[i].a + to - P.list[i].at }
  const s = P.list[i]; P.t = s.to == null ? s.at : s.at + s.to - s.a; P.i = i; part(); cue(i, melt); bar(); if (rest && !s.whole) delete s.to }
// To a second on the clock of what plays. The line is there right away. The video is told a few times a second at most, so that many steps are one, and the last one always counts.
function goTo(t) { const i = Math.max(0, P.list.findLastIndex(s => s.at <= t + .001)), s = P.list[i], a = clamp(s.a + t - s.at, s.a, s.b - .4); P.t = s.at + a - s.a; shows(P.t); lights(); if (i !== P.i) { s.to = a; cue(i); return void delete s.to } s.from = a; Object.assign(P, { wait: true, asked: performance.now(), slow: false }); goes() }
function goes() { clearTimeout(P.soon); const ms = performance.now(), left = (P.sent ?? 0) + 220 - ms, d = P.deck; if (!P.wait) return; if (left > 0) return void (P.soon = setTimeout(goes, left)); P.sent = ms; d.yt.seekTo(P.list[P.i].from, true); if (d.state() !== 1) d.yt.playVideo() }
// What comes next stands ready, one after the other and only while this one runs: the next piece of it, its own beginning for the next round, the clip beside it
// and the one below. What the player that is on has loaded already needs none of that: it only goes there. As many of them as there are players for. The one somebody has just left is kept the longest.
function ahead() {
  if (P.decks.length < 2 || P.wait || !fed() || P.decks.some(d => d !== P.deck && (d.mode === 'opening' || d.state() === 3) && performance.now() - d.asked < 30000)) return;
  const first = (x, level) => x && x !== now() ? parts(x, depth(x, level))[0] : null, side = beside(1), free = P.decks.filter(d => d !== P.deck && d.mode !== 'on'), left = [];
  const want = [P.list[P.i + 1] ?? (S.loop && P.list[0]), first(side, side && keeps(side)), S.goes || P.list[0].whole ? null : P.list[0], first(below(), null)].filter(s => s && !S.bad.has(s.src) && !close(s)).filter((s, i, all) => all.findIndex(q => q.src === s.src && Math.abs(into_(q) - into_(s)) < .5) === i).slice(0, P.decks.length - 1);
  for (const d of free) d.want = 9; for (const [i, s] of want.entries()) { const d = free.find(d => d.want === 9 && serves(d, s)); if (d) d.want = i; else left.push([i, s]) }
  for (const [i, s] of left) { const none = free.filter(d => d.want === 9).sort((a, b) => (a.left ?? 0) - (b.left ?? 0)), d = none.find(d => d.mode === 'waiting' && d.src === s.src) ?? none.find(d => d.mode === 'empty') ?? none[0]; if (d) { d.want = i; d.open(s.src, begins(s)) } return } }
// On a slow line what plays comes first: its next ten seconds, or all that is left of it.
const fed = () => P.deck.loaded() > Math.min(P.list[P.i].b, P.deck.time() + 10) - .3;
function tick() {
  const d = P.deck, ms = performance.now(); glass?.classList.toggle('on', P.begun && d?.mode === 'on' && (!P.wait || ms - P.asked < 4000)); if (!d?.open_ || !P.on || !P.begun) return; const s = P.list[P.i], st = d.state(), t = d.time(), last = P.i === P.list.length - 1;
  // Just after a jump YouTube still tells the second it came from. If it has not gone there a while later, it is told once more.
  if (P.wait) { const long = ms - P.asked, there = t > s.from - 1.5 && t < Math.min(s.b - .15, s.from + 2.5 + long/1000); body.classList.toggle('waits', long > 350); if (long > 9000 && !P.slow) { P.slow = true; hint('YouTube is taking its time.', 6000) } if (st !== 1 || !there) { if (st === 1 && long > 2500 && ms - (P.told ?? 0) > 2500) { P.told = ms; d.yt.seekTo(s.from, true) } return } P.wait = false; body.classList.remove('waits'); P.turn?.(); veil(false); P.gap = long; S.failed = 0 }
  // It ran dry in the middle. Whatever is being loaded for later makes way.
  if (st !== 3) P.dry = ms; else if (ms - P.dry > 900) for (const x of P.decks) if (x !== d) x.makeWay();
  if (st !== 1) return;
  // YouTube's own hand can take it somewhere else, with two taps on its picture. That is the full video then.
  if (t < s.a - 2.5 || t > s.b + 2.5) { P.out ||= ms; if (ms - P.out > 600) { P.out = 0; S.loop || Trim.isOpen() ? d.yt.seekTo(s.a, true) : widen(s, t) } return } P.out = 0; P.t = s.at + t - s.a; part(); if (s.b > 9e5 && d.long()) { s.b = d.long() - END; bar() }
  // A voice comes in at its first word, and a song fades where it is left.
  d.volume(t < s.a - BEFORE - .02 && s.kind === 'voice' ? 0 : loudness(s)*(last && s.kind === 'song' ? clamp((s.b - t)/.5, 0, 1) ** 1.4 : 1)); if (P.held == null) shows(P.t);
  if (ms - (P.looked ?? 0) > 400) { P.looked = ms; ahead(); if (s.whole) { along(t); lights() } if (ms - S.came > 9000) lesson() } if (t < s.b - .04) return; last ? round() : cue(P.i + 1, 1) }
// Each one comes round again until somebody goes on, or it goes on by itself: through the collection, or through the chapters of this video and then to the next one. Never
// while a finger has the page. What was heard last is remembered (S.past), because whoever goes back now means that.
function round() {
  S.rounds++; if (S.loop) { P.t = S.loop.a; return cue(0, 1) } const was = S.over = { x: now(), i: S.i, level: depth() === 'whole' ? 'whole' : S.level }; if (S.goes && !F?.way && !Trim.isOpen() && onward()) return;
  S.over = null; S.past = was; P.list = parts(now(), depth(), 0); P.t = P.list[0].at; cue(0, 1); bar() }
function onward() { if (lined()) return sideways(1); const i = nth(); if (depth() !== 'whole' && i >= 0 && i < S.row.parts.length - 1) return sideways(1); const j = near(S.i, 1); if (S.feed[j] === now()) return false; show(j, 1, S.level, 0); return true }
// In the full video you come from one chapter into the next. Nothing jumps: only what is said about it changes, and what the heart means.
const leads = p => p.from ?? Steps.opening(S.items.get(p.key)?.v?.cuts) ?? p.a, chapter = (t, since) => Steps.chapter(S.row.parts, t, leads, now().key, since), went = { t: -9, since: 0 };
function along(t) { const r = S.row; if (lined() || r?.src !== P.list[P.i].src) return; if (t < went.t - .3 || t > went.t + 2.5) went.since = t; went.t = t; const x = found(chapter(t, went.since)?.key); if (!x || x.key === now().key) return; const j = S.feed.findIndex(y => y.key === x.key); if (j >= 0 && !E.light) S.i = j; S.cur = x; named(); credit(); bar(); draw() }
function turned(s) { if (s === 1 && !P.begun) { P.begun = true; P.asked = S.came = performance.now(); P.deck.mode = 'on' } if (s === 1) { if ($('#hint').classList.contains('door')) hint(''); S.since ||= performance.now() } }
function blocked() { P.begun = false; veil(false); hint('Press play in the picture once. After that it goes by itself.', 1e6); $('#hint').classList.add('door') }
function start() { if (P.begun || !P.deck?.open_) return; P.begun = true; P.deck.mode = 'on'; P.asked = S.came = performance.now(); P.deck.volume(loudness(P.list[P.i])); P.deck.yt.playVideo() }
const pause = () => { if (!P.begun) return start(); P.deck.state() === 1 ? P.deck.yt.pauseVideo() : P.deck.yt.playVideo() };
for (let n = SAFARI ? 1 : 4; n--;) P.decks.push(new Deck()); { const w = new Worker('/cuts/clock.js'); w.onmessage = tick }      // a worker keeps time when this tab lies behind another one
// Its owner has the picture itself under the hand. It lets go of it as long as YouTube has something else to show or to ask there.
const glass = OWN ? $('#picture').appendChild(el('div')) : null; if (glass) glass.id = 'glass';
// A video YouTube will not play here: on to the next one, and it says so. Where only its player stumbled, that one begins again, twice at most.
function failed(d, code) {
  const { src } = d, n = S.fell.get(src) ?? 0, { key } = now(), number = /^[\d.]+$/.test(location.hostname); console.warn('YouTube refused', src, code); if (![100, 101, 150].includes(code) && n < 2) { S.fell.set(src, n + 1); d.mode = 'empty'; d.src = null; if (d === P.deck) cue(P.i); return } d.mode = 'failed'; S.bad.add(src); if (d !== P.deck) return; if ((S.failed = (S.failed ?? 0) + 1) > 6) return hint('YouTube is not playing anything here right now.', 1e6); number && SITE.home ? hint('YouTube holds this one back at this address.', 9000, 'Play it online', () => { leave(); location.href = `${SITE.home}/?${new URLSearchParams({ at: key })}` }) : hint(`YouTube will not play this one ${number ? 'at this address' : 'here'}.`, 5000); if (!(lined() ? sideways(1) : S.feed.length > 1 && (show(near(S.i, 1), 1), true))) P.on = false }

// ---------- moving ----------
function leave() { const x = now(); if (!S.since || !x) return; const secs = Math.round((performance.now() - S.since)/1000); if (secs > 4 && P.begun && IN) keep({ do: 'stay', what: id(x), secs, rounds: S.rounds }); S.since = 0 }
// On a phone the page goes along with the finger, just as far, and the next one comes right behind it: its picture and its words, laid out like the page itself. In one video
// the picture stays where it is and only goes to another second. Then the words alone move, each in its own line. In a wide window it is a short step instead.
const SOFT = 'cubic-bezier(.16, .8, .24, 1)', moved = (x, y) => `translate(${x}px, ${y}px)`, words = () => [$('#about').firstChild, $('#know').firstChild], page = () => (fixed.matches ? ['#frame', '#name', '#lane', '#know', ...(L.isOpen() ? ['#steps'] : [])] : ['#frame', '#credit']).map($), inside = (x, dx) => !!dx && !!x && !!now() && srcOf(x) === srcOf(now());
let stage = [], off = [0, 0], N = null, landed = 0, flick = 0;      // what moves, how far it is now, what comes behind it, until when that is on its way, and how fast the finger let go
// What the other one says, beside what stands there: [[what it is, how far away]]
const saysOf = x => [['#about', titleOf(x)], ['#know', needs(x)[0]]].map(([to, text]) => { const b = $(to), s = el('span', 'comes', text); b.append(s); return [s, b.offsetWidth] });
// And this page once more, with the other one in it
function sheetOf(x, dy) {
  const main = $('main'), m = main.cloneNode(false), screen = $('#screen').cloneNode(false), frame = $('#frame').cloneNode(false), picture = $('#picture').cloneNode(false), line = $('#bar').cloneNode(false), [says, free] = needs(x), q = s => m.querySelector(s); picture.className = line.className = ''; picture.style.backgroundImage = `url("${pic(face(x))}")`; line.style.setProperty('--at', 0); frame.append(picture, line); screen.append(frame);
  m.append(screen, $('#credit').cloneNode(true), $('#lane').cloneNode(true)); for (const e of m.querySelectorAll('*')) e.style.transform = ''; m.classList.remove('loops'); m.classList.add('comes'); m.inert = true; q('#who').textContent = whoOf(x); q('#about').firstChild.textContent = titleOf(x); q('#hit').setAttribute('aria-pressed', struck(x)); K.lit(depth(x, dy ? null : keeps(x)), q('nav')); q('#again').replaceChildren(); q('#know').firstChild.textContent = says; q('#know').classList.toggle('free', free); main.append(m); return [[m, dy ? main.clientHeight : innerWidth]] }
// x comes in from there, and this is what makes way for it.
function takes(x, dx = 0, dy = 0) {
  const to = inside(x, dx) ? words() : page(); if (to.length !== stage.length || to.some((e, i) => e !== stage[i])) { for (const e of stage) e.style.transform = ''; stage = to }
  if (N && N.key === x?.key && N.dx === dx && N.dy === dy) return; N?.gone(); N = null; if (!x || !(dx || dy) || !fixed.matches || calm) return; const all = inside(x, dx) ? saysOf(x) : sheetOf(x, dy); N = { key: x.key, dx, dy, all, gone() { for (const [e] of all) e.remove() } }; put(...off) }
const comes = (n, far, x, y) => moved(n.dx*far + x, n.dy*far + y);
function put(x, y) { off = [x, y]; for (const e of stage) e.style.transform = x || y ? moved(x, y) : ''; if (N) for (const [e, far] of N.all) e.style.transform = comes(N, far, x, y) }
function back() { const [x, y] = off, n = N, how = { duration: 240, easing: SOFT }; N = null; put(0, 0); if (!(x || y) || calm) return n?.gone(); for (const e of stage) e.animate([{ transform: moved(x, y) }, { transform: 'none' }], how); if (!n) return; for (const [e, far] of n.all) e.animate([{ transform: comes(n, far, x, y) }, { transform: comes(n, far, 0, 0) }], { ...how, fill: 'forwards' }); setTimeout(n.gone, 240) }
// Out with this one and in with the next. It goes on as fast as the finger was.
function glide(dx, dy, then) {
  const [x, y] = off, n = N, from = stage, speed = flick, FAR = 56; flick = 0; if (calm || !(dx || dy)) { N = null; n?.gone(); put(0, 0); return then() } P.on = false; P.deck?.volume(0);
  if (n) { const [[m, far]] = n.all, left = Math.abs(dx ? dx*far + x : dy*far + y), ms = clamp(left/Math.max(speed, 2.4), 140, 300), how = { duration: ms, easing: speed > 1 ? 'cubic-bezier(.2, .6, .35, 1)' : 'cubic-bezier(.3, .1, .25, 1)', fill: 'forwards' }, all = from.map(e => e.animate([{ transform: moved(x, y) }, { transform: moved(-dx*far, -dy*far) }], how)); m.animate([{ transform: comes(n, far, x, y) }, { transform: 'none' }], how); landed = performance.now() + ms; return void setTimeout(() => { if (N === n) N = null; then(); put(0, 0); for (const a of all) a.cancel(); n.gone(); L.rise() }, ms) }
  put(0, 0); for (const e of from) e.animate([{ transform: moved(x, y), opacity: 1 }, { transform: moved(x - dx*FAR, y - dy*FAR), opacity: 0 }], { duration: 140, easing: 'ease-in', fill: 'forwards' });
  setTimeout(() => { then(); for (const e of from) { e.getAnimations().forEach(a => a.cancel()); e.animate([{ transform: moved(dx*FAR, dy*FAR), opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 300, easing: SOFT }) } }, 140) }
// From one chapter to the next there is no way to go: the video is there at once, and only its words come in from that side.
function slips(dx, then, was) {
  const [x, y] = off, how = { duration: 260, easing: SOFT }, old = fixed.matches && !calm && !L.isOpen() ? saysOf(was) : null; N?.gone(); N = null; flick = 0; then(); put(0, 0); if (calm) return;
  words().forEach((e, i) => e.animate([{ transform: old ? moved(dx*old[i][1] + x, y) : moved(dx*30, 0), opacity: old ? 1 : .4 }, { transform: 'none', opacity: 1 }], how)); for (const [e, far] of old ?? []) { e.animate([{ transform: moved(x, y) }, { transform: moved(-dx*far, 0) }], { ...how, fill: 'forwards' }); setTimeout(() => e.remove(), 260) } }
function show(i, d = 0, level = null, t) { leave(); const x = d ? enters(i) : S.feed[i]; takes(x, 0, d); S.i = i; S.level = level; S.cur = x; glide(0, d, () => arrive(x, t)) }
function sideways(d, key) { const x = key ? found(key) : beside(d), on = now(); if (!x || x.key === on.key) return false; const level = keeps(x), j = S.feed.findIndex(y => y.key === x.key), in_ = inside(x, 1); leave(); takes(x, d); if (j >= 0 && (lined() || !E.light)) S.i = j; S.level = level; S.cur = x; in_ ? slips(d, () => arrive(x, undefined, true), on) : glide(d, 0, () => arrive(x)); return true }
const named = () => { const x = now(), at_ = at(), key = 'at=' + encodeURIComponent(x.key); $('#light').style.backgroundImage = $('#picture').style.backgroundImage = `url("${pic(face(x))}")`; history.replaceState(null, '', `${HOME}?${at_ ? at_ + '&' : ''}${key}`) };
// The pictures of those around it are there before a finger brings them in.
const around = () => S.near = [below(), beside(1), beside(-1), !lined() && S.feed[near(S.i, -1)]].filter(x => x && !inside(x, 1)).map(x => { const i = new Image(); i.src = pic(face(x)); return i });
// What is known about this video already stands there at once. Only for a new one it is asked for.
async function arrive(x, t, melt, rest) {
  S.cur = x; S.since = S.came = performance.now(); S.rounds = 0; S.last.set(srcOf(x), S.i); S.stood.set(S.i, x.key); G.spots.set(at(), x.key); S.row = has(x); credit(); named(); play(t, melt, rest); S.past = S.over; S.over = null; draw(); if (fixed.matches) setTimeout(() => now() === x && around(), 400);
  if (S.feed.length - S.i < 15) grow(); if (!S.row) { const r = await row(x); if (now() !== x && (lined() || srcOf(now()) !== srcOf(x))) return; S.row = r; draw() } if (lined()) return; const y = below(); if (y) row(y) }      // and what is in the next one is there before they are
// The talk or the song it is in, with everything in it. All of that can play as soon as it is here.
const cutsOf = x => JSON.stringify([titleOf(x), x.v?.cuts ?? x.s.only]), bring = r => { E.media = { ...r.media, ...E.media }; for (const k of [...r.parts.map(p => p.key), r.next, r.prev]) { const x = k && made(k, r), had = S.items.get(k); if (x && !(had && cutsOf(had) === cutsOf(x))) S.items.set(k, x) } return r }, has = x => { const r = S.known.get(srcOf(x)); return r?.parts.some(p => p.key === x.key) ? r : null };
function row(x) { const had = has(x), key = x.key; if (had) return Promise.resolve(had); if (!S.rows.has(key)) S.rows.set(key, get(`/api/row?of=${encodeURIComponent(key)}&${asks(S.q)}`).then(r => { if (!r.of) return null; S.known.set(r.src, bring(r)); return r }).catch(() => { S.rows.delete(key); return null })); return S.rows.get(key) }
// The hit alone, with what builds up to it, or the full video. What plays goes on when it belongs to that as well, and only the line under it changes. Whoever asks for what builds up to it hears it from its beginning.
function zoom(to) {
  const x = now(), was = depth(); tell('level'); if (to === was && !S.loop) { if (S.wide) { S.wide = false; S.level = to } return start() } const t = P.deck?.time() ?? 0, on = P.begun && P.on && !P.wait && P.deck.mode === 'on' && P.deck.src === srcOf(x); S.level = to; S.wide = false; S.loop = S.mark = S.past = null;
  const list = parts(x, to, on ? t : undefined), i = list.findIndex(s => s.src === srcOf(x) && t > s.a - .1 && t < s.b - .5); if (on && i >= 0 && !(was === 'hit' && to === 'lead')) { Object.assign(P, { list, i, t: list[i].at + t - list[i].a }); delete list[i].to; part(); bar() } else play(); draw(); start() }

// ---------- back and on ----------
// What hits somebody today is not always what was cut out. So they go back and on wherever they are. Past the beginning or the end of a cut the full video opens at that second
// (S.wide), and nothing stops for it. What they chose (S.level) stays as it is, and the next one comes as it always does.
const second = () => { const s = P.list[P.i]; return s.a + P.t - s.at };
function seek(by) {
  if (!P.begun || !P.on) return start(); const s = P.list[P.i], from = second(), end = P.list.at(-1), p = S.past, t = Loop.to(P.t, by, P.from, p ? 2 : 1); tell('back');
  if (S.loop) { const l = Loop.past(S.loop, t, lasts(s.src)); return ends(l.a, l.b, l.t) }
  // It has just begun by itself, so what they heard a moment ago is the end of what was there before.
  if (t < P.from && p) { S.past = null; if (p.x !== now()) return returns(p, P.from - t); goTo(Math.max(P.from, P.to + t - P.from)); return void (S.mark = { src: end.src, t: second(), was: end.b, at: performance.now() }) }
  if (s.whole) goTo(clamp(t, 0, P.to - 1)); else if (t < P.from) widen(P.list[0], P.list[0].a + t - P.from); else if (t > P.to - .3) widen(end, end.b + t - P.to); else goTo(t); S.mark = Loop.mark(S.mark, s.src, from, second(), performance.now()) }
// The full video, from a second of the piece that played
function widen(s, t) {
  const w = full(s), here = P.deck.src === s.src; t = clamp(t, 0, lasts(s.src) - 2); S.wide = true; S.past = null; Object.assign(P, { list: [w], i: 0, t }); if (!here) { w.to = t; cue(0); delete w.to } bar(); if (here) goTo(t); part(); along(t); draw() }
// It went on by itself, and they want once more what was there a moment ago: its last seconds.
function returns({ x, i, level }, left) { const on = now(), in_ = inside(x, 1), way = in_ || lined() ? [-1, 0] : [0, -1], there = () => arrive(x, undefined, in_, left); leave(); takes(x, ...way); S.i = i; S.level = level; S.cur = x; in_ ? slips(-1, there, on) : glide(...way, there) }

// ---------- again ----------
// What they have just heard comes round, and the picture goes on when it is in there already. When they let go, what was there before plays on from this very second: the cut if it
// belongs to that, or else the full video.
function again() {
  if (S.loop) return tell('loop'), letGo(); if (!P.begun || !P.on) return start(); const s = P.list[P.i], t = second(), c = cutOf(now()), begin = S.known.get(s.src)?.parts.flatMap(p => [leads(p), p.a]) ?? []; tell('again');
  const [a, b] = Loop.heard({ t, mark: S.mark?.src === s.src ? S.mark : null, starts: [...begin, ...(s.whole ? [] : [s.a]), ...(c.src === s.src ? [c.a] : [])], cut: s.whole ? null : [s.a, s.b], long: lasts(s.src) });
  S.loop = { src: s.src, kind: s.kind, a, b, key: null }; S.mark = S.past = null; Object.assign(P, { list: [{ kind: s.kind, src: s.src, a, b, at: a, loop: true, from: s.from }], i: 0, t }); if (S.held?.a === a && S.held.b === b && Row.hit(S.hits)(S.held)) S.loop.key = S.held.key; if (t < a - .5 || t > b - 1) { P.t = a; cue(0, 1) } part(); bar(); draw(); if (!S.told.has('loop')) hint(IN ? 'It repeats until you let go. The heart keeps it.' : 'It repeats until you let go.', 6000) }
function letGo() {
  const s = P.list[0], t = P.t, { a, b, key } = S.loop; S.held = key && { a, b, key }; S.loop = null; let list = parts(now(), depth()), i = list.findIndex(p => p.src === s.src && t > p.a - .1 && t < p.b - .5); if (i < 0) { S.wide = true; list = [full(s)]; i = 0 }
  delete list[i].to; list[i].from = s.from; Object.assign(P, { list, i, t: list[i].at + t - list[i].a }); S.mark = { src: s.src, t: a, was: b, loop: true }; part(); bar(); draw() }
// It begins or ends somewhere else now, and t is where it plays. A cut that was made of it goes along, as soon as the hand rests.
function ends(a, b, t) { const l = S.loop; if (!l) return bar(); const other = l.a !== a || l.b !== b; Object.assign(l, { a, b }); Object.assign(P.list[0], { a, b, at: a }); bar(); goTo(t); if (other && l.key) follows(l) }
const follows = l => { clearTimeout(l.later); l.later = setTimeout(() => l.key && l.key !== 'soon' && send('/api/keep', { part: { key: l.key, a: l.a, b: l.b } }).then(() => anew(l.key), e => hint(e.message, 4000)), 900) };
// On a keyboard: here it begins, and there it ends.
const edge = end => { if (!P.begun || !P.on) return; const t = +second().toFixed(2), l = S.loop; if (l) return end === 'a' ? t < l.b - 1 && ends(t, l.b, t) : t > l.a + 1 && ends(l.a, t, l.a); if (end === 'b') return again(); S.mark = { src: P.list[P.i].src, t, was: t, sure: true }; hint('It begins here. Press ] where it ends.', 6000) };
const K = Loop.on({ nav: $('#lane nav'), box: $('#again') }, { zoom: to => zoom(to), again, set: (a, b, end) => ends(a, b, end === 'b' ? Math.max(a, b - 3) : a), to: t => goTo(t) });

// ---------- from one collection to another ----------
const G = Steps.ring({ q: () => S.q, place, bring: d => E.media = { ...d.media, ...E.media } }), lines = () => IN && G.load();
function below() { if (!lined()) return S.feed.length > 1 ? enters(near(S.i, 1)) : null; const x = G.coming(1), key = G.entry(x); return key ? made(key, x.d) : null }
// They lie above the first one of everything, so up from there leads into them and down out again.
const above = () => !at() && near(S.i, -1) >= S.i && G.coming(-1);
async function cross(d) { const a = at(), x = G.coming(d); if (!x?.d) back(); const got = x && (x.d ?? await x.got); if (at() !== a) return; if (!got || !await into(x.q, null, d, got)) return back(); hint(E.run?.title ?? (S.q.hit ? 'What hit you' : 'Everything'), 2000) }
// Another part of the library takes the place of this one.
async function into(q, key, d = 1, old) {
  const got = old ?? await place(q, from(key)).catch(e => (hint(e.message, 4000), null)); if (!got) return false; if (!got.order.length) return hint('Nothing is in there yet.', 3000), false;
  leave(); const was = at(); S.q = q; S.first = key; S.row = null; S.last.clear(); S.stood.clear(); take(got, old); const to = key ?? (at() !== was ? G.spots.get(at()) : null), i = to ? S.feed.findIndex(x => x.key === to) : 0; if (IN && at()) keep({ do: 'go', what: at() }); show(Math.max(0, i), d); return true }

// ---------- what they keep ----------
// Somebody who is not signed in keeps it in this browser until they are.
const waiting = () => JSON.parse(localStorage.waiting ?? '[]'), keep = v => IN ? send('/api/mine', v, { keepalive: true }).catch(e => { if (e.enter) hint('You are signed out.', 9000, 'Sign in', enter); else hint(e.message, 4000) }) : v.do === 'stay' ? null : (localStorage.waiting = JSON.stringify([...waiting().filter(m => m.what !== v.what), ...(v.do === 'hit' ? [v] : [])].slice(-40)), v.do === 'hit' && hint('Kept in this browser.', 12000, 'Sign in to have it everywhere', enter));
const enter = () => location.href = '/enter?to=' + encodeURIComponent('/' + location.search);
// From the next round on only what hit them comes round again. The full video goes on.
const hitIn = x => { const { hit, all } = lineOf(x), p = all.find(p => p.hit); return [hit, hit + p.b - p.a].map(t => +t.toFixed(2)) };
function love(x, on, was) { if (!on) { for (const what of hearts(x)) { S.hits.delete(what); keep({ do: 'unhit', what }) } } else { const [a, b] = was ?? hitIn(x); S.hits.set(id(x), [a, b]); if (S.level !== 'whole') S.level = null; keep({ do: 'hit', what: id(x), from: a, to: b, when: +P.t.toFixed(2) }) } bar(); nav(); draw(); Press.beat($('#hit'), on) }
// In the full video it means the cut that this second belongs to. Where there is none, it means what they have just heard.
const inCut = () => { const s = P.list[P.i]; if (!s?.whole) return true; const p = S.known.get(s.src)?.parts.find(p => p.key === now().key); return !p || (P.t > leads(p) - 1 && P.t < p.b + 4) };
const same = () => S.loop && !S.loop.key ? Loop.like(S.known.get(S.loop.src)?.parts, S.loop) : null, loved = () => !!S.loop?.key || !!same() && Row.hit(S.hits)(same());      // what comes round is kept already
const lights = () => { const on = String(S.loop ? loved() : struck(now()) && inCut()), b = $('#hit'); if (b.getAttribute('aria-pressed') !== on) b.setAttribute('aria-pressed', on) };
function hit() { if (!S.loop && P.begun && !inCut()) again(); if (S.loop) return keepPart(); const x = now(), on = !struck(x); tell('hit'); if (!IN) hint(''); love(x, on); if (on) offer(x) }
// Two presses on the picture say it as well, and nothing takes it back there.
const likes = (x, y) => { const it = now(); tell('hit'); Press.love(x, y); if (S.loop || !inCut()) return loved() ? offer(same() ?? S.loop) : hit(); if (!struck(it)) love(it, true); offer(it) };
// What comes round becomes a cut like every other one, and goes on coming round. The next press takes it out again. In a song it is one more place, in a talk a line of its own.
async function keepPart() {
  const l = S.loop, { a, b, key: was } = l, { key: near } = now(), there = same(); tell('hit'); if (there) { const x = found(there.key), on = !loved(); if (!x) return; love(x, on); return on ? offer(x) : null } if (!IN) return hint('It becomes a cut of yours once you are signed in.', 9000, 'Sign in', enter); if (l.busy) return; l.busy = true; l.key = was ? null : 'soon'; bar(); Press.beat($('#hit'), !was);
  try {
    if (was) { await send('/api/keep', { part: { away: was } }); S.hits.delete(l.kind === 'song' ? ` > ${was} 1` : `${was} > - 1`); await anew(near); hint('It is gone again.', 2400) }
    else { const r = await send('/api/keep', { part: { src: l.src, a, b, near, length: P.deck.long() } }); if (r.was) renamed(r.was, r.now); l.key = r.key; const x = await anew(r.key), [from, to] = x ? hitIn(x) : [0, +(b - a).toFixed(2)], what = l.kind === 'song' ? ` > ${r.key} 1` : `${r.key} > - 1`; S.hits.set(what, [from, to]); keep({ do: 'hit', what, from, to, when: to }); draw(); offer(l); if (l.a !== a || l.b !== b) follows(l) }
  } catch (e) { l.key = was; e.enter ? hint('You are signed out.', 9000, 'Sign in', enter) : hint(e.message, 5000) } l.busy = false; if (S.loop === l) bar() }
// The video it is in is asked for once more, so that what was made or changed just now stands in there like everything else.
async function anew(key) { S.rows.clear(); const r = await get('/api/row?of=' + encodeURIComponent(key)).catch(() => null); if (!r?.of) return null; S.known.set(r.src, bring(r)); if (srcOf(now()) === r.src && has(now())) S.row = r; bar(); draw(); return found(r.of) }
// A song that came with the app is their own from then on, and every place in it goes by another name.
function renamed(from, to) {
  const name = k => k.startsWith(from + '~') ? to + k.slice(from.length) : k; for (const x of new Set([...S.feed, ...S.items.values(), now()])) if (x.s && name(x.key) !== x.key) { x.key = x.s.key = name(x.key); delete x.card }
  S.items = new Map([...S.items].map(([k, x]) => [name(k), x])); S.hits = new Map([...S.hits].map(([k, v]) => [k.startsWith(' > ') ? ' > ' + name(k.slice(3)) : k, v])); E.order = E.order.map(name); E.songs = Object.fromEntries(Object.entries(E.songs).map(([k, s]) => [name(k), s])); for (const s of E.run?.steps ?? []) for (const a of [s, ...s.all ?? []]) a.key = name(a.key); G.clear(); named() }
// Where it is now, and the way into a collection
const offer = x => IN && hint('Kept in What hit you.', 5500, 'Add to a collection', () => putIn(x.key));

// ---------- on screen ----------
let hintT; function hint(text, ms = 5000, act, does) { const h = $('#hint'); clearTimeout(hintT); h.classList.toggle('on', !!text); h.classList.remove('door', 'late'); if (!text) return; h.replaceChildren(text); if (act) { const b = el('button', '', act); b.onclick = () => { h.classList.remove('on'); does() }; h.append(b) } hintT = setTimeout(() => h.classList.remove('on'), ms) }
const tell = k => { if (S.told.has(k)) return; S.told.add(k); localStorage.told = JSON.stringify([...S.told]); if (S.lesson === k) $('#hint').classList.remove('on') };
// What there is besides pressing play is said one thing at a time, once for each clip and twice at most, until somebody has done it.
const LESSONS = {
  hit: () => !struck(now()) && 'Press the heart when it hits you. Then only that repeats.',
  back: () => finger() || !!glass ? `${finger() ? 'Tap' : 'Click'} twice on the left to go five seconds back.` : 'The key J goes five seconds back.',
  again: () => !S.loop && 'Repeat brings back what you just heard, until you press it again.',
  next: () => !lined() && (finger() ? 'Swipe up for the next one.' : 'The arrow down brings the next one.'),
  side: () => beside(1) && (lined() || S.row?.parts.length > 1) && `${finger() ? 'Swipe sideways for' : 'The arrow right brings'} the next ${lined() ? 'step' : song(now()) ? 'part of this song' : 'chapter'}.`,
  more: () => !fixed.matches && `Hold ${OWN ? 'the picture' : 'the mouse down beside the picture'} for what can be done with it.`,
  above: () => { const x = !fixed.matches && above(); return x && `${finger() ? 'Swipe down from here for' : 'The arrow up leads to'} ${x.q.hit ? 'what hit you' : 'your collections'}.` } };
function lesson() { const x = now(); if (S.lessonAt === x || over() || (fixed.matches && L.isOpen()) || $('#hint').classList.contains('on')) return; S.lessonAt = x; for (const [k, says] of Object.entries(LESSONS)) { const text = !S.told.has(k) && (S.taught[k] ?? 0) < 2 && says(); if (text) { S.lesson = k; S.taught[k] = (S.taught[k] ?? 0) + 1; return hint(text, 7000) } } }
// Who it is and where it is from. Whoever gives their music away for free is named as they ask to be.
const needs = x => { const free = x.s?.credit?.split(' | ').slice(0, 2).join('. '); return [x.v?.need ?? free ?? '', !!free] };
function credit() { const x = now(), [says, free] = needs(x); $('#who').textContent = whoOf(x); $('#from').textContent = x.v?.from ?? ''; $('#from').hidden = song(x); $('#know').firstChild.textContent = says; $('#know').classList.toggle('free', free); $('#know').title = x.s?.credit?.replaceAll(' | ', '\n') ?? ''; nav(); document.title = `${titleOf(x)}, ${whoOf(x)}` }
// Under the picture is what plays, from its first second to its last. The tick is where the hit begins, and rose is what hit them. Of the full video it shows every hit
// in there, and the second you are at.
function bar() {
  const x = now(), l = lineOf(x), p = l.all.find(p => p.hit), end = P.list.at(-1), whole = !!end.whole, loop = !!end.loop, had = loop ? loved() : struck(x), lit = Row.hit(S.hits), b = $('#bar'); P.from = P.list[0].at; P.to = end.at + end.b - end.a; const at = t => +(clamp((t - P.from)/(P.to - P.from), 0, 1)*100).toFixed(3), known = P.to < 9e5, marks = whole && known ? S.known.get(end.src)?.parts ?? [] : []; b.classList.toggle('whole', whole);
  b.firstChild.replaceChildren(...marks.map(q => { const s = el('s', lit(q) ? 'struck' : ''); s.style.left = at(q.a) + '%'; s.style.width = at(q.b) - at(q.a) + '%'; return s })); $('#bar u').hidden = whole || loop || l.hit <= P.from; $('#bar u').style.left = at(l.hit) + '%'; $('#bar b').hidden = whole || !had; $('#bar b').style.left = (loop ? 0 : at(l.hit)) + '%'; $('#bar b').style.width = (loop ? 100 : at(l.hit + p.b - p.a) - at(l.hit)) + '%'; K.lit(loop ? 'again' : depth()); lights(); $('main').classList.toggle('loops', loop); K.draw(loop && S.loop ? { ...S.loop, long: lasts(end.src), kept: had, least: end.kind === 'song' ? 4 : 1 } : null); shows(P.t) }
// Where it is, and at which second of the full video. While a hand has the line it says that for a cut as well, and what the chapter is called that it is in.
function shows(t) {
  const b = $('#bar'), known = P.to < 9e5, all = P.list.at(-1).whole && known, s = P.held != null && P.list[Math.max(0, P.list.findLastIndex(s => s.at <= t + .001))], at = clamp((t - P.from)/(P.to - P.from), 0, 1); b.style.setProperty('--at', at.toFixed(5)); L.reach(at); K.at(t);
  [all ? `${Steps.clock(t)} of ${Steps.clock(P.to)}` : s ? Steps.clock(s.a + t - s.at) : '', all && s && S.row?.src === s.src && S.row.kind === 'talk' ? chapter(t)?.title ?? '' : ''].forEach((says, i) => { const e = b.lastChild.children[i]; if (e.textContent !== says) e.textContent = says }) }
// Above stands where you are, and behind that name is everything else there is.
function nav() { Ways.here($('#feels'), { q: S.q, name: E.name, run: E.run, open: where, go: q => into(q).then(start) }) }
const under_ = () => fixed.matches && innerHeight > innerWidth ? $('#picture').getBoundingClientRect().bottom : 0;      // where the picture ends, so that a sheet leaves it in sight
function where() { Ways.sheet({ phone: fixed.matches, below: under_(), q: S.q, go: async q => { const went = await into(q); if (went) start(); return went }, anchor: $('#here'), finger: finger(), plain: !IN, library: IN && (a => { leave(); location.href = '/library' + (a ? '?' + a : '') }) }) }
// Of a collection it is kept, and anywhere else it holds until they leave.
function goOn(on = !S.goes) { S.goes = on; tell('more'); if (E.run) E.run.goes = on; else { S.auto[lined() ? sort() : 'all'] = on; localStorage.auto = JSON.stringify({ all: !!S.auto.all, hit: !!S.auto.hit }) } nav(); L.draw(); hint(on ? 'One goes on to the next by itself.' : 'This one comes round again until you go on.', 2600); if (E.run?.mine && IN) send('/api/collect', { do: 'goes', key: E.run.key, on }).catch(e => hint(e.message, 3000)) }
// The steps of a line, with names and pictures. A collection brings them along, and anything else that has an order is made of what plays in it.
const card = x => x.card ??= { key: x.key, title: titleOf(x), who: whoOf(x), pic: face(x), long: lineOf(x).len, kind: song(x) ? 'song' : 'talk', from: x.v?.from ?? '' }, steps = () => E.run?.steps ?? S.feed.map(card);
function draw() {
  const r = S.row, x = now(), line = lined(), some = line ? S.feed.length > 1 : !!r, l = depth(), y = after(1)[0]; $('#who').title = $('#from').title = l === 'whole' ? 'Back to the hit' : 'The full video, from here'; $('#down').replaceChildren(...(y ? [el('small', '', line ? 'Next collection' : 'Next'), y.title] : ['Next one'])); about(); L.draw(); $('#lane > div').style.visibility = some ? '' : 'hidden'; if (!some) return;
  const alone = !line && r.parts.length < 2 && !r.next; $('#before').style.visibility = $('#after').style.visibility = alone ? 'hidden' : ''; $('#graph').innerHTML = line ? Steps.strip(steps(), x.key, Row.hit(S.hits)) : Row.strip({ ...r, of: x.key }, Row.hit(S.hits)) }
// What comes when this is over: the next videos, or the next collections
function after(most) { if (lined()) return G.after(most); const out = [], had = new Set([srcOf(now())]); for (let i = near(S.i, 1), k = 0; k < most && S.feed[i] && !had.has(srcOf(S.feed[i])); k++) { had.add(srcOf(S.feed[i])); const x = S.feed[i]; out.push({ ...card(x), title: x.v?.from || titleOf(x), from: '', i }); i = near(i, 1) } return out }
// The title of the one that plays stands over the strip, or of the one you point at. Whoever presses it sees everything in here.
function about(p) { const x = now(), b = $('#about'); b.firstChild.textContent = p?.title ?? titleOf(x); b.classList.toggle('other', !!p && p.key !== x.key); for (const r of document.querySelectorAll('#graph [data-key]')) r.classList.toggle('over', r.dataset.key === p?.key) }
const under = e => { const b = $('#graph').getBoundingClientRect(), t = clamp((e.clientX - b.x)/b.width, 0, 1), r = S.row; return lined() ? Steps.under(steps(), t) : r.parts.reduce((m, p) => Math.abs(p.a - t*r.dur) < Math.abs(m.a - t*r.dur) ? p : m) };
const jump = key => { const all = lined() ? steps() : S.row?.parts ?? [], i = k => all.findIndex(p => p.key === k); if (key === now().key) play(undefined, true), draw(); else sideways(i(key) < i(now().key) ? -1 : 1, key); start() };      // the one that plays begins once more

// ---------- everything in here ----------
// Behind its edge: the list, auto play, and where it begins and ends. It stands in the room that is free: under the picture on a phone, and in a wide window beside it, where the picture gives
// way. A press on the title opens it too. It begins shut each time.
function makeRoom(on) { const f = $('#frame'), a = f.getBoundingClientRect(); $('main').classList.toggle('listing', on); const b = f.getBoundingClientRect(); if (calm || Math.abs(a.width - b.width) < 2) return; f.animate([{ transform: `${moved(a.x + a.width/2 - b.x - b.width/2, a.y + a.height/2 - b.y - b.height/2)} scale(${a.width/b.width})` }, { transform: 'none' }], { duration: 300, easing: SOFT }) }
const L = Steps.list($('#steps'), { phone: () => fixed.matches, rows, turned: makeRoom, go: jump, pick, goes: on => goOn(on), on: i => { const y = after(6)[i]; if (!y) return; y.q ? into(y.q).then(start) : (show(y.i, 1), start()) }, what: () => {
  const x = now(), line = lined(), lit = Row.hit(S.hits), r = S.row, n = S.feed.length, one = line && new Set(S.feed.map(srcOf)).size === 1; return { key: x.key, run: !!E.run, many: !!E.more, need: x.v?.need, goes: S.goes, struck: key => lit({ key }), after: after(6), ...(line ? { name: E.run?.title ?? (S.q.hit ? 'What hit you' : E.name), note: E.run ? one ? `${n} chapters of one video` : `Collection of ${n}` : `${E.more ? 'Many' : n} ${n === 1 ? 'hit' : 'hits'}`, steps: steps() } : { name: r?.title ?? x.v?.from ?? titleOf(x), note: r ? Steps.chapters(r) : '', row: r }) } } });
// Another one plays in this step from now on. When it is the step that plays, it plays at once, and only then its video is asked for.
function pick(of, to) {
  const all = E.run.steps, n = all.findIndex(s => s.key === of), a = all[n]?.all?.find(a => a.key === to), i = S.feed.findIndex(x => x.key === of), x = S.items.get(to); if (!a || !x || i < 0) return; const on = now().key === of; S.items.set(of, S.feed[i]); all[n] = { ...a, all: all[n].all }; S.feed[i] = x;
  if (on) { leave(); S.level = null; S.cur = x; glide(1, 0, () => arrive(x)); start() } else draw(); Keep.collect({ do: 'pick', key: E.run.key, of, to }).then(r => { G.clear(); if (r.key !== E.run?.key) renew({ run: r.key }) }, e => { hint(e.message, 4000); renew() }) }

// ---------- the rows of a phone ----------
// Below the picture, each of them to go through sideways: what is in here, what comes next, and their collections. Below them stands what can be done with this one. Every
// one of them says by its picture what it is, and a tap plays it.
let far = 24;
function rows() {
  const x = now(), line = lined(), r = S.row, lit = Row.hit(S.hits), all = line ? steps() : r?.parts ?? [], n = all.length, sung = !line && r?.kind === 'song', best = sung ? Steps.most(r) : null, more = () => { far += 24; const more_ = E.more && grow(); more_ ? more_.then(L.draw) : L.draw() }, own = G.cards().filter(c => c.key !== at());
  const [name, note] = Steps.inside({ steps: line ? all : null, row: r, key: x.key, run: E.run, many: E.more }) ?? ['', ''];
  return [{ id: 'in', name, note, key: x.key, go: p => jump(p.key), all: () => L.all(), list: n < 2 ? [] : all.map(p => line ? { key: p.key, pic: p.pic, title: p.title, says: p.who, struck: lit(p) } : { key: p.key, pic: sung ? p.key + '-only' : 'v-' + p.key, title: sung ? `${Steps.clock(p.a)} to ${Steps.clock(p.b)}` : p.title, says: !sung ? Steps.clock(p.from ?? p.a) : p === best ? 'Replayed most' : '', struck: lit(p) }) },
    { id: 'next', name: 'Next videos', go: y => { show(y.i, 1); start() }, more, list: line ? [] : after(far).map(y => ({ ...y, says: y.who, struck: struck(S.feed[y.i]) })) },
    { id: 'own', name: line ? 'Other collections' : 'Your collections', go: c => into(c.q).then(start), list: own.map(c => ({ ...c, says: c.who, struck: c.q.hit })) },
    { id: 'does', does: [...H.can(x.key, { x: innerWidth/2, y: innerHeight, below: under_() }), ...(IN ? [] : [{ text: 'About Recomposer', does: () => location.href = '/' }])] }] }

// ---------- what can be done with one ----------
const it = key => found(key) ?? now(), H = Steps.hands({ run: () => IN && E.run, name: key => titleOf(it(key)), goes: () => S.goes, goOn: on => goOn(on), into: q => into(q), renew: q => renew(q), lines, hint: (...x) => hint(...x),
  more: (of, spot) => [...(IN ? [{ text: E.run ? 'Put it in another collection' : 'Put it in a collection', does: () => putIn(of, spot) }] : []), { text: 'More like this', does: () => into({ like: of }) }, ...(IN ? [{ text: 'Open in the library', does: () => { const x = it(of); leave(); location.href = `/video/${srcOf(x)}?t=${Math.floor(cutOf(x).a)}` } }, { text: 'Ask Claude to change it', does: () => wish(of) }, { text: 'Share', does: () => share(it(of)) }] : [{ text: 'Sign in to keep it', does: enter }])] });
const pop = (x, y, key = now().key) => { tell('more'); return H.pop(it(key).key, { x, y, below: under_() }) };
// Into a collection: a sheet with all of theirs, at the heart or where it was asked for
function putIn(of, spot) { if (!IN) return void hint('It goes into a collection once you are signed in.', 9000, 'Sign in', enter); const [x, y] = spot ? [spot.x, spot.y] : Press.middle($('#hit')); Keep.sheet({ of, below: under_(), anchor: Press.spot(x, y), finger: finger(), say: t => hint(t, 4000), done: kept }) }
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
  const x = now(); if (!IN || !x || Trim.isOpen() || over()) return; if (S.loop) letGo(); const src = srcOf(x), level = S.level, look = on => { $('main').classList.toggle('trims', on); $('#edit').setAttribute('aria-pressed', on) }, again = () => { credit(); play(undefined, true); draw() }; look(true); hint('');
  Trim.cut($('#trim'), { x, key: x.key, src, sung: song(x), dur: S.known.get(src)?.dur || P.deck.long(), struck: struck(x), now: () => P.deck.time(), say: hint, undone: () => { G.clear(); again(); renew() },
    more: () => { leave(); location.href = `/video/${src}?t=${Math.floor(cutOf(x).a)}&edit=${encodeURIComponent(x.key)}` },
    // free: a second that may lie outside of it, to hear what is said there
    play(y, t, free) { S.cur = y; S.wide = false; S.level = song(y) ? 'hit' : 'lead'; let list = parts(y, S.level), i = list.findIndex(s => t > s.a - .06 && t < s.b - .1); if (i < 0) { if (free) list = [{ kind: list[0].kind, src, a: t, b: Math.min(t + 12, P.deck.long() - .5), at: 0 }]; i = 0 } Object.assign(P, { list, i, t: list[i].at + t - list[i].a }); list[i].to = Math.max(t, list[i].a); start(); cue(i, 1); delete list[i].to; part(); bar(); draw() },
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
const over = () => sheet.open || Ways.isOpen() || Keep.isOpen() || Steps.isOpen() || Trim.isOpen();
// The heart: one press says that it hits, and the next one takes that back. A second one right after it is the same press. A long one brings up their collections.
{ const held = async () => { if (S.loop && !loved()) { await keepPart(); $('#hint').classList.remove('on') } if (!S.loop) return putIn(now().key); const { key } = same() ?? S.loop; if (key && key !== 'soon') putIn(key) }; Press.on($('#hit'), { at: () => Press.middle($('#hit')), hold: held, menu: held, tap: (x, y, two) => { if (!two) hit() } }) }
// The screen, which is the picture of its owner and on a phone the free space below it as well: one press stops it and goes on, two in the middle say that it hits, and two at the left or right side go five
// seconds back or on. A long one brings up what can be done with it. Where the picture is YouTube's, nothing is shown over it: the line below it says how far it went.
let slid = 0; const room = t => { const p = $('#picture').getBoundingClientRect(); return t === glass ? p : !fixed.matches ? $('main').getBoundingClientRect() : innerHeight > innerWidth ? new DOMRect(0, p.bottom, innerWidth, innerHeight - p.bottom) : new DOMRect(p.right, p.top, innerWidth - p.right, innerHeight - p.top) };
const tap = Loop.taps({ box: room, seek, twice: likes, once: t => (t === glass || fixed.matches) && pause(), say: t => t !== glass && !fixed.matches && (says => hint(says, 900)) }), tapped = (x, y, two, t) => t.closest('button, a') ? false : performance.now() - slid < 350 ? tap.drop() : tap(x, y, two, t);
Press.on($('main'), { ok: t => !t.closest('#hit, #steps, #trim, #bar, #again, #hint :is(a, button)') && !Trim.isOpen(), hold: pop, menu: pop, tap: tapped });
Press.on($('#steps'), { bare: true, ok: t => t.closest('[data-or], [data-key]'), tap: () => false, hold: (x, y, t) => pop(x, y, heldIn(t)), menu: (x, y, t) => pop(x, y, heldIn(t)) }); const heldIn = t => { const e = t.closest('[data-or], [data-key]'); return e.dataset.or ?? e.dataset.key };
// A swipe may begin on one of the words, and then it is no press on it.
$('main').addEventListener('click', e => { if (performance.now() - slid < 350 && e.target.closest('#lane, #edge, #name')) { e.stopPropagation(); e.preventDefault() } }, true);
const quiet = f => e => { e.currentTarget.blur(); f(e) }; $('#down').onclick = quiet(() => step(1)); $('#before').onclick = quiet(() => side(-1)); $('#after').onclick = quiet(() => side(1)); $('#who').onclick = $('#from').onclick = quiet(() => fixed.matches ? L.turn() : zoom(depth() === 'whole' ? depth(now(), null) : 'whole')); $('#edit').hidden = !IN; $('#edit').onclick = quiet(() => Trim.isOpen() ? Trim.shut() : trim()); $('#about').onclick = quiet(() => L.turn()); $('#edge').append(L.button);
// A press on the graph goes to the hit that is nearest, and in the full video to that very second.
const along_ = e => { const b = e.currentTarget.getBoundingClientRect(); return clamp((e.clientX - b.x)/b.width, 0, 1) }; $('#graph').onclick = quiet(e => P.list.at(-1)?.whole && !lined() ? (goTo(along_(e)*P.to), start()) : jump(under(e).key));
// The line under the picture goes along with the hand, and the video with it. In the full video it ticks where another chapter begins, and comes to rest there when the hand is close.
{ const b = $('#bar'), at = e => { const t = P.from + along_(e)*(P.to - P.from), s = P.list.at(-1); return s.whole && S.row?.src === s.src ? Loop.stops(t, S.row.parts.map(p => p.from ?? p.a), 8*(P.to - P.from)/b.clientWidth) : t }, in_ = t => S.row?.src === P.list.at(-1).src ? S.row.parts.findLastIndex(p => (p.from ?? p.a) <= t) : 0; let last = 0, was = 0; b.onpointerdown = e => { if (e.button || !P.begun || !P.on || P.to > 9e5) return; b.setPointerCapture(e.pointerId); $('main').classList.add('pulls'); b.classList.add('held'); P.held = at(e); b.classList.toggle('far', along_(e) > .5); shows(P.held); was = in_(P.held) };
  b.onpointermove = e => { if (P.held == null) return; P.held = at(e); b.classList.toggle('far', along_(e) > .5); shows(P.held); const ms = performance.now(), s = P.list.at(-1), n = in_(P.held); if (s.whole && n !== was) { was = n; window.Feel?.tick() } if (s.whole && ms - last > 300) { last = ms; P.deck.yt.seekTo(P.held, false) } };
  const let_ = went => () => { const t = P.held, from = second(); if (t == null) return; P.held = null; b.classList.remove('held'); $('main').classList.remove('pulls'); shows(P.t); if (!went) return; goTo(t); S.past = null; if (S.loop) return; S.mark = Loop.mark(null, P.list[P.i].src, from, second(), performance.now()); if (P.list.at(-1).whole) along(t), lights() }; b.onpointerup = let_(true); b.onpointercancel = let_(false) }
$('#graph').onpointermove = e => e.pointerType === 'mouse' && about(under(e)); $('#graph').onpointerleave = () => about(); for (const [b, d] of [['#before', -1], ['#after', 1]]) { $(b).onpointerenter = e => { const y = e.pointerType === 'mouse' && beside(d); if (y) about({ key: y.key, title: titleOf(y) }) }; $(b).onpointerleave = () => about() }
// Up and down, and to the side. One move at a time.
let busy = 0; const free = () => performance.now() - busy > 420 && (busy = performance.now(), true);
function step(d, sure) { if (!sure && !free()) return back(); if (lined() || (d < 0 && above())) { if (!lined()) tell('above'); return cross(d).then(start) } tell('next'); show(near(S.i, d), d); start() } function side(d, sure) { if (!sure && !free()) return back(); tell('side'); if (!sideways(d)) back(); start() }
let sum = 0, rest; addEventListener('wheel', e => { if (over()) return; const across = Math.abs(e.deltaX) > Math.abs(e.deltaY) || e.shiftKey, by = across ? e.deltaX || e.deltaY : e.deltaY; if (!across && e.target.closest?.('#steps')) return; clearTimeout(rest); rest = setTimeout(() => sum = 0, 160); sum += by; if (Math.abs(sum) > 50 && Math.abs(sum) < 1e5) { across ? side(Math.sign(sum)) : step(Math.sign(sum)); sum = 1e6*Math.sign(sum) } }, { passive: true });
// ---------- a finger ----------
// The page goes along with it, and the next one comes in behind. Whoever is a fifth of the way there when they let go, or lets go on the move, is there, and otherwise it
// springs back. Where there is nothing it hardly gives way. The rows below the picture are for the finger alone.
const beyond = (way, d) => { if (way === 'x') return beside(d); if (!lined() && !(d < 0 && above())) { const j = near(S.i, d); return S.feed[j] === now() ? null : enters(j) } const x = G.coming(d), key = G.entry(x); return key ? made(key, x.d) : null };
let F = null; addEventListener('touchstart', e => { if (F?.way) back(); const { clientX: x, clientY: y } = e.touches[0]; F = e.touches.length > 1 || over() || e.target.closest('header, dialog, #steps, #trim, #bar, .tape, #hint :is(a, button)') ? null : { x, y, way: '', pace: Press.pace() } }, { passive: true });
addEventListener('touchmove', e => {
  if (!F || over()) return; const { clientX: x, clientY: y } = e.touches[0]; if (performance.now() < landed) return void Object.assign(F, { x, y }); const dx = x - F.x, dy = y - F.y; if (!F.way) { if (Math.hypot(dx, dy) < 9) return; Object.assign(F, { x, y, way: Math.abs(dx) > Math.abs(dy) ? 'x' : 'y' }); tap.drop(); F.first = F.way === 'x' ? dx : dy }
  const by = F.way === 'x' ? x - F.x : y - F.y, d = (by || F.first) < 0 ? 1 : -1, to = d === F.d && F.to || beyond(F.way, d); if (d !== F.d || to !== F.to) { Object.assign(F, { d, to }); takes(to, F.way === 'x' ? d : 0, F.way === 'y' ? d : 0) } F.pace.at(by); const go = to ? by : by*.2; F.way === 'x' ? put(go, 0) : put(0, go) }, { passive: true });
addEventListener('touchend', () => { const f = F; F = null; if (!f?.way) return; slid = performance.now(); const speed = f.pace.speed(), by = f.way === 'x' ? off[0] : off[1], lines_ = f.way === 'y' && (lined() || above()); if (over() || !(f.to || lines_) || !Press.goes(f.to ? by : by*5, speed, f.way === 'x' ? innerWidth : Math.min(560, innerHeight))) return back(); window.Feel?.tick(); flick = Math.abs(speed); f.way === 'x' ? side(f.d, true) : step(f.d, true) }, { passive: true }); addEventListener('touchcancel', () => { if (F?.way) back(); F = null });
const KEYS = [['Next chapter, or next step', '→ ←'], ['Next video, or next collection', '↓ ↑'], ['Everything in here, auto play', 'G'], ['Hit, build-up, full video', '1 2 3'], ['This hits', 'The heart, Enter'], ...(IN ? [['Into a collection', 'Hold the heart, Shift P']] : []), ['What can be done with it', 'Hold the screen, P'], ['Back or on 5 seconds, with Shift 30', `${glass ? 'Click twice at the side, ' : ''}J L`], ['Again what I just heard, and let go', 'R'], ['It begins here, it ends here', '[ ]'], ['Auto play', 'A'], ['Pause', 'Space'], ...(IN ? [['Edit where it begins and ends', 'E']] : []), ['Where to', 'T'], ['More like this', 'M'], ...(IN ? [['Ask Claude to change it', 'C'], ['Share this one', 'S'], ['Library, search', '/']] : [])]; $('#help').append(...KEYS.map(([what, key]) => { const p = el('p', '', what); p.append(el('kbd', '', key)); return p })); $('#help').onclick = () => $('#help').hidden = true;
const goes_ = by => { if (P.begun && P.on) Loop.went(by, glass ? { box: room(glass) } : { say: says => hint(says, 900) }); seek(by) };
addEventListener('keydown', e => {
  if (Trim.isOpen() && !e.ctrlKey && !e.metaKey) { const does = { Escape: Trim.shut, e: Trim.shut, E: Trim.shut, ' ': pause }[e.key]; if (does) { e.preventDefault(); does() } return }
  if (over() || e.ctrlKey || e.metaKey || e.altKey) return; const k = e.key.length > 1 ? e.key : e.key.toLowerCase(), does = f => { e.preventDefault(); f() }, r = $('#lane').getBoundingClientRect(); if (!$('#help').hidden) return does(() => $('#help').hidden = true); if ((k === ' ' || k === 'Enter') && e.target.closest?.('button, a')) return; if (k === 'Escape' && L.isOpen()) return does(L.close);
  const act = ({ ArrowDown: () => step(1), PageDown: () => step(1), ArrowUp: () => step(-1), PageUp: () => step(-1), ArrowRight: () => side(1), ArrowLeft: () => side(-1), ' ': pause, k: pause, Enter: hit, h: hit, 1: () => zoom('hit'), 2: () => zoom('lead'), 3: () => zoom('whole'), j: () => goes_(e.shiftKey ? -30 : -5), l: () => goes_(e.shiftKey ? 30 : 5), r: again, '[': () => edge('a'), ']': () => edge('b'), t: () => where(), '#': () => where(), e: trim, g: L.turn, m: () => into({ like: now().key }), a: () => goOn(), p: () => e.shiftKey ? putIn(now().key) : pop(r.x + r.width/2, r.y), c: () => IN && wish(), s: () => IN && share(), '/': () => IN && (leave(), location.href = '/library' + (at() ? '?' + at() : '')), '?': () => $('#help').hidden = false })[k]; if (act) does(act) });
// After a click into YouTube's player the keys belong to it. They come back here, unless somebody went in there with the Tab key.
let tabbed = false; addEventListener('keydown', e => tabbed = e.key === 'Tab', true); addEventListener('blur', () => setTimeout(() => { if (document.activeElement?.tagName === 'IFRAME' && !tabbed) window.focus() }, 250));

// ---------- start ----------
fixed.addEventListener('change', () => { L.all(false); L.draw() });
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
