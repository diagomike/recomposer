/* Every cut opens at its second and ends at its second. The player's own files stay exactly as they were.
   YouTube takes a moment to begin, and word of it comes later still when the computer has a lot to do. So the first sound of a line starts early, unseen and
   silent. The clock goes along with it from before zero, and you hear it from the very second it was cut at. */
{
  const UP = .7, AFTER = .3, HEARD = .05, PATIENCE = 8000, its = Mixer.prototype, { play, tick, place, stretch, early: soon } = its, most = kind => kind === 'bed' ? .5 : RUN + 1.2;      // a second longer than YouTube's title stays, for a line that is not the quickest
  // How early the first one starts: a is its second in the video, start the second in the line.
  const early = (kind, a, start) => Math.max(0, Math.min(kind === 'bed' ? .5 : UP, a) - start);

  its.play = function (...how) { play.apply(this, how); const i = this.live.find(i => i.s.kind !== 'see'); this.t = this.zero = i ? -early(i.s.kind, i.a, i.start) : 0; this.first = this.zero ? i : null; this.back = this.again = 0; this.since = this.over = null; stand(this) };
  // What comes after the first one starts to run when the clock does. While that one is still loading, it would only run away.
  its.lead = function (i) { return i.s.now ? 0 : Math.min(most(i.s.kind), i.a, Math.max(0, i.start - (this.zero ?? 0) - (this.zero && i !== this.first && !i.r.n ? AFTER : 0))) };
  // Of a short cut that goes round and round, no more rounds are made ready than there is room for.
  its.early = function () { const r = this.rounds.at(-1); return Math.min(soon.call(this), r ? Math.max(0, 3*(r.to - r.from) - RUN) : 1e9) };
  // Just before a song by itself is over, the next round has to be in its place already, with its first seconds loaded. If it is not, the song does not play on
  // past its end: it goes back in the player it is in, which has all of it.
  const there = (i, t) => { const { deck: d } = i, y = d?.yt; return i.state === 'run' && d.state() === 1 && Math.abs(i.a + t - i.start - d.time()) < .6 && (y.getVideoLoadedFraction?.() ?? 1)*(y.getDuration?.() || 1e6) > i.a + Math.min(2, i.end - i.start - .5) };
  its.stretch = function (dt) {
    const x = this.line.item; if (!x || x.v || x.take) return stretch.call(this, dt); const now = performance.now(), on = this.live.find(i => i.state === 'on' && this.t > i.end - .2), next = on && this.live.find(i => i.r.n === on.r.n + 1);
    if (!next || next.state === 'on' || !this.over && there(next, this.t)) return void (this.over = null); this.over ??= now; this.sink = clamp(1 - (now - this.over)/140, 0, 1); if (this.sink) return;
    const { deck } = on, spare = next.deck; if (spare) { spare.rest(); spare.primed = 1 } this.live = this.live.filter(i => i !== on); Object.assign(next, { deck, state: 'run' }); deck.for = next; deck.quiet(); deck.mode = 'running'; deck.sought = 0; deck.seek(next.a); this.cover = now + 1500; this.over = null; if (this.top === deck) { deck.box.classList.remove('on'); this.top = null; this.on.shot(null, null); still(face(now())) } };
  its.ebb = function () { return this.over ? this.sink : 1 };
  its.place = function () { return Math.max(this.now()?.from ?? 0, place.call(this)) };
  its.tick = function () {
    const i = this.first, now = performance.now();
    if (i && this.started && this.playing && this.t < 0) { this.since ??= now;
      if (now - this.since < PATIENCE) { let t = this.t; const d = i.deck;
        if (i.state === 'run' && d.state() === 1 && now > this.back) { t = i.start + d.time() - i.a + HEARD;
          // It was past its second when word of it came. It is loaded now, so it goes back and comes once more.
          if (t > .12 && this.again++ < 2) { d.sought = 0; d.seek(i.a - i.start + this.zero); this.back = now + 350; t = this.t } }
        this.t = Math.max(this.zero, t) - Math.min(1.5, (now - this.last)/1000) } }
    tick.call(this); walk(this, now) };
  // Everything in a line that is played from here: a is the second it begins at in its video, start the second from now.
  const begins = (line, from) => line.spans.filter(s => s.to > from + .05 && s.at < from + 40).sort((x, y) => x.at - y.at).map(s => { let cut = Math.max(0, from - s.at); if (s.kind === 'voice' && cut > .3 && from < line.hit) cut = Math.max(cut, line.hit - .06 - s.at); return { s, a: s.a + cut, start: s.at + cut - from, len: s.to - s.at - cut } }).filter(x => x.len > .05);
  // Made ready beforehand, a video stands where it will start from.
  its.cues = function (line, from) {
    const all = begins(line, from), one = all.find(x => x.s.kind !== 'see'), up = one ? early(one.s.kind, one.a, one.start) : 0;
    return all.map(x => ({ src: x.s.src, kind: x.s.kind, at: x.a - Math.min(most(x.s.kind), x.a, Math.max(0, x.start + up - (up && x !== one ? AFTER : 0))), t: x.s.at })) };

  // More players come once the first sound is there. Every new one keeps the others waiting for a moment.
  more = () => { S.more ??= setInterval(() => { const inside = $('#door').matches('.gone'); if (inside && M.t < 1 && performance.now() - (M.asked ?? 0) < 12000) return; if (M.decks.length >= (inside ? 12 : 5)) return inside && clearInterval(S.more); M.grow(M.decks.length + 1); if (!inside) ahead(true) }, 700) };

  // What a picture looks like and how large it is gets settled while it is still unseen, and it is made small again when it is out of sight. Done in full view it is a flicker.
  const { run, rest, size } = Deck.prototype, { look, prime } = its;
  Deck.prototype.run = function () { this.box.dataset.kind = this.kind; run.call(this); if (this.kind !== 'bed' && Deck.pace()) { clearTimeout(this.later); this.later = setTimeout(() => ['running', 'live'].includes(this.mode) && size.call(this, 2), 2200) } };
  Deck.prototype.rest = function () { if (this.box.classList.contains('on')) this.shown = performance.now(); rest.call(this) };
  Deck.prototype.size = function (n) { clearTimeout(this.later); const left = (this.shown ?? -1e9) + 700 - performance.now(); if (n < 2 && left > 0) this.later = setTimeout(() => size.call(this, n), left); else size.call(this, n) };

  // The picture comes with the first words. YouTube writes its title over a video for four seconds after every start and every jump, but not while it simply
  // runs on. So the cut you are likely to go to next runs already: unseen, silent and at a quarter of its pace, up to the second it begins at, again and again.
  // When you go there it falls into step with the sound and stands in for the picture until that one is clear too. A slow line has no room for it.
  const SLOW = .25, BACK = { voice: 6, song: 4 }, loading = d => ['parking', 'waiting'].includes(d.mode), opens = (line, from) => { const all = begins(line, from); for (let t = from; t < from + 8; t += .1) { const s = line.shot(t, 0, from), x = all.find(x => x.s === s); if (x) return s.kind in BACK ? x : null } };      // what is seen first
  its.prime = function (list) { prime.call(this, list); const to = list.find(([l]) => l.item && l.item !== this.line?.item); this.likely = to && opens(...to) };
  function walk(m, now) {
    const to = m.likely, full = m.decks.some(d => (d.for || (d.primed && d.primed < 4)) && loading(d)); let w = m.twin;
    if (!w) { if (!to || full || S.mode !== 'flow' || !Deck.pace()) return; w = m.twin = { d: new Deck(m.host, () => {}), src: null, a: 0, i: null } }
    const { d } = w, s = d.state(), from = x => Math.max(0, x - BACK[d.kind]); if (!d.yt?.loadVideoById) return;
    if (document.hidden || !(w.i ? m.playing : to && S.mode === 'flow' && Deck.pace() && (m.playing || !m.line))) { if (s === 1 && !w.rests) { w.rests = true; d.yt.pauseVideo() } return }
    if (w.rests) { w.rests = false; d.go() } if (w.i) return;
    if (w.src !== to.s.src || Math.abs(w.a - to.a) > .05) {
      if (full || to.a < 2 || d.box.classList.contains('on') || now - (d.shown ?? -1e9) < 700) return; const open = w.src === to.s.src && d.mode === 'twin';
      Object.assign(w, { src: to.s.src, a: to.a }); d.src = w.src; d.kind = d.box.dataset.kind = to.s.kind; d.quiet(); d.speed(1); d.sought = 0; if (open) return void d.seek(from(w.a)); d.mode = 'twin'; d.clear = Infinity; d.size(Deck.pace()); return void d.yt.loadVideoById({ videoId: w.src, startSeconds: from(w.a) }) }
    if (s !== 1) return; if (d.clear === Infinity) d.clear = now + Deck.notice(d.src)*1000; d.speed(SLOW); const at = d.time(); if (at > w.a - .3 || at < from(w.a) - 2) d.seek(from(w.a)) }
  function stand(m) { const w = m.twin, r = m.rounds[0], x = w && r && opens(r.line, r.from), i = x && m.live.find(i => i.s === x.s); if (w) Object.assign(w, { i: i && w.d.mode === 'twin' && w.src === i.s.src && Math.abs(w.a - i.a) < .05 ? i : null, since: performance.now() }) }
  its.look = function (r, place, now) {
    const { top } = this, w = this.twin, i = w?.i;
    if (i) { const { d } = w, on = top === d, off = i.a + this.t - i.start - d.time(), want = r.line.shot(place, r.n, r.from), x = want === i.s ? i : this.live.find(x => x.s === want && x.r === r);
      if (!this.live.includes(i) || (x?.state === 'on' && x.deck.clean(now)) || Math.abs(off) > (on ? 1.5 : 9) || (!on && now - w.since > 12000)) w.i = null;
      else { d.speed(Math.abs(off) < (d.rate === 1 ? .1 : .04) ? 1 : off > 0 ? (off > .3 ? 2 : 1.25) : off < -.3 ? SLOW : .75); if (on) return;
        if (now >= this.cover && want === i.s && i.state === 'on' && d.clean(now) && Math.abs(off) < .2) { top?.box.classList.remove('on'); this.top = d; d.box.classList.add('on'); return void this.on.shot(i, d) } } }
    look.call(this, r, place, now); if (top && top !== this.top) top.shown = performance.now() };

  // A face that slides in is there at once. While the one before it was still fading, it went on fading under the slide and let the last picture through once more.
  const lay = still; still = (src, dir) => { const s = $('#still'); if (dir) { s.style.transition = 'none'; s.classList.add('on'); s.offsetWidth; s.style.transition = '' } lay(src, dir === 'side' ? 0 : dir) };

  // A song by itself is over where you ended it. What is left of it goes in half a second, under its own beginning. When somebody takes their time to
  // get to the point, their face stays: the film of the song would lie over it for minutes.
  const scored = score, SOON = { tail: .7, fade: .5 }, LONG = 30;
  score = (v, on, mix) => { const l = scored(v, on, mix); if (!v) { const { gain } = l; l.gain = (...x) => gain(...x)*M.ebb(); Object.assign(l.spans[0], SOON); return l } const talk = l.spans.filter(s => s.kind === 'voice');
    if (l.own && !v.see && l.hit - talk[0].at > LONG) l.shots = [{ at: 0, s: 'tail' }, ...talk.map(s => ({ at: s.at - .1, s })), l.shots.at(-1)]; return l };
}
