/* Flow's player with another head. In Flow a voice leads and the music waits for it. In an edit the song leads, and every picture has to be there on its frame.
   The players, the line they wait in and the rounds are those of player/mixer.js, which stays as it is. */
// A picture has the size it keeps from the start: a player that changes in the middle of a shot of two seconds is seen doing it. Songs are only heard here.
SIZE.see = [640, 854, 1280]; SIZE.song = SIZE.bed = [426, 426, 426];
const SPEEDS = [.25, .5, .75, 1, 1.25, 1.5, 2];
// A player that is through with its picture is at another place of the same video in a moment. Opening one more takes far longer, and it loads what nobody
// sees. So a picture gets a player that is free in time for it, best of all the one that stood there before, else the one that is free the longest, and one
// of its own only when there is none. How long a jump takes is measured all the time, like the opening. Now and then one takes ten times as long as the
// others, so there is some room for it.
const leap = () => AnyDeck.leap*2 + 1, jump = () => clamp(leap(), 6, 12);
const hand = (hands, s, at, by) => { const ok = hands.filter(h => h.src === s.src && h.end + jump() <= by); return ok.find(h => h.d?.holds(s.src, at)) ?? ok.find(h => h.s === s) ?? ok.sort((a, b) => a.end - b.end)[0] };

// Setting up one of YouTube's players keeps the browser busy for about a second, and twelve at once keep the first clip waiting for ten. So a player is
// only set up when its first clip is opened. Until then this stands in its place.
YT_READY.then(() => { const Real = YT.Player, before = { getCurrentTime: 0, getPlayerState: -1, getVideoLoadedFraction: 0, getDuration: 0 };
  YT.Player = class {
    constructor(el, how) { Object.assign(this, { el, how, first: null, is: null }); how.events.onReady() }
    loadVideoById(what) { if (this.is) return this.is.loadVideoById(what); const made = this.first; this.first = what; if (made) return; const p = new Real(this.el, { ...this.how, events: { ...this.how.events, onReady: () => { this.is = p; p.mute(); p.setVolume(0); if (this.first.videoId) p.loadVideoById(this.first) } } }) }
    stopVideo() { if (this.is) this.is.stopVideo(); else if (this.first) this.first = {} } };      // nobody wants it any more, and it is still being set up
  for (const k of ['playVideo', 'pauseVideo', 'seekTo', 'mute', 'unMute', 'setVolume', 'setPlaybackRate', 'setOption', 'getCurrentTime', 'getPlayerState', 'getVideoLoadedFraction', 'getDuration']) YT.Player.prototype[k] = function (...a) { return this.is ? this.is[k](...a) : before[k] } });

// A film on this computer, made to look like YouTube's player, so that nothing else has to know the difference.
class Film {
  constructor(deck) { const v = this.v = document.createElement('video'); v.playsInline = v.muted = true; v.preload = 'auto'; deck.box.append(v); v.onplaying = () => deck.own && deck.changed(1); v.onwaiting = () => deck.own && deck.changed(3); v.onerror = () => { if (v.getAttribute('src')) { deck.mode = 'failed'; deck.onfail(deck.src, 'file') } } }
  loadVideoById({ videoId, startSeconds }) { this.v.src = '/media/' + encodeURIComponent(videoId); this.v.currentTime = startSeconds; this.playVideo() }
  playVideo() { this.v.play().catch(() => {}) } pauseVideo() { this.v.pause() } stopVideo() { this.v.pause(); this.v.removeAttribute('src'); this.v.load() } seekTo(t) { this.v.currentTime = t }
  mute() { this.v.muted = true } unMute() { this.v.muted = false } setVolume(n) { this.v.volume = n/100 } setPlaybackRate(r) { this.v.playbackRate = r } setOption() {}
  getCurrentTime() { return this.v.currentTime } getPlayerState() { const v = this.v; return v.seeking || v.readyState < 3 ? 3 : v.paused ? 2 : 1 }
}
class AnyDeck extends Deck {
  constructor(host, onfail) { super(host, onfail); this.onfail = onfail }
  get own() { return this.src?.[0] === '@' } get yt() { return this.own ? this.film ??= new Film(this) : this.tube } set yt(p) { this.tube = p }
  get ready() { return this.own ? null : this.open_ } set ready(p) { this.open_ = p }       // a file does not have to wait for YouTube
  park(src, at, kind) { if (this.src && this.src !== src && (this.src[0] === '@' || src[0] === '@')) this.forget(); this.box.classList.toggle('film', src[0] === '@'); if (!this.holds(src, at)) { this.moved = performance.now(); this.hop = this.src === src && this.mode === 'parked' && !this.own } super.park(src, at, kind) }
  // How long the jump took that is just over.
  landed(now) { if (!this.hop || !(this.mode === 'parked' && this.set() || this.mode === 'running' && this.state() === 1)) return; this.hop = false; AnyDeck.leap += .3*((now - this.moved)/1000 - AnyDeck.leap) }
  open() { this.since = performance.now(); return super.open() }
  changed(s) { const was = this.mode; super.changed(s); if (was === 'parking' && this.mode === 'parked') this.moved = performance.now() }
  // A player that was moved while it stands still often says for many seconds that it is loading, though everything is there, or that it is ready when
  // nothing is. What it says about how far it has loaded is true.
  set() {
    if (this.mode !== 'parked' || this.own) return super.set(); const p = this.yt, to = (p?.getVideoLoadedFraction?.() || 0)*(p?.getDuration?.() || 0), age = performance.now() - (this.moved ?? 0);
    return Math.abs(this.time() - this.at) < .6 && to > this.at + .3 && age > 250 || age > (to ? 12000 : 2500) }
  clean(now) { return this.own || AnyDeck.rough > now ? this.state() !== 3 : super.clean(now) }
  // To be at a second in so much time from now, at the speed that brings it there. Heard by nobody.
  aim(to, left) { const off = to - this.time(); if ((off < -.3 || off > left*2 + .5) && this.seek(Math.max(0, to - left))) return; const want = off/Math.max(left, .05); this.speed(left < .1 ? 1 : SPEEDS.reduce((m, r) => Math.abs(r - want) < Math.abs(m - want) ? r : m)) }
}
AnyDeck.rough = 0;       // until then YouTube's title may lie over the picture: somebody is looking for a frame, and wants to see it at once
AnyDeck.leap = 1.2;      // seconds a jump inside an open video takes, lately
AnyDeck.most = 4;        // so many clips are opened side by side

class Reel extends Mixer {
  grow(n) { while (this.decks.length < n) this.decks.push(new AnyDeck(this.host, (src, code) => this.on.fail(src, code))) }
  // Now and then YouTube's player hangs while it opens a video. A clip opens in about two seconds. One that takes far longer than the others lately is
  // given up, and a new player takes its place, long before its picture is due.
  serve() {
    const now = performance.now(), long = Math.max(9, Deck.wait*3)*1000; this.fresh ??= 0;
    this.decks.forEach((d, n) => { if (d.mode !== 'parking' || d.own || now - d.since < long || this.fresh > 9) return; this.fresh++; const x = this.decks[n] = new AnyDeck(this.host, (src, code) => this.on.fail(src, code)); x.for = d.for; x.primed = d.primed; x.order = d.order; if (d.for) d.for.deck = x; x.park(d.src, d.at, d.kind); d.mode = 'empty'; d.src = null; d.box.remove() });
    // YouTube takes long over every clip, and hardly longer over several at once. So they are opened side by side, but not all of them: setting up
    // a player keeps the browser busy.
    for (const d of this.decks) if (d.mode === 'parking' && !d.for && !d.primed) d.forget(); const at = this.decks.filter(d => d.mode === 'parking' && !d.own), turn = d => d.for ? this.due(d.for) : 100 + (d.primed === 'kept' ? d.order : d.primed); let busy = at.length, ahead = at.filter(d => !d.for).length;
    for (const d of this.decks.filter(d => d.mode === 'waiting' && (d.for || d.primed)).sort((x, y) => turn(x) - turn(y))) { if (d.own) { d.open(); continue } if (busy >= AnyDeck.most || !d.for && ahead >= AnyDeck.most - 1 - this.spare) continue; busy++; if (!d.for) ahead++; d.open() } }
  // In how many seconds a player has to be on its way. The picture the song opens up on is fetched right after the first one, so that it is there for certain.
  due(i) { const left = i.start - this.lead(i) - this.t; return i.s.turn && !this.started ? Math.min(left, .5) : left }
  look(r, place, now) { super.look(r, place, now); clearTimeout(this.sharper) }
  // What is open already only has to move, and that takes a second. A song that is only heard further on is not opened a second time.
  play(line, from, to, cover = 0) { this.hurry = AnyDeck.rough > performance.now(); const wanted = new Set(line.spans.map(s => s.src)); for (const i of this.live) if (i.state === 'on' && wanted.has(i.s.src) && !(cover && i.deck === this.top)) i.state = 'run'; super.play(line, from, to, cover) }
  // Pictures of half a second count here too.
  push(base, line, from, to) { const r = { base, line, from, to, n: this.count++ }; this.rounds.push(r); for (const s of line.spans) if (Math.min(s.to, to) - Math.max(s.at, from) > .05) this.add(s, r) }
  // How a player gets to its place: how many seconds ahead it starts, unseen and silent, and at which speed. A picture from YouTube needs the time until
  // the title is gone, and a little for loading. When there is less of the video than that in front of it, it goes there slowly.
  way(s, a, start) { const need = s.src[0] === '@' ? .6 : s.kind === 'see' ? RUN + 1.4 : 1.5, time = Math.max(0, Math.min(need, start)), rate = s.kind !== 'see' ? 1 : [1, .75, .5, .25].find(r => time*r <= a) ?? .25; return { time: Math.min(time, a/rate), rate } }
  lead(i) { return this.way(i.s, i.a, i.start).time }
  // What has to be opened for a line, without what is only a jump.
  cues(line, from) {
    const hands = []; return line.spans.filter(s => s.to > from + .05 && s.at < from + 40).sort((x, y) => x.at - y.at).flatMap(s => {
      const start = Math.max(0, s.at - from), a = s.a + Math.max(0, from - s.at), w = this.way(s, a, start), at = a - w.time*w.rate, end = s.to - from, h = hand(hands, s, at, start - w.time); if (h) { h.end = end; return [] }
      hands.push({ src: s.src, end }); return [{ src: s.src, kind: s.kind, at, t: s.at }] }) }
  // In this round everything that has to be opened is opened at once, nearest first. The next round follows when its time comes.
  staff() {
    const r = this.now(), hands = [...this.free().filter(d => d.mode === 'parked').map(d => ({ d, src: d.src, s: d.last, end: this.t - jump(), here: true })), ...this.live.filter(x => x.deck).map(x => ({ src: x.s.src, s: x.s, end: Math.max(x.end + x.tail, this.t) }))];
    for (const i of this.live) if (i.state === 'new') {
      const w = this.way(i.s, i.a, i.start), at = i.a - w.time*w.rate, then = { src: i.s.src, s: i.s, end: i.end + i.tail, here: false }; let h = hand(hands, i.s, at, i.start - w.time);
      // None is free quite in time. Once it plays, the one that is free next is still there sooner than one that has to be opened.
      if (!h && this.started) { const soon = hands.filter(h => h.src === i.s.src).sort((x, y) => x.end - y.end)[0]; if (soon && soon.end + leap() < this.t + Deck.wait*1.2) h = soon }
      if (h && !h.here) { Object.assign(h, then); continue } if (!h && i.r !== r && i.start > this.t + RUN + this.early()) continue;
      const d = h?.d ?? this.pick(i.s.src, at); if (!d) return; const x = h ?? hands.find(x => x.d === d); if (x) Object.assign(x, then); else hands.push(then); d.for = i; d.last = i.s; if (d.primed !== 'kept') d.primed = 0; i.deck = d; i.state = 'park'; d.park(i.s.src, at, i.s.kind) } }
  // What has to be there before anything begins: what comes first, the picture the song opens up on, and everything that would come late if it takes as long
  // to open as the others lately. Somebody who looks for a frame waits for less.
  lacks() {
    const now = performance.now(), slow = Deck.wait*2, open = this.live.filter(i => !i.r.n && i.deck?.mode !== 'failed' && !i.deck?.set()); if (this.hurry) return open.filter(i => i.start < 3 || i.s.turn).length;
    // When a place is free for the next one, and when that one will be there. One that takes longer than it should may well take a good deal longer.
    const rest = d => { const age = (now - d.since)/1000; return Math.max(slow - age, age*.4) }, free = open.filter(i => i.deck?.mode === 'parking').map(i => rest(i.deck)); while (free.length < AnyDeck.most) free.push(0);
    const there = i => { if (i.deck.mode === 'parked') return leap(); if (i.deck.mode !== 'waiting') return rest(i.deck); const k = free.indexOf(Math.min(...free)); return free[k] += slow };
    return open.sort((x, y) => this.due(x) - this.due(y)).filter(i => { const left = i.start - this.lead(i) - this.t; return i.deck ? there(i) > left || i.s.turn : left < 1 }).length }
  // Something of this round is still being opened or moved.
  get busy() { const r = this.now(); return this.live.some(i => i.r === r && !['run', 'on'].includes(i.state) && !i.deck?.set()) }

  tick() {
    const now = performance.now(), dt = Math.min(1.5, (now - this.last)/1000), heard = i => i.s.kind !== 'see'; this.last = now;
    // what is on its way out sinks, and holds until the next one has begun
    for (const x of this.dying) { const age = (now - x.t0)/1000; if (x.music && !this.started && age < 25) { x.low = 1 - .6*clamp(age/.6, 0, 1); x.t1 = now; x.deck.gain(x.vol/100*x.low); continue } const k = 1 - (now - (x.t1 ?? x.t0))/(x.music || x.t1 ? 900 : 250); if (k > 0) x.deck.gain(x.vol/100*x.low*k); else if (now > this.cover) { x.gone = true; x.deck.rest() } else x.deck.quiet() } if (this.dying.some(x => x.gone)) this.dying = this.dying.filter(x => !x.gone);
    for (const d of this.decks) d.landed(now); this.serve(); if (!this.line) return; this.staff(); if (!this.playing) return;
    if (!this.started) { if (this.lacks() && now - this.asked < 45000) { const all = this.live.filter(i => !i.r.n && i.deck); return this.on.waits?.(all.filter(i => i.deck.set()).length, all.length, now - this.asked) } this.started = true; if (this.hurry) AnyDeck.rough = now + 7000; this.on.begin?.(this.line) }
    this.stretch(dt);
    // The clock follows what matters most: words that lead up to the song, then the song, then the picture. While that one is loading, time stands still.
    const on = this.live.filter(i => i.state === 'on' && i.end > this.t), rank = i => heard(i) ? 1 : i.r.line.leads?.(i, i.r.from + this.t - i.r.base) ? 0 : 2, head = on.sort((a, b) => rank(a) - rank(b) || b.start - a.start)[0]; let t = this.t + dt;
    if (head) { const d = head.deck, real = head.start + d.time() - head.a, err = real - t; if (d.state() === 2 && now - d.ran > 700) return this.on.stopped?.();
      if (d.state() !== 1) { if ((this.stuck += dt) < 10) t = this.t } else { this.stuck = 0; if (Math.abs(err) > 3) d.seek(head.a + t - head.start); else t = Math.abs(err) < .4 ? t + err*.2 : Math.max(this.t - .5, real) } }
    // Nothing goes on until the music that has to come in now is really playing.
    const next = this.live.find(i => i.state !== 'on' && heard(i) && i.start <= t && i.deck?.mode !== 'failed'); let wait = null; if (next) { const at = Math.min(t, Math.max(this.t, next.start)), d = next.deck; if (!(d?.state() === 1 && Math.abs(next.a + at - next.start - d.time()) < .5)) { wait = next; this.held += dt } if (this.held <= 12) t = at }
    const late = wait && this.held > 12; this.t = t;
    for (const i of this.live) { const d = i.deck; if (!d || d.mode === 'failed') continue; const want = i.a + t - i.start;
      if (i.state === 'park' && d.mode === 'parked' && t >= i.start - this.lead(i) - .12) { d.run(); i.state = 'run' }
      if (i.state === 'run') { if (t < i.start) { if (d.state() === 1) d.aim(i.a, i.start - t) } else if (i === wait && !late) { if (d.state() === 1) d.pace(want, 0) } else if (d.state() === 1) { d.speed(1); d.mode = 'live'; i.state = 'on'; if (heard(i)) this.held = 0 } }
      // What only lies under the words may be anywhere. Everything else that got ahead or fell behind is brought back unnoticed, by running a little slower or quicker.
      else if (i.state === 'on' && i !== head && t < i.end) { const off = want - d.time(); if (i.s.kind === 'bed') { if (Math.abs(off) > .15) i.a -= off } else if (d.state() === 1 && (Math.abs(off) > .1 || i.off)) { i.off = Math.abs(off) > .04; if (i.off) d.pace(want, 9); else d.speed(1) } } else if (i === head && i.off) { i.off = false; d.speed(1) } }
    const r = this.now(), place = this.place(); for (const i of this.live) if (i.state === 'on') i.deck.gain(t >= i.end ? 0 : i.r.line.gain(i, i.r.from + t - i.r.base));
    // A picture that comes late leaves no hole: the one before it runs on until it is there.
    const shot = r.line.shot(place), there = this.live.find(i => i.s === shot && i.r === r), late1 = there && !(there.state === 'on' && there.deck.clean(now)), holds = i => late1 && i !== there && i.state === 'on' && i.deck === this.top && t < i.end + 6;
    const gone = this.live.filter(i => t >= i.end + i.tail + .05 && !holds(i)); if (gone.length) this.drop(gone); if (r.n !== this.seen) { this.seen = r.n; this.on.round(r) }
    const last = this.rounds.at(-1); if (t > last.base + last.to - last.from - RUN - this.early()) this.push(last.base + last.to - last.from, ...this.on.next(last)); if (this.rounds.length > 4) this.rounds.shift();
    this.look(r, place, now); this.on.tick(place, r.line, r) }
}
