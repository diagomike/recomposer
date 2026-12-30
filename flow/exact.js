/* Every clip plays alone, in a player of its own. It opens at its second and ends at its second. The player's own files stay exactly as they were.
   YouTube takes a moment to begin, and word of it comes later still when the computer has a lot to do. So the first sound of a line starts early, unseen and
   silent. The clock goes along with it from before zero, and you hear it from the very second it was cut at. */
{
  const UP = .7, BIT = .25, AFTER = .3, HEARD = .05, PATIENCE = 8000, its = Mixer.prototype, { play, tick, place, stretch, drop, pick, serve, early: soon } = its, most = kind => kind === 'bed' ? .5 : RUN + 1.2;      // a second longer than YouTube's title stays, for a line that is not the quickest

  // ---------- one clip ----------
  // A line from a talk is its pieces, one after the other with a breath between them. After the last word it rests for a moment before it comes round again. A
  // song is over where you ended it, and what is left of it goes in half a second, under its own beginning. Words stand a little lower than music: that is how
  // loud they seem next to each other. how: the hit alone, or with what leads up to it.
  const REST = .7, INTO = 14;
  function spoken(v, how) { const ps = pieces(how === 'hit' ? v.cuts.filter(c => c.hit) : v.cuts), spans = ps.map(p => ({ kind: 'voice', src: p.src, a: p.a, at: p.at, to: p.at + p.b - p.a, hold: GAP + .2, crop: v.crop })), len = ps.len + REST; return { v, spans, len, hit: ps.hit, land: len, shot: t => spans.findLast(s => s.at <= t + .1) ?? spans[0], gain: i => set(i.s.src, -18) } }
  function sung(s, how) { const l = s.only[0] ?? s.lands[0], back = how === 'lead' ? Math.min(INTO, l.a) : 0, p = { kind: 'song', src: s.src, a: l.a - back, at: 0, to: l.b - l.a + back, tail: .7, fade: .5 }; return { song: s, spans: [p], len: p.to, hit: back, land: back, shot: () => p, gain: () => set(s.src, -16)*M.ebb() } }
  // All of it, from its first second to just before YouTube shows other ones at its end
  function full(x, src, dur) { const p = { kind: x.v ? 'voice' : 'song', src, a: 0, at: 0, to: dur - .8, hold: .3, crop: x.v?.crop }; return { v: x.v, song: x.s, spans: [p], len: p.to, hit: 0, land: p.to, whole: true, shot: () => p, gain: () => set(src, x.v ? -18 : -16) } }
  window.full = full; window.alone = (x, how) => x.v ? spoken(x.v, how) : sung(x.s, how); score = (v, on) => v ? spoken(v) : sung(E.songs[on.song]);

  // ---------- where it begins ----------
  // How early the first one starts: a is its second in the video, start the second in the line.
  const early = (kind, a, start) => Math.max(0, Math.min(kind === 'bed' ? .5 : UP, a) - start), OPEN = ['live', 'running', 'parked'];
  its.play = function (line, from = 0, to = line.len, cover = 0) {
    // The next thing in a talk is another second of the same video. When no other player stands ready with it, the one that is on goes there. What is here
    // already is never loaded again.
    const src = !line.keys && begins(line, from).find(x => x.s.kind !== 'see')?.s.src, has = d => d.src === src && OPEN.includes(d.mode), stays = src && !this.free().some(has) ? this.live.find(i => i.deck && has(i.deck))?.deck ?? this.dying.find(x => has(x.deck))?.deck : null;
    if (stays) { this.live = this.live.filter(i => i.deck !== stays); this.dying = this.dying.filter(x => x.deck !== stays); stays.rest(); if (this.top === stays) { this.top = null; this.on.shot(null, null) } }
    play.call(this, line, from, to, cover); if (!line.keys) for (const x of this.dying) x.music = false;
    const i = this.live.find(i => i.s.kind !== 'see'); this.t = this.zero = i ? -early(i.s.kind, i.a, i.start) : 0; this.first = this.zero ? i : null; this.back = this.again = 0; this.since = this.over = null;
    // To another second of the same video the picture stays, nearly still, until the new one is clear.
    const { top } = this; this.hold = null; if (!stays && top?.src === src && top.box.classList.contains('on') && !line.keys) { this.hold = top; this.cover = this.asked + 7000; setTimeout(() => this.hold === top && top.speed(SLOW), 320) }
    if (stays && i) { Object.assign(i, { deck: stays, state: 'park' }); stays.for = i; stays.primed = 0; stays.park(i.s.src, i.a - this.lead(i), i.s.kind); stays.sought = performance.now() } stand(this); this.likely = null; this.staff() };      // every piece gets its player at once: one that was still opening this very video goes on with that
  // The same video goes on in another line: the hit alone, what builds up to it, the full video. The second it is at belongs to both, so nothing stops, and only
  // what comes before and after it is different now. at: it goes to that second of the video. It gets there a moment early and unheard. Any player that has the video
  // open can do that, also between two rounds, and while it is still on its way to somewhere else.
  // After a jump YouTube writes its title over the picture for four seconds. So the one on the screen does not jump when another one has that second too: it goes on there without
  // its sound, and it is changed for the new one when that is clear. The one that runs behind (trail) is often there already, and then all of it takes one moment. Where only the one on
  // the screen has it loaded, it does go there itself, because the sound comes first.
  const loadedTo = d => (d.yt?.getVideoLoadedFraction?.() ?? 0)*(d.yt?.getDuration?.() || 0), got = (d, t) => d.state() > 0 && t > Math.max(d.at, d.time() - 30) - .5 && t < loadedTo(d) - .5;
  its.turn = function (line, at) {
    const on = this.started && this.live.findLast(i => i.state === 'on' && i.s.kind !== 'see'), s = line.spans.find(s => { const to = at ?? (on ? on.a + this.t - on.start : -1); return to > s.a - .1 && to < s.a + s.to - s.at - .5 }), has = d => d?.src === s.src && OPEN.includes(d.mode) && d.state() >= 0; if (!s) return false;
    let to = at ?? on.a + this.t - on.start, deck = on && has(on.deck) ? on.deck : at == null ? null : [this.top, ...this.live.map(i => i.deck), ...this.decks].find(has); if (!deck) return false;
    const { top, trail, twin } = this, ms = performance.now(), off = d => Math.abs(d.time() - to), rest = at != null && deck === top ? [...(trail !== top && trail?.src === s.src && trail.state() > 0 ? [trail] : []), ...this.decks.filter(d => d !== top && has(d)).sort((a, b) => off(a) - off(b))] : [], other = rest.find(d => got(d, to)) ?? (rest[0] && !got(top, to) ? rest[0] : null), there = other && other.state() === 1 && off(other) < (line.loop ? .3 : .8);      // five seconds need not be five to the tenth, but what comes round has its beginning
    if (other) { deck = other; if (other.clear === Infinity) other.clear = ms + Deck.notice(other.src)*1000; if (on?.deck === top) on.deck = null; top.quiet(); Object.assign(top, { for: null, primed: 0 }); if (other === trail) { this.decks[this.decks.indexOf(top)] = trail; this.trail = top; top.mode = 'trail' } else this.dying.push({ deck: top, vol: 0, t0: ms, music: false, low: 1 }) } if (there) to = clamp(other.time(), s.a, s.a + s.to - s.at - .5);
    const soon = at == null || there ? 0 : Math.min(BIT, to), r = { line, from: 0, to: line.len, base: this.t + soon - s.at - Math.max(to, s.a) + s.a, n: 0 }, i = { r, s, a: s.a, start: r.base + s.at, end: r.base + s.to, tail: s.hold ?? s.tail ?? 0, state: 'on', deck };
    this.drop(this.live.filter(x => x.deck !== deck)); this.dying = this.dying.filter(x => x.deck !== deck); Object.assign(deck, { for: i, primed: 0, mode: 'live' }); deck.speed(1); clearTimeout(deck.soon);
    Object.assign(this, { line, live: [i], rounds: [r], count: 1, seen: null, first: null, zero: 0, back: 0, again: 0, since: null, over: null, started: true, stuck: 0, held: 0 }); for (const x of line.spans) if (x.at > s.at) this.add(x, r);
    if (at != null) { if (!there) this.jumps(deck, Math.max(to, s.a) - soon); if (deck.state() !== 1) deck.go(); if (twin) twin.i = null; const stays = top && top !== deck && top.src === s.src && top.box.classList.contains('on') && !(there && deck.clean(ms)); this.hold = stays ? top : null; this.cover = stays ? ms + 7000 : 0; if (other && Deck.pace()) deck.size(2);
      if (!stays && top !== deck) { const both = [top, deck].filter(Boolean).map(d => d.box); for (const b of both) b.style.transition = 'none'; top?.box.classList.remove('on'); this.top = deck; deck.box.classList.add('on'); this.on.shot(i, deck); deck.box.offsetWidth; setTimeout(() => both.forEach(b => b.style.transition = ''), 60) } }
    if (!this.playing) this.resume(); return true };
  // Many steps in a row are one. YouTube is told a few times a second at most, and the last one always counts.
  its.jumps = function (deck, to) { clearTimeout(deck.soon); const ms = performance.now(), left = (deck.told ?? -1e9) + 220 - ms; deck.at = Math.min(deck.at, to); if (left > 0) { deck.sought = ms; return void (deck.soon = setTimeout(() => this.live.some(i => i.deck === deck && i.state === 'on') && this.jumps(deck, to), left)) } deck.told = ms; deck.sought = 0; deck.seek(to) };
  // Another player stands at the second this line begins with, and has it loaded.
  its.stands = function (line, from) { const c = this.cues(line, from).find(c => c.kind !== 'see'); return !!c && this.free().some(d => d.src === c.src && d.mode === 'parked' && Math.abs(d.at - c.at) < .05 && d.state() === 2 && d.yt.getVideoLoadedFraction()*d.yt.getDuration() > c.at + 1.5) };
  // One that has the video open comes first, the nearest of them, and only then one that is still opening it.
  its.pick = function (src, at) { const free = this.free().filter(d => d.src === src && d.mode === 'parked'); return free.find(d => d.holds(src, at)) ?? free.filter(d => d.primed !== 'kept').sort((a, b) => Math.abs(a.at - at) - Math.abs(b.at - at))[0] ?? pick.call(this, src, at) };
  // One that is still opening it goes on, and to the other second from there.
  const { park, changed } = Deck.prototype;
  Deck.prototype.park = function (src, at, kind) { if (this.src !== src || this.mode !== 'parking' || this.holds(src, at)) return park.call(this, src, at, kind); this.at = at; this.kind = kind; if (this.state() > 0) this.yt.seekTo(at, true) };
  Deck.prototype.changed = function (s) { if (s === 1 && this.mode === 'parking' && Math.abs(this.time() - this.at) > 3 && performance.now() - (this.moved ?? 0) > 1200) { this.moved = performance.now(); this.yt.seekTo(this.at, true) } changed.call(this, s) };

  // What comes after the first one starts to run when the clock does. While that one is still loading, it would only run away.
  its.lead = function (i) { return i.s.now ? 0 : Math.min(most(i.s.kind), i.a, Math.max(0, i.start - (this.zero ?? 0) - (this.zero && i !== this.first && !i.r.n ? AFTER : 0))) };
  // Of a short cut that goes round and round, no more rounds are made ready than there is room for. And nothing is asked for as long as nobody knows what comes
  // after the last one.
  its.early = function () { const r = this.rounds.at(-1); return r?.line.item && Lane.open?.(r.line.item) ? -RUN : Math.min(soon.call(this), r ? Math.max(0, 3*(r.to - r.from) - RUN) : 1e9) };
  // Just before one is over, what comes next has to be in its place already, with its first seconds loaded. If it is not, nothing plays on past its end. The same
  // one goes back in the player it is in, which has all of it. For another one it is quiet until that is there.
  const there = (i, t) => { const { deck: d } = i, y = d?.yt; return i.state === 'run' && d.state() === 1 && Math.abs(i.a + t - i.start - d.time()) < .6 && (y.getVideoLoadedFraction?.() ?? 1)*(y.getDuration?.() || 1e6) > i.a + Math.min(2, i.end - i.start - .5) };
  its.stretch = function (dt) {
    const x = this.line.item; if (!x || x.take) return stretch.call(this, dt); const time = performance.now(), on = this.live.findLast(i => i.state === 'on'), r = on?.r, next = r && this.t > r.base + r.to - r.from - .2 && this.live.find(i => i.r.n === r.n + 1);
    if (!next || next.state === 'on' || !this.over && there(next, this.t)) return void (this.over = null); this.over ??= time; this.sink = clamp(1 - (time - this.over)/140, 0, 1); if (this.sink || next.s.src !== on.s.src) return;
    const { deck } = on, spare = next.deck; if (spare) { spare.rest(); spare.primed = 1 } this.live = this.live.filter(i => i !== on); Object.assign(next, { deck, state: 'run' }); deck.for = next; deck.quiet(); deck.mode = 'running'; deck.sought = 0; deck.seek(next.a); this.over = null; this.hold = this.top === deck ? deck : null; this.cover = time + (this.hold ? 7000 : 1500) };
  // When one goes on to the next in the same video, the last picture stays, nearly still, until the new one is clear.
  its.drop = function (gone) {
    const { top } = this, now = performance.now(), old = top && !this.hold && this.playing && gone.find(i => i.deck === top && i.state === 'on' && i.r.line.item && !i.r.line.take), next = old && this.live.find(i => i.state === 'on' && i.s.src === old.s.src && i.r.n > old.r.n && !gone.includes(i));
    if (next && !next.deck.clean(now) && this.twin?.i !== next) { this.hold = top; this.cover = now + 7000; this.dying.push({ deck: top, vol: 0, t0: now, music: false, low: 1 }); top.for = null; top.speed(SLOW); old.deck = null } drop.call(this, gone) };
  // Where the line is not a quick one, one thing is loaded after the other, and what plays comes first: its next ten seconds, or all that is left of it. Then comes what
  // follows by itself, then where somebody is likely to go, and last this one once more for its next round. When it runs dry the others make way. It waits as long as that
  // takes, and is told now and then to go on.
  its.fed = function () { const i = this.live.findLast(i => i.state === 'on' && i.s.kind !== 'see'), y = i?.deck.yt; return !i ? this.started ? this.had ?? true : !this.line : this.had = (y.getVideoLoadedFraction?.() ?? 1)*(y.getDuration?.() || 1e6) > Math.min(i.a + i.end - i.start, i.deck.time() + 10) - .3 };
  its.serve = function () {
    if (!this.line || this.line.take || this.line.keys || Deck.pace() > 1 && (!this.started || this.fed())) return serve.call(this); const r = this.now(), n = r?.n ?? 0, now = performance.now(), fed = this.fed(), dry = !this.started || this.live.find(i => i.state === 'on')?.deck.state() === 3; if (!dry) this.dry = now;
    for (const d of this.decks) if (d.mode === 'parking' && d.for?.r.n !== n && (!d.for && !d.primed || !fed && !(now - this.dry < 900))) { if (d.for) Object.assign(d.for, { deck: null, state: 'new' }); d.for = null; d.primed = 0; d.forget() }
    if (this.decks.some(d => d.mode === 'parking' && !(now - d.asked > 30000))) return; const turn = d => d.for?.r.n === n ? d.for.start - this.t : d.for && d.for.r.line.item !== r?.line.item ? 100 : d.for ? 300 + d.for.start - this.t : 200 + (d.primed === 'kept' ? 50 : d.primed);
    this.decks.filter(d => d.mode === 'waiting' && (d.for || d.primed) && (fed || d.for?.r.n === n)).sort((x, y) => turn(x) - turn(y))[0]?.open() };
  its.ebb = function () { return this.over ? this.sink : 1 };
  its.place = function () { return Math.max(this.now()?.from ?? 0, place.call(this)) };
  its.tick = function () {
    const i = this.first, now = performance.now();
    if (i && this.started && this.playing && this.t < 0) { this.since ??= now;
      if (now - this.since < PATIENCE) { let t = this.t; const d = i.deck, at = i.start + d.time() - i.a;
        // Just after a jump YouTube still tells the second it came from.
        if (i.state === 'run' && d.state() === 1 && now > this.back && Math.abs(at) < 4) { t = at + HEARD;
          // It was past its second when word of it came. It is loaded now, so it goes back and comes once more.
          if (t > .12 && this.again++ < 2) { d.sought = 0; d.seek(i.a - i.start + this.zero); this.back = now + 350; t = this.t } }
        this.t = Math.max(this.zero, t) - Math.min(1.5, (now - this.last)/1000) } }
    if (this.stuck > 6 && this.line && !this.line.take && !this.line.keys) { this.stuck = 2; for (const i of this.live) if (i.state === 'on' && i.deck.state() !== 1) i.deck.yt.playVideo?.(); hint('YouTube is taking its time.', 5000) }
    tick.call(this); walk(this, now); behind(this, now) };
  // Everything in a line that is played from here: a is the second it begins at in its video, start the second from now.
  const begins = (line, from) => line.spans.filter(s => s.to > from + .05 && s.at < from + 40).sort((x, y) => x.at - y.at).map(s => { let cut = Math.max(0, from - s.at); if (s.kind === 'voice' && cut > .3 && from < line.hit) cut = Math.max(cut, line.hit - .06 - s.at); return { s, a: s.a + cut, start: s.at + cut - from, len: s.to - s.at - cut } }).filter(x => x.len > .05);
  // Made ready beforehand, a video stands where it will start from.
  its.cues = function (line, from) {
    const all = begins(line, from), one = all.find(x => x.s.kind !== 'see'), up = one ? early(one.s.kind, one.a, one.start) : 0;
    return all.map(x => ({ src: x.s.src, kind: x.s.kind, at: x.a - Math.min(most(x.s.kind), x.a, Math.max(0, x.start + up - (up && x !== one ? AFTER : 0))), t: x.s.at })) };

  // More players come once the first sound is there. Every new one keeps the others waiting for a moment. For one clip after the other eight are plenty: the one
  // that is on, itself once more for the next time round, and what comes next. Whoever plays the voices by hand needs one for each of them.
  more = () => { S.more ??= setInterval(() => { const inside = $('#door').matches('.gone'); if (inside && M.t < 1 && performance.now() - (M.asked ?? 0) < 12000 || M.decks.length >= (!inside ? 4 : S.mode === 'keys' ? 12 : 8)) return; M.grow(M.decks.length + 1); if (!inside) ahead(true) }, 700) };

  // What a picture looks like and how large it is gets settled while it is still unseen, and it is made small again when it is out of sight. Done in full view it is a flicker.
  const { run, rest, size } = Deck.prototype, { look, prime } = its;
  Deck.prototype.run = function () { this.box.dataset.kind = this.kind; run.call(this); if (this.kind !== 'bed' && Deck.pace()) { clearTimeout(this.later); this.later = setTimeout(() => ['running', 'live'].includes(this.mode) && size.call(this, 2), 2200) } };
  Deck.prototype.rest = function () { if (this.box.classList.contains('on')) this.shown = performance.now(); rest.call(this) };
  Deck.prototype.size = function (n) { clearTimeout(this.later); const left = (this.shown ?? -1e9) + 700 - performance.now(); if (n < 2 && left > 0) this.later = setTimeout(() => size.call(this, n), left); else size.call(this, n) };

  // The picture comes with the first words. YouTube writes its title over a video for four seconds after every start and every jump, but not while it simply
  // runs on. So the cut you are likely to go to next runs already: unseen, silent and at a quarter of its pace, up to the second it begins at, again and again.
  // When you go there it falls into step with the sound and stands in for the picture until that one is clear too. A slow line has no room for it.
  const SLOW = .25, BACK = { voice: 6, song: 4 }, loading = d => ['parking', 'waiting'].includes(d.mode), opens = (line, from) => { const all = begins(line, from); for (let t = from; t < from + 8; t += .1) { const s = line.shot(t, 0, from), x = all.find(x => x.s === s); if (x) return s.kind in BACK ? x : null } };      // what is seen first
  its.prime = function (list) { prime.call(this, list); const to = list.find(([l]) => l.item && l.item !== this.now()?.line.item); this.likely = to && opens(...to) };
  function walk(m, now) {
    const to = m.likely, full = m.decks.some(d => (d.for || (d.primed && d.primed < 4)) && loading(d)); let w = m.twin;
    if (!w) { if (!to || full || S.mode !== 'flow' || !Deck.pace()) return; w = m.twin = { d: new Deck(m.host, () => {}), src: null, a: 0, i: null } }
    const { d } = w, s = d.state(), from = x => Math.max(0, x - BACK[d.kind]); if (!d.yt?.loadVideoById) return;
    if (document.hidden || !(w.i ? m.playing : to && S.mode === 'flow' && Deck.pace() && m.fed() && (m.playing || !m.line))) { if (s === 1 && !w.rests) { w.rests = true; d.yt.pauseVideo() } return }
    if (w.rests) { w.rests = false; d.go() } if (w.i) return;
    if (w.src !== to.s.src || Math.abs(w.a - to.a) > .05) {
      if (full || to.a < 2 || d.box.classList.contains('on') || now - (d.shown ?? -1e9) < 700) return; const open = w.src === to.s.src && d.mode === 'twin';
      Object.assign(w, { src: to.s.src, a: to.a }); d.src = w.src; d.kind = d.box.dataset.kind = to.s.kind; d.quiet(); d.speed(1); d.sought = 0; if (open) return void d.seek(from(w.a)); d.mode = 'twin'; d.clear = Infinity; d.size(Deck.pace()); return void d.yt.loadVideoById({ videoId: w.src, startSeconds: from(w.a) }) }
    if (s !== 1 || d.box.classList.contains('on')) return; if (d.clear === Infinity) d.clear = now + Deck.notice(d.src)*1000; d.speed(SLOW); const at = d.time(); if (at > w.a - .3 || at < from(w.a) - 2) d.seek(from(w.a)) }
  // Whoever goes back mostly goes back five seconds. So from the first time on that somebody did, the same video runs along once more, that much behind what plays: unseen, silent, and
  // without a title over it, because it never jumps. When they go back it takes over, and the one that was on is the one behind from then on. A slow line has no room for it.
  const BEHIND = 5;
  function behind(m, now) {
    const i = m.live.findLast(i => i.state === 'on' && i.s.kind !== 'see'), l = m.now()?.line, dry = i?.deck.state() === 3, asked = i && l?.item && !l.take && S.mode === 'flow' && S.told.has('back') && Deck.pace() && m.fed() && !dry; let d = m.trail;
    if (!d) { if (!asked) return; const own = m.trail = d = new Deck(m.host, (src, code) => own !== m.trail && m.on.fail(src, code)) }
    if (!d.yt?.loadVideoById || d === m.top || now - (d.shown ?? -1e9) < 700) return; const s = d.state(); if (!asked || !m.playing || document.hidden) { if (s === 1) d.yt.pauseVideo(); else if (dry && s !== 2 && d.mode === 'trail') d.forget(); return }
    const t = m.place() - BEHIND, x = l.spans.findLast(s => s.at <= t) ?? l.spans[0], to = Math.max(0, x.a + Math.min(t, x.to) - x.at);
    if (d.src !== x.src) { if (now - S.came < 3500 || m.decks.some(d => d.for && loading(d)) || m.twin?.d.state() === 3) return; Object.assign(d, { src: x.src, kind: x.kind, at: to, mode: 'trail', sought: now, clear: Infinity }); d.box.dataset.kind = x.kind; d.quiet(); d.speed(1); d.size(Deck.pace()); return void d.yt.loadVideoById({ videoId: x.src, startSeconds: to }) }
    if (s === 2 && now - (d.told ?? -1e9) > 1000) { d.told = now; d.go() } if (s !== 1) return; if (d.clear === Infinity) d.clear = now + Deck.notice(d.src)*1000; const off = to - d.time(); if (Math.abs(off) > 2) { if (d.seek(to) && !got(d, to)) d.at = to } else d.speed(Math.abs(off) < (d.rate === 1 ? .35 : .1) ? 1 : off > 0 ? 1.25 : .75) }
  function stand(m) { const w = m.twin, r = m.rounds[0], x = w && r && opens(r.line, r.from), i = x && m.live.find(i => i.s === x.s); if (w) Object.assign(w, { i: i && w.d.mode === 'twin' && w.src === i.s.src && Math.abs(w.a - i.a) < .05 ? i : null, since: performance.now() }) }
  its.look = function (r, place, now) {
    const { top } = this, w = this.twin, i = w?.i;
    if (this.hold) { const want = r.line.shot(place, r.n, r.from), x = this.live.find(x => x.s === want && x.r === r); if (now >= this.cover || (x?.state === 'on' && x.deck.clean(now)) || (i && want === i.s && i.state === 'on' && w.d.clean(now) && Math.abs(i.a + this.t - i.start - w.d.time()) < .2)) { this.hold = null; this.cover = 0 } }
    if (i) { const { d } = w, on = top === d, off = i.a + this.t - i.start - d.time(), want = r.line.shot(place, r.n, r.from), x = want === i.s ? i : this.live.find(x => x.s === want && x.r === r);
      if (!this.live.includes(i) || (x?.state === 'on' && x.deck.clean(now)) || Math.abs(off) > (on ? 1.5 : 9) || (!on && now - w.since > 12000)) w.i = null;
      else { d.speed(Math.abs(off) < (d.rate === 1 ? .1 : .04) ? 1 : off > 0 ? (off > .3 ? 2 : 1.25) : off < -.3 ? SLOW : .75); if (on) return;
        if (now >= this.cover && want === i.s && i.state === 'on' && d.clean(now) && Math.abs(off) < .2) { top?.box.classList.remove('on'); this.top = d; d.box.classList.add('on'); return void this.on.shot(i, d) } } }
    look.call(this, r, place, now); if (top && top !== this.top) top.shown = performance.now() };

  // A face that slides in is there at once. While the one before it was still fading, it went on fading under the slide and let the last picture through once more.
  const lay = still; still = (src, dir) => { const s = $('#still'); if (dir) { s.style.transition = 'none'; s.classList.add('on'); s.offsetWidth; s.style.transition = '' } lay(src, dir === 'side' ? 0 : dir) };
}
