/* What somebody has under the hand while it plays, in both players: a little back, a little on, and between them the sign that says "again". Nobody knows beforehand which
   seconds it will be today. So what they have just heard comes round for as long as they want it to, both of its ends can be pulled while it does, and when they let go it
   plays on. The heart makes a cut of it. Where all of this happens in the video is the player's business, what is meant by it is said here. */
window.Loop = (() => {
  const { make } = Ways, limit = (x, a, b) => Math.min(b, Math.max(a, x)), two = x => +x.toFixed(2), tell = (b, set) => { for (const k in set) b.setAttribute(k, set[k]); return b };
  const clock = t => [t/3600 | 0, (t/60 | 0) % 60, t % 60 | 0].map((n, i) => String(n).padStart(i ? 2 : 1, 0)).join(':').replace(/^0:0?/, '');
  // One press goes STEP seconds. HEARD is what somebody means by "just now", and nothing shorter than LEAST comes round. A beginning that is known counts when it was a moment ago
  // (NEAR), and the second they went back to a while longer (FAR). MOST is all that a cut can have.
  const STEP = 5, HEARD = 12, LEAST = 4, NEAR = 24, FAR = 60, MOST = 360;

  // ---------- what is meant ----------
  // Which seconds somebody means who says "again" at t. When they have gone back lately it is from there: to where they are now, or to where they had been when they say it at once.
  // Otherwise it is from the last thing that began a moment ago, and where nothing did, the last twelve seconds. A cut that has only just begun is meant as a whole. What went round
  // before comes back as it was, as long as they are still in it.
  // mark: { t: where they went back to, was: where they had been, sure: they said that it begins there, loop: that is what went round }, starts: seconds where something begins,
  // cut: [a, b] of what plays, when that is one piece
  function heard({ t, mark, starts = [], cut, long = 1e6 }) {
    if (mark?.loop && t > mark.t - .5 && t < mark.was + 1) return [mark.t, mark.was];
    if (mark && !mark.loop && t > mark.t - .5) {
      const on = t - mark.t, back = mark.was - mark.t; if (on >= LEAST && on <= (mark.sure ? MOST : FAR)) return [two(mark.t), two(t)]; if (on < LEAST && (mark.sure || back > FAR)) return [two(mark.t), two(Math.min(long, mark.t + HEARD))];
      if (on < LEAST && (back >= LEAST || !(cut && mark.t - cut[0] < .5))) { const a = Math.max(0, Math.min(mark.t, mark.was - LEAST)); return [two(a), two(Math.max(mark.was, a + LEAST))] } }
    if (cut && t - cut[0] < LEAST) return cut; const from = Math.max(-1, ...starts.filter(s => t - s >= LEAST && t - s <= NEAR)); return from >= 0 ? [two(from), two(t)] : [two(Math.max(0, t - HEARD)), two(Math.min(long, Math.max(t, LEAST)))] }
  // Somebody goes to t while a part comes round. Beyond one of its ends that end goes along, and after the last one there is a little more to hear.
  function past({ a, b }, t, long = 1e6) { const to = limit(t, 0, long - 1); if (to < a) return { a: two(to), b: two(Math.min(b, to + MOST)), t: to }; if (to <= b - .6) return { a, b, t: to }; const end = Math.min(long, Math.max(b, to + STEP)); return { a: two(Math.max(a, end - MOST)), b: two(end), t: to } }
  // Where so many seconds back or on lead from t. Whoever goes back over the beginning (a) of what plays stops there first, because "once more from the start" is what is meant most often, and the next
  // step leads out of it. Right after it has begun (rest) there is nothing to stop for.
  const to = (t, by, a, rest = 1) => by < 0 && t + by < a && t - a > rest ? a : t + by;
  // Where they went back to is remembered, because "again" begins there. Several steps in a row are one. Whoever skips something means nothing by it.
  const mark = (old, src, from, to, now) => { const was = old?.src === src && now - old.at < 1600 ? old.was : from; return to < was - 1 ? { src, t: Math.max(0, to), was, at: now } : null };

  // What comes round is often a cut that is there already. Then the heart means that one, and no second one is made of it.
  const like = (parts, { a, b }) => parts?.find(p => Math.abs(p.b - b) < .35 && [p.a, p.from ?? p.a].some(s => Math.abs(s - a) < .35)) ?? null;

  // ---------- on screen ----------
  const ROUND = '<path d="M20 8a13 13 0 1 1-11.3 6.5M24.3 3.6 19.7 8.1l4.6 4.6"/>', AGAIN = '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M27.5 5.5 33 11l-5.5 5.5M7 19.5V18a7 7 0 0 1 7-7h18.5M12.5 34.5 7 29l5.5-5.5M33 20.5V22a7 7 0 0 1-7 7H7.5"/></svg>';
  // o: seek(by) goes that many seconds, again() starts and ends it, set(a, b, end) has it begin and end somewhere else, end says which of the two was moved. to(t) plays from there.
  // It gives back draw(loop) with { a, b, long, kept, least }, or nothing, and at(t) for where it is.
  function on(box, o) {
    const strip = make('div', 'tape'), band = make('span', 'hit'), line = make('i', 'now'), does = make('div', 'does'), loop = make('button', 'again'), called = on => tell(loop, { 'aria-label': 'Repeat what you just heard', 'aria-pressed': on, title: on ? 'Let go and play on, R' : 'Repeat what you just heard, R' });
    let l = null, view = [0, 1], held = null; const x = t => (t - view[0])/(view[1] - view[0])*100, quiet = b => { b.blur(); window.Feel?.tick() };
    // Five seconds. Quick ones add up, and the number says how far it is by now. Whoever keeps it down goes on and on, and faster the longer it takes: five minutes are there in three seconds.
    function step(d) {
      const b = tell(make('button', d < 0 ? 'back' : 'forth'), { 'aria-label': `${STEP} seconds ${d < 0 ? 'back' : 'on'}`, title: `${STEP} seconds ${d < 0 ? 'back, J' : 'on, L'}` }); b.innerHTML = `<svg viewBox="0 0 40 40" aria-hidden="true"><g>${ROUND}</g><text x="20" y="25.6">${STEP}</text></svg>`; const n = b.querySelector('text'); let sum = 0, went = 0, rest, timer, from;
      const far = t => { n.textContent = t < 100 ? t : clock(t); n.classList.toggle('long', t >= 100) }, go = by => { far(sum += by); b.querySelector('g').animate?.([{ rotate: `${d*28}deg` }, { rotate: '0deg' }], { duration: 340, easing: 'cubic-bezier(.2, .8, .2, 1)' }); clearTimeout(rest); rest = setTimeout(() => far((sum = 0) || STEP), 1300); quiet(b); o.seek(d*by) };
      const off = () => clearInterval(timer), more = () => go(++went > 18 ? 60 : went > 12 ? 30 : went > 6 ? 15 : STEP);
      b.onpointerdown = e => { if (e.button) return; went = 0; from = [e.clientX, e.clientY]; off(); timer = setTimeout(() => { more(); timer = setInterval(more, 170) }, 420) }; b.onpointermove = e => { if (from && Math.hypot(e.clientX - from[0], e.clientY - from[1]) > 14) off() };
      for (const w of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(w, off); b.onclick = () => { off(); if (!went) go(STEP); went = 0 }; return b }
    loop.innerHTML = AGAIN; called(false); loop.onclick = () => { quiet(loop); o.again() };
    const pins = [['a', 'Where it begins'], ['b', 'Where it ends']].map(([k, name]) => { const b = tell(make('button', 'grip'), { 'aria-label': name }); b.dataset.end = k; b.says = make('small', k); b.onkeydown = e => { const by = { ArrowLeft: -.2, ArrowRight: .2 }[e.key]; if (!by || !l) return; e.preventDefault(); e.stopPropagation(); put(k, l[k] + by); o.set(l.a, l.b, k) }; return b });
    does.append(step(-1), loop, step(1)); strip.append(band, line, ...pins, ...pins.map(b => b.says)); strip.hidden = true; box.append(strip, does); box.addEventListener('contextmenu', e => e.preventDefault());

    // One end goes somewhere, and never past the other one.
    function put(k, t) { const least = l.least ?? 1; l = { ...l, [k]: two(k === 'a' ? limit(t, Math.max(0, l.b - MOST), l.b - least) : limit(t, l.a + least, Math.min(l.long, l.a + MOST))) }; place() }
    // Each of them has its second beside it, on the outer side when there is room for it, and tenths of it while it is held.
    function place() { band.style.left = x(l.a) + '%'; band.style.width = x(l.b) - x(l.a) + '%'; for (const b of pins) { const k = b.dataset.end, t = l[k], p = limit(x(t), 0, 100), text = clock(t) + (held === k ? '.' + Math.floor(t*10 + 1e-6) % 10 : ''); b.style.left = b.says.style.left = p + '%'; if (b.says.textContent !== text) b.says.textContent = text; b.says.classList.toggle('in', k === 'a' ? p < 22 : p > 78) } }
    // The strip shows what lies around it as well, so that there is somewhere to pull to. While a hand is on it, it stays as it is.
    function draw(to) {
      if (held) return; l = to ? { ...to } : null; if (loop.getAttribute('aria-pressed') !== String(!!l)) called(!!l); strip.classList.toggle('struck', !!l?.kept); if (strip.hidden = !l) return;
      const room = limit((l.b - l.a)*.7, 6, 45); view = [Math.max(0, l.a - room), Math.min(l.long, l.b + room)]; place() }
    const at = t => { if (!l) return; const p = x(t); line.hidden = !!held || !(p >= 0 && p <= 100); line.style.left = p.toFixed(2) + '%' };
    // An end goes along with the hand. A press beside the part has the nearer end come there, and one inside of it plays from there.
    strip.onpointerdown = e => {
      if (e.button || !l) return; const r = strip.getBoundingClientRect(), t = e => view[0] + limit((e.clientX - r.x)/r.width, 0, 1)*(view[1] - view[0]), here = t(e), pin = e.target.closest('.grip')?.dataset.end, k = pin ?? (here < l.a ? 'a' : here > l.b ? 'b' : null), was = l; e.preventDefault(); if (!k) return o.to(here);
      const off = pin ? l[k] - here : 0; held = k; strip.setPointerCapture?.(e.pointerId); strip.classList.add('held'); strip.dataset.on = k; put(k, here + off); window.Feel?.tick();
      strip.onpointermove = e => put(k, t(e) + off); const let_ = went => () => { strip.onpointermove = strip.onpointerup = strip.onpointercancel = null; held = null; strip.classList.remove('held'); if (!went) l = was; window.Feel?.land(); went && (l.a !== was.a || l.b !== was.b) ? o.set(l.a, l.b, k) : place() }; strip.onpointerup = let_(true); strip.onpointercancel = let_(false) };
    return { draw, at } }

  return { on, heard, past, to, mark, like, clock, STEP };
})();
