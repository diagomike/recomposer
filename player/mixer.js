/* One clock, several YouTube players.
   A "line" is a list of spans: this piece of that video, at this second. A round is one pass over a line, and rounds follow each other without
   a gap. A span's player starts unseen and silent RUN seconds early, so YouTube's title and buttons are gone and the picture is already moving
   when its turn comes. Volume and picture are worked out from the clock alone, so a loop, a pause or a jump never leaves the wrong thing on.
   YouTube takes three to ten seconds to open a video. So players are filled well ahead, nearest first and a few at a time, what is only heard is
   kept small, and the music that is on holds until the next one is there. */
const RUN = 4.6, EARLY = 10, CLEAN = 4000;    // YouTube covers a video with its own buttons for more than three seconds after every start
const YT_READY = new Promise(ok => { window.onYouTubeIframeAPIReady = ok; const s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api'; document.head.append(s) });
// How wide each picture is, in real pixels: YouTube sends no more than the size asks for. For a slow connection, a normal one and a quick one. They
// open small, and only the one you are looking at is asked for in the last of these sizes.
const SIZE = { bed: [240, 240, 360], voice: [426, 640, 1280], see: [426, 640, 1280], song: [854, 1280, 1920], pad: [426, 640, 854] };
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), db = x => 10 ** (x/20);

class Deck {
  static wait = 4;                              // seconds it takes to open a video here, lately
  static notice = src => 0;                     // how long YouTube writes something over this one after it is first opened, in seconds
  static pace() { return Deck.wait > 6.5 ? 0 : Deck.wait < 2.4 ? 2 : 1 }
  constructor(host, onfail) {
    this.box = document.createElement('div'); this.box.className = 'deck'; const el = document.createElement('div'); this.box.append(el); host.append(this.box);
    this.src = null; this.at = 0; this.kind = null; this.primed = 0; this.mode = 'empty'; this.vol = -1; this.rate = 1; this.for = null; this.ran = this.clear = this.order = 0;
    this.ready = YT_READY.then(() => new Promise(ok => { this.yt = new YT.Player(el, { width: '100%', height: '100%', host: 'https://www.youtube-nocookie.com',
      playerVars: { playsinline: 1, controls: 0, rel: 0, disablekb: 1, fs: 0, iv_load_policy: 3, origin: location.origin },
      events: { onReady: () => ok(), onStateChange: e => this.changed(e.data), onError: e => { const src = this.src; this.mode = 'failed'; onfail(src, e.data) } } }) }));
  }
  changed(s) { if (s === 3) this.ran = Infinity;          // it stopped to load, and shows its buttons again when it goes on
    if (s !== 1) return; if (this.ran === Infinity) this.ran = performance.now(); try { this.yt.setOption('captions', 'track', {}) } catch { /* not loaded yet */ }
    if (this.mode === 'parking') { if (Math.abs(this.time() - this.at) > 3) return void setTimeout(() => this.state() === 1 && this.changed(1), 400); Deck.wait += .3*((performance.now() - this.asked)/1000 - Deck.wait); this.mode = 'parked'; this.clear = performance.now() + Deck.notice(this.src)*1000; this.yt.pauseVideo(); this.yt.seekTo(this.at, true) } }
  holds(src, at) { return this.src === src && Math.abs(this.at - at) < .05 && ['parked', 'parking', 'waiting'].includes(this.mode) }
  // Ready means: open, silent, unseen, standing on its first frame. A video that is open already only has to move; a new one waits for its turn.
  park(src, at, kind) { if (this.holds(src, at)) return; const open = this.src === src && this.mode === 'parked'; this.src = src; this.at = at; this.kind = kind; if (open) { this.quiet(); this.speed(1); this.yt.seekTo(at, true) } else this.mode = 'waiting' }
  async open() { this.mode = 'parking'; const { src } = this; await this.ready; if (this.src !== src || this.mode !== 'parking') return; this.quiet(); this.speed(1); this.asked = performance.now(); this.size(Deck.pace()); this.yt.loadVideoById({ videoId: src, startSeconds: this.at }) }
  size(n) { const w = Math.round((SIZE[this.kind] ?? SIZE.song)[n]/devicePixelRatio), s = this.box.style; s.setProperty('--w', w + 'px'); s.setProperty('--h', w*9/16 + 'px'); s.setProperty('--fit', 1280/w) }
  run() { this.mode = 'running'; this.quiet(); this.go() }
  go() { this.ran = Infinity; this.yt.playVideo() }
  speed(r) { if (r !== this.rate) { this.rate = r; this.yt?.setPlaybackRate?.(r) } }
  // Catch up or slow down unheard, so it is exactly in place when its turn comes. Too far off: jump, but not again and again.
  pace(want, left) { const behind = want - this.time(); if ((Math.abs(behind) > 3 || (left <= .05 && behind < -.45)) && this.seek(want)) return; this.speed(left < .3 || Math.abs(behind) < .06 ? 1 : behind > 0 ? (behind > .4 ? 2 : 1.25) : behind < -.4 ? .5 : .75) }
  seek(to) { const now = performance.now(); if (now - (this.sought ?? 0) < 3000) return false; this.sought = this.ran = now; this.yt.seekTo(to, true); return true }
  clean(now) { return this.state() !== 3 && now - this.ran > CLEAN && now > this.clear }       // nothing of YouTube's lies over the picture
  forget() { this.yt?.stopVideo?.(); this.mode = 'empty'; this.src = null }
  set() { return this.mode === 'parked' && this.state() !== 3 }
  quiet() { this.vol = 0; this.yt?.setVolume?.(0); this.yt?.mute?.() }
  gain(g) { const v = Math.round(clamp(g, 0, 1)*100); if (v === this.vol) return; if (this.vol <= 0 && v > 0) this.yt.unMute(); this.vol = v; this.yt.setVolume(v) }
  rest() { this.for = null; this.box.classList.remove('on', 'over'); if (['empty', 'failed', 'waiting'].includes(this.mode)) return; this.quiet(); this.speed(1); this.size(Deck.pace()); if (this.mode !== 'parking') { this.mode = 'parked'; this.at = this.time(); this.yt?.pauseVideo?.() } }
  time() { return this.yt?.getCurrentTime?.() ?? 0 }
  state() { return this.yt?.getPlayerState?.() ?? -1 }
}

class Mixer {
  // on: { fail(src, code), tick(place, line, round), shot(span, deck), round(round), next(round) -> [line, from, to] }
  constructor(host, count, on) {
    this.on = on; this.host = host; this.decks = []; this.grow(count); this.live = []; this.rounds = []; this.dying = []; this.t = 0; this.line = null; this.playing = false; this.held = 0; this.top = null; this.cover = 0; this.spare = 1;
    // a worker keeps time when this tab is in the background, where the page's own timers slow to once a second
    const w = new Worker(URL.createObjectURL(new Blob(['setInterval(() => postMessage(0), 33)'], { type: 'text/javascript' }))); w.onmessage = () => this.tick(); this.last = performance.now();
  }
  grow(n) { while (this.decks.length < n) this.decks.push(new Deck(this.host, (src, code) => this.on.fail(src, code))) }

  // ---- what to play ----
  play(line, from = 0, to = line.len, cover = 0) {
    for (const x of this.dying) x.music = false;
    for (const i of this.live) if (i.state === 'on') this.dying.push({ deck: i.deck, vol: i.deck.vol, t0: performance.now(), music: i.deck.vol > 3 && i.s.kind !== 'voice', low: 1 }); else i.deck?.rest();
    this.live = []; this.rounds = []; this.line = line; this.t = 0; this.held = this.stuck = 0; this.started = false; this.playing = true; this.asked = performance.now(); this.cover = this.asked + cover; this.count = 0; this.seen = null; this.push(0, line, from, to) }
  push(base, line, from, to) { const r = { base, line, from, to, n: this.count++ }; this.rounds.push(r); for (const s of line.spans) if (Math.min(s.to, to) - Math.max(s.at, from) > (s.kind === 'see' ? 2.5 : .05)) this.add(s, r) }
  add(s, r = this.now()) {
    let cut = Math.max(0, r.from - s.at); if (s.kind === 'voice' && cut > .3 && r.from < r.line.hit) cut = Math.max(cut, r.line.hit - .06 - s.at);      // never in the middle of a word: on the line itself
    const end = Math.min(s.to, r.to); if (end - s.at - cut < .05) return null; const i = { r, s, start: r.base + s.at + cut - r.from, end: r.base + end - r.from, a: s.a + cut, tail: s.hold ?? (s.tail && end === r.to ? s.tail : 0), state: 'new', deck: null };
    this.live.push(i); this.live.sort((x, y) => x.start - y.start); return i }
  drop(gone) { for (const i of gone) i.deck?.rest(); this.live = this.live.filter(i => !gone.includes(i)) }
  // Change where this round ends, without a break in what is playing now. The rounds after it are asked for again.
  range(to) {
    const r = this.now(); if (!r) return; const here = this.place(), was = r.to; this.rounds = this.rounds.filter(x => x.n <= r.n); this.count = r.n + 1; this.drop(this.live.filter(i => i.r.n > r.n));
    r.to = Math.max(to, here + .5); this.drop(this.live.filter(i => i.r === r && i.s.at >= r.to - .05));
    for (const i of this.live) if (i.r === r) { i.end = r.base + Math.min(i.s.to, r.to) - r.from; i.tail = i.s.hold ?? (i.s.tail && i.s.to >= r.to ? i.s.tail : 0) }
    for (const s of r.line.spans) if (s.at >= was - .05 && s.at < r.to - .05 && !this.live.some(i => i.s === s && i.r === r)) this.add(s, r) }
  now() { return this.rounds.findLast(r => this.t >= r.base - 1e-6) ?? this.rounds[0] }
  place() { const r = this.now(); return r ? r.from + this.t - r.base : 0 }
  pause() { this.playing = false; for (const i of this.live) if (i.state === 'on' || i.state === 'run') i.deck.yt.pauseVideo() }
  resume() { this.playing = true; this.last = performance.now(); for (const i of this.live) if (i.state === 'on' || i.state === 'run') i.deck.go() }
  stop() { this.play({ spans: [], shot: () => null, gain: () => 0, len: 1e9 }) }

  // ---- players ----
  lead(i) { return i.s.now ? 0 : Math.min(i.s.kind === 'bed' ? .5 : RUN, i.a, Math.max(0, i.start)) }     // how far ahead of its turn it starts
  cues(line, from) { return line.spans.filter(s => s.to > from + .05 && s.at < from + 40).map(s => { const a = s.a + Math.max(0, from - s.at); return { src: s.src, kind: s.kind, at: a - Math.min(s.kind === 'bed' ? .5 : RUN, a, Math.max(0, s.at - from)), t: s.at } }).sort((x, y) => x.t - y.t) }
  free() { return this.decks.filter(d => !d.for && !this.dying.some(x => x.deck === d)) }
  pick(src, at) { const free = this.free(); return free.find(d => d.holds(src, at)) ?? free.find(d => d.src === src && !d.primed) ?? free.find(d => d.src === src && d.mode === 'parked' && d.primed !== 'kept') ?? free.find(d => d.mode === 'empty') ?? free.find(d => !d.primed) ?? free.find(d => d.primed !== 'kept') }
  // Open what is likely to come in the players nobody needs now. list: [[line, from, how many of its videos], ...], nearest first.
  prime(list) { const free = this.free(), want = list.flatMap(([line, from, n]) => this.cues(line, from).slice(0, n)), needed = new Set([...this.live.filter(i => i.state === 'new').map(i => i.s), ...(this.line?.spans ?? [])].map(s => s.src)); for (const d of free) if (d.primed !== 'kept') d.primed = 0; const idle = f => free.find(d => !d.primed && f(d));
    want.forEach((c, n) => { c.d = idle(d => d.holds(c.src, c.at)); if (c.d) c.d.primed = n + 1 }); want.forEach((c, n) => { if (c.d) return; const d = idle(d => d.mode === 'empty') ?? idle(d => d.src === c.src) ?? idle(d => !needed.has(d.src)); if (d) { d.primed = n + 1; d.park(c.src, c.at, c.kind) } }) }
  // Nearest first: what this line needs next, then what was asked for ahead of time. One place is always kept free for this line. What nobody wants
  // any more is dropped.
  serve() { for (const d of this.decks) if (d.mode === 'parking' && !d.for && !d.primed) d.forget(); const slow = !Deck.pace(), most = !slow && this.decks.some(d => d.mode === 'parked') ? 3 : 2; let busy = this.decks.filter(d => d.mode === 'parking').length, ahead = this.decks.filter(d => d.mode === 'parking' && !d.for).length; if (busy >= most) return; const turn = d => d.for ? d.for.start - this.t + (slow && d.for.s.kind === 'see' ? 40 : 0) : 100 + (d.primed === 'kept' ? d.order : d.primed); for (const d of this.decks.filter(d => d.mode === 'waiting' && (d.for || d.primed)).sort((x, y) => turn(x) - turn(y))) if (busy < most && (d.for || ahead < most - this.spare)) { busy++; if (!d.for) ahead++; d.open() } }

  early() { return clamp(Deck.wait*3, EARLY, 32) }
  ready(i) { return i.state === 'run' || i.state === 'on' || !!i.deck?.set() }
  missing(i) { return !!i.s.needs?.some(s => { const x = this.live.find(x => x.s === s && x.r === i.r); return x && !this.ready(x) }) }

  // The next round is still loading when this one is over: the song simply plays on until it is there.
  stretch(dt) { const r = this.now(), after = this.rounds.find(x => x.n === r.n + 1), first = after && this.live.find(i => i.r === after && i.s.kind !== 'see'); if (!first || after.base - this.t > 1.5 || this.ready(first) && !this.missing(first) || (r.more ?? 0) > 45) return;
    r.more = (r.more ?? 0) + dt; r.to += dt; for (const i of this.live) if (i.r.n > r.n) { i.start += dt; i.end += dt } else if (i.r === r && Math.abs(i.end - after.base) < .06) i.end += dt; for (const x of this.rounds) if (x.n > r.n) x.base += dt }

  // ---- the clock ----
  tick() {
    const now = performance.now(), dt = Math.min(1.5, (now - this.last)/1000); this.last = now;
    // what is on its way out: a voice stops at once, music sinks and holds until the next one has begun
    for (const x of this.dying) { const age = (now - x.t0)/1000; if (x.music && !this.started && age < 25) { x.low = 1 - .55*clamp(age/.6, 0, 1); x.t1 = now; x.deck.gain(x.vol/100*x.low); continue }
      const k = x.music || x.t1 ? 1 - (now - (x.t1 ?? x.t0))/1100 : 1 - age/.3; if (k > 0) x.deck.gain(x.vol/100*x.low*k); else if (now > this.cover) { x.gone = true; x.deck.rest() } else x.deck.quiet() } if (this.dying.some(x => x.gone)) this.dying = this.dying.filter(x => !x.gone);
    this.serve(); if (!this.line) return; this.staff(); if (!this.playing) return;
    if (!this.started) {                      // the first sound is ready before anything starts, and a song that runs right through waits for its voice too
      const first = this.live.filter((i, n, all) => i.s.kind !== 'see' && (i === all.find(x => x.s.kind !== 'see') || (this.line.own && i.start < 4))); if (first.some(i => !i.deck?.set()) && now - this.asked < 20000) return; this.started = true; this.on.begin?.(this.line) }
    this.stretch(dt);
    // The clock follows whoever is speaking, then the song, then what lies under. While that one is loading, time stands still.
    const rank = { voice: 0, song: 1, bed: 2 }, head = this.live.filter(i => i.state === 'on' && i.s.kind !== 'see' && i.end > this.t).sort((a, b) => rank[a.s.kind] - rank[b.s.kind] || b.start - a.start)[0];
    let t = this.t + dt; if (head) { const d = head.deck, real = head.start + d.time() - head.a, err = real - t;
      if (d.state() === 2 && now - d.ran > 700) return this.on.stopped?.();                      // someone pressed pause on their headphones
      if (d.state() !== 1) { if ((this.stuck += dt) < 10) t = this.t } else { this.stuck = 0; if (Math.abs(err) > 3) d.seek(head.a + t - head.start); else t = Math.abs(err) < .4 ? t + err*.2 : Math.max(this.t - .5, real) } }
    const talking = head?.s.kind === 'voice';
    // The last words do not begin before the song they lead to is there. The music carries on, and swells a little, until it is.
    const g = this.live.find(i => i.s.needs && i.state !== 'on' && t > i.start - this.lead(i) - .15); let hold = false;
    if (g) { if (g.state === 'park') { const shut = this.missing(g) && (g.held ?? 0) < 25; if (g.shut && !shut) g.warm = true; g.shut = shut } if ((g.shut || g.warm) && t > g.start - .75) { g.held = (g.held ?? 0) + dt; t = Math.max(this.t, Math.min(t, g.start - .75)); hold = true } }
    // Nothing goes on until the next voice, or the opening, is really playing. Music that comes in under a voice just comes in when it can.
    const next = this.live.find(i => i.state !== 'on' && i.start <= t && i.s.kind !== 'see' && !(talking && i.s.kind === 'bed')); let wait = null;
    if (next) { const at = Math.min(t, Math.max(this.t, next.start)), d = next.deck; if (!(d?.state() === 1 && Math.abs(next.a + at - next.start - d.time()) < .5)) { wait = next; this.held += dt } if (this.held <= 15) t = at }
    const late = wait && this.held > 15; this.t = t; this.lull = clamp((this.lull ?? 0) + (hold || wait ? dt/1.2 : -dt/.6), 0, 1);
    // Meanwhile the music plays on. What only lies under the words is simply that much further; a song that has to land goes back to its place under them.
    for (const i of this.live) if (i.state === 'on' && i !== head || i === head && (wait || hold)) { const off = i.deck.time() - i.a - t + i.start; if (i.s.kind === 'bed' && Math.abs(off) > .15) i.a += off; if (i.s.kind === 'song' && talking && i !== head && Math.abs(off) > .35) i.deck.seek(i.a + t - i.start + .2) }
    for (const i of this.live) { const d = i.deck; if (!d) continue;
      if (i.state === 'park' && !i.shut && d.set() && t >= i.start - this.lead(i) - .12) { d.run(); i.state = 'run' }
      if (i.warm && i.state === 'run') { if (d.state() !== 1 || d.time() < i.a + t - i.start - .1) continue; i.warm = false }
      if (i.state === 'run') { if (t < i.start || (i === wait && !late)) { if (d.state() === 1) d.pace(i.a + t - i.start, i.start - t) } else { d.speed(1); d.mode = 'live'; i.state = 'on'; this.held = 0 } } }
    const r = this.now(), place = this.place();
    for (const i of this.live) if (i.state === 'on') { const cut = i.s.to > i.r.to - .01, out = i.s.fade ? 0 : i.s.kind === 'voice' ? .12 : cut ? 1.2 : i.s.kind === 'bed' ? 0 : .12, after = i.s.fade && i.tail ? clamp(1 - (t - i.end)/i.s.fade, 0, 1) : 0;    // what fades does it under the beginning of the next round
      i.deck.gain(t >= i.end && !after ? 0 : Math.min(1, after || 1) * i.r.line.gain(i, i.r.from + t - i.r.base, this.lull) * (i.s.kind === 'voice' ? clamp((t - i.start)/.06, 0, 1) : 1) * (out ? clamp((i.end - t)/out, 0, 1) : 1)) }
    const gone = this.live.filter(i => t >= i.end + i.tail + .05); if (gone.length) this.drop(gone);
    if (r.n !== this.seen) { this.seen = r.n; this.on.round(r) }
    const last = this.rounds.at(-1); if (t > last.base + last.to - last.from - RUN - this.early()) this.push(last.base + last.to - last.from, ...this.on.next(last)); if (this.rounds.length > 4) this.rounds.shift();
    this.look(r, place, now); this.on.tick(place, r.line, r) }
  // Give what comes next a player, and what the last words wait for together with them. If the one that has this video now is free again in time,
  // wait for it: going back is much faster than opening.
  staff() { const soon = i => i.start < this.t + RUN + this.early(), due = i => this.live.some(x => x.r === i.r && x.s.needs?.includes(i.s) && soon(x));
    for (const i of this.live) if (i.state === 'new' && (soon(i) || due(i))) { const at = i.a - this.lead(i); if (!due(i) && !this.free().some(d => d.src === i.s.src) && this.live.some(x => x.deck && x.s.src === i.s.src && x.end + x.tail + 5 < i.start - this.lead(i))) continue; const d = this.pick(i.s.src, at); if (!d) return; d.for = i; if (d.primed !== 'kept') d.primed = 0; i.deck = d; i.state = 'park'; d.park(i.s.src, at, i.s.kind) } }
  look(r, place, now) { if (now < this.cover) return; const want = r.line.shot(place, r.n, r.from), up = i => i?.state === 'on' && i.deck.clean(now);
    let i = want === 'tail' ? this.live.find(i => i.r.n === r.n - 1 && i.tail && i.state === 'on') : want && this.live.find(i => i.s === want && i.r === r);
    if (want && !up(i)) i = this.live.find(i => i.state === 'on' && i.deck === this.top) ?? this.live.findLast(i => i.s.kind === 'voice' && i.r === r && up(i));
    const d = (want && i?.deck) || null; if (d === this.top) return; this.top?.box.classList.remove('on'); this.top = d; d?.box.classList.add('on'); clearTimeout(this.sharper); if (d && Deck.pace()) this.sharper = setTimeout(() => d === this.top && d.size(2), 1200); this.on.shot(i ?? null, d) }
}
