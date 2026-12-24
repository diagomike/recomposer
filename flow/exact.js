/* Every cut opens at its second and ends at its second. The player's own files stay exactly as they were.
   YouTube takes a moment to begin, and word of it comes later still when the computer has a lot to do. So the first sound of a line starts early, unseen and
   silent. The clock goes along with it from before zero, and you hear it from the very second it was cut at. */
{
  const UP = .7, AFTER = .3, HEARD = .05, PATIENCE = 8000, its = Mixer.prototype, { play, tick, place, stretch, early: soon } = its, most = kind => kind === 'bed' ? .5 : RUN;
  // How early the first one starts: a is its second in the video, start the second in the line.
  const early = (kind, a, start) => Math.max(0, Math.min(kind === 'bed' ? .5 : UP, a) - start);

  its.play = function (...how) { play.apply(this, how); const i = this.live.find(i => i.s.kind !== 'see'); this.t = this.zero = i ? -early(i.s.kind, i.a, i.start) : 0; this.first = this.zero ? i : null; this.back = this.again = 0; this.since = this.over = null };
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
    const { deck } = on, spare = next.deck; if (spare) { spare.rest(); spare.primed = 1 } this.live = this.live.filter(i => i !== on); Object.assign(next, { deck, state: 'run' }); deck.for = next; deck.quiet(); deck.mode = 'running'; deck.sought = 0; deck.seek(next.a); this.cover = now + 1500; this.over = null };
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
    tick.call(this) };
  // Made ready beforehand, a video stands where it will start from.
  its.cues = function (line, from) {
    const all = line.spans.filter(s => s.to > from + .05 && s.at < from + 40).sort((x, y) => x.at - y.at).map(s => { let cut = Math.max(0, from - s.at); if (s.kind === 'voice' && cut > .3 && from < line.hit) cut = Math.max(cut, line.hit - .06 - s.at); return { s, a: s.a + cut, start: s.at + cut - from } }), one = all.find(x => x.s.kind !== 'see'), up = one ? early(one.s.kind, one.a, one.start) : 0;
    return all.map(x => ({ src: x.s.src, kind: x.s.kind, at: x.a - Math.min(most(x.s.kind), x.a, Math.max(0, x.start + up - (up && x !== one ? AFTER : 0))), t: x.s.at })) };

  // More players come once the first sound is there. Every new one keeps the others waiting for a moment.
  more = () => { S.more ??= setInterval(() => { const inside = $('#door').matches('.gone'); if (inside && M.t < 1 && performance.now() - (M.asked ?? 0) < 12000) return; if (M.decks.length >= (inside ? 12 : 5)) return inside && clearInterval(S.more); M.grow(M.decks.length + 1); if (!inside) ahead(true) }, 700) };

  // A song by itself is over where you ended it. What is left of it goes in half a second, under its own beginning. When somebody takes their time to
  // get to the point, their face stays: the film of the song would lie over it for minutes.
  const scored = score, SOON = { tail: .7, fade: .5 }, LONG = 30;
  score = (v, on, mix) => { const l = scored(v, on, mix); if (!v) { const { gain } = l; l.gain = (...x) => gain(...x)*M.ebb(); Object.assign(l.spans[0], SOON); return l } const talk = l.spans.filter(s => s.kind === 'voice');
    if (l.own && !v.see && l.hit - talk[0].at > LONG) l.shots = [{ at: 0, s: 'tail' }, ...talk.map(s => ({ at: s.at - .1, s })), l.shots.at(-1)]; return l };
}
