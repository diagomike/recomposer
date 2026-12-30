/* What somebody chooses while it plays, in both players, in one line of words: the hit alone, what builds up to it, the full video, or again and again what they have just heard. One of the
   four is always what plays. Nobody knows beforehand which seconds it will be today. So what they repeat comes round for as long as they want it to, both of its ends can be pulled while it does, and
   when they let go it plays on. The heart makes a cut of it. Back and on need no sign: two quick presses at the side of the picture do it. Where all of this happens in the video is the player's business,
   what is meant by it is said here. */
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

  // A hand that takes the line along comes to rest where something begins, when that is near and nothing else is.
  const stops = (t, starts, reach) => { const near = starts.filter(s => Math.abs(s - t) < 2*reach); return near.length === 1 && Math.abs(near[0] - t) < reach ? near[0] : t };

  // ---------- back and on ----------
  // Two quick presses at the left or right side of what one looks at go STEP seconds back or on, and every further one adds as many. A word a little above the hand says how far it is by now. In the
  // middle two of them mean something else, and so does a single one, as soon as it is clear that no second one follows.
  const SIDE = 320, WAIT = 345, MORE = 700; let way = 0, sum = 0, until = 0, sign = null, off;
  // by: so many seconds. box: what the word has to stay in, and x, y where the hand was. say: somebody else says it.
  function went(by, { box, x, y, say }) {
    const d = Math.sign(by), ms = performance.now(); sum = d === way && ms < until ? sum + Math.abs(by) : Math.abs(by); way = d; until = ms + MORE; const text = `${sum < 60 ? sum + ' seconds' : clock(sum)} ${d < 0 ? 'back' : 'on'}`; if (say) return say(text);
    if (!sign) { sign = make('i', 'went'); document.body.append(sign) } sign.textContent = text; const w = sign.offsetWidth/2 + 8, side = Math.min(box.width/3, SIDE)/2; x ??= d < 0 ? box.x + side : box.x + box.width - side; y = y == null ? box.y + box.height/2 : y - 62;
    sign.style.setProperty('--x', limit(x, box.x + w, box.x + box.width - w) + 'px'); sign.style.setProperty('--y', limit(y, box.y + 30, box.y + box.height - 30) + 'px'); sign.classList.add('on'); sign.animate?.([{ transform: `translateX(${d*-14}px)` }, { transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.16, .8, .24, 1)' }); clearTimeout(off); off = setTimeout(() => sign.classList.remove('on'), MORE) }
  // o: box(on) is what the sides belong to, seek(by) goes there, twice(x, y) is two of them in the middle, once(on) a single one, and say(on) can give back who says how far it is. on is what was pressed.
  // It gives back what Press calls for a press, and drop() forgets the one that is still waiting.
  function taps(o) {
    let rest; const tap = (x, y, two, on) => {
      clearTimeout(rest); const box = o.box(on), side = Math.min(box.width/3, SIDE), d = x < box.x + side ? -1 : x > box.x + box.width - side ? 1 : 0; if (d && (two || (d === way && performance.now() < until))) { window.Feel?.tick(); went(d*STEP, { box, x, y, say: o.say?.(on) }); return void o.seek(d*STEP) }
      way = 0; if (two) return void o.twice(x, y); rest = setTimeout(() => o.once(on), WAIT) }; tap.drop = () => clearTimeout(rest); return tap }

  // ---------- on screen ----------
  const WORDS = [['hit', 'Hit', 'Only what hits, 1'], ['lead', 'Build-up', 'With what builds up to it, 2'], ['whole', 'Full video', 'All of it, 3'], ['again', 'Repeat', 'Repeat what you just heard, R']];
  // nav: where the four words stand, and a mark below the one that is lit, which glides along. box: where the strip of what comes round stands. o: zoom(level) plays so much of it, again() starts and ends a
  // round, set(a, b, end) has it begin and end somewhere else, end says which of the two was moved. to(t) plays from there. It gives back lit(which) for the word that is lit, draw(loop) with { a, b, long,
  // kept, least }, or nothing, and at(t) for where it is.
  function on({ nav, box }, o) {
    const strip = make('div', 'tape'), band = make('span', 'hit'), line = make('i', 'now'), mark = make('i', 'mark'), words = WORDS.map(([k, name, says]) => { const b = tell(make('button', k === 'again' ? 'again' : '', name), { title: says, 'aria-pressed': false }); b.dataset.says = name; b.onclick = () => { b.blur(); window.Feel?.tick(); k === 'again' ? o.again() : o.zoom(k) }; return b }), loop = words[3];
    let l = null, view = [0, 1], held = null, which = -1; const x = t => (t - view[0])/(view[1] - view[0])*100; nav.append(...words, mark);
    // of: the same line on the page that comes in behind this one. What is not on screen yet has no width, so it is looked at once more as soon as it has one.
    const lay = m => { const b = words[which]; if (!b) return; m.style.left = b.offsetLeft + 'px'; m.style.width = b.offsetWidth + 'px' };
    function lit(k, of = nav) { const was = which, i = WORDS.findIndex(w => w[0] === k); [...of.children].slice(0, 4).forEach((b, n) => { b.classList.toggle('on', n === i); b.setAttribute('aria-pressed', n === i) }); which = i; lay(of.children[4]); if (of !== nav) which = was; else loop.title = k === 'again' ? 'Let go and play on, R' : WORDS[3][2] }
    if (window.ResizeObserver) new ResizeObserver(() => { mark.style.transition = 'none'; lay(mark); void mark.offsetWidth; mark.style.transition = '' }).observe(nav);
    const pins = [['a', 'Where it begins'], ['b', 'Where it ends']].map(([k, name]) => { const b = tell(make('button', 'grip'), { 'aria-label': name }); b.dataset.end = k; b.says = make('small', k); b.onkeydown = e => { const by = { ArrowLeft: -.2, ArrowRight: .2 }[e.key]; if (!by || !l) return; e.preventDefault(); e.stopPropagation(); put(k, l[k] + by); o.set(l.a, l.b, k) }; return b });
    strip.append(band, line, ...pins, ...pins.map(b => b.says)); strip.hidden = true; box.append(strip); box.addEventListener('contextmenu', e => e.preventDefault());

    // One end goes somewhere, and never past the other one.
    function put(k, t) { const least = l.least ?? 1; l = { ...l, [k]: two(k === 'a' ? limit(t, Math.max(0, l.b - MOST), l.b - least) : limit(t, l.a + least, Math.min(l.long, l.a + MOST))) }; place() }
    // Each of them has its second beside it, on the outer side when there is room for it, and tenths of it while it is held.
    function place() { band.style.left = x(l.a) + '%'; band.style.width = x(l.b) - x(l.a) + '%'; for (const b of pins) { const k = b.dataset.end, t = l[k], p = limit(x(t), 0, 100), text = clock(t) + (held === k ? '.' + Math.floor(t*10 + 1e-6) % 10 : ''); b.style.left = b.says.style.left = p + '%'; if (b.says.textContent !== text) b.says.textContent = text; b.says.classList.toggle('in', k === 'a' ? p < 22 : p > 78) } }
    // The strip shows what lies around it as well, so that there is somewhere to pull to. While a hand is on it, it stays as it is.
    function draw(to) {
      if (held) return; l = to ? { ...to } : null; strip.classList.toggle('struck', !!l?.kept); if (strip.hidden = !l) return;
      const room = limit((l.b - l.a)*.7, 6, 45); view = [Math.max(0, l.a - room), Math.min(l.long, l.b + room)]; place() }
    const at = t => { if (!l) return; const p = x(t); line.hidden = !!held || !(p >= 0 && p <= 100); line.style.left = p.toFixed(2) + '%' };
    // An end goes along with the hand. A press beside the part has the nearer end come there, and one inside of it plays from there.
    strip.onpointerdown = e => {
      if (e.button || !l) return; const r = strip.getBoundingClientRect(), t = e => view[0] + limit((e.clientX - r.x)/r.width, 0, 1)*(view[1] - view[0]), here = t(e), pin = e.target.closest('.grip')?.dataset.end, k = pin ?? (here < l.a ? 'a' : here > l.b ? 'b' : null), was = l; e.preventDefault(); if (!k) return o.to(here);
      const off = pin ? l[k] - here : 0; held = k; strip.setPointerCapture?.(e.pointerId); strip.classList.add('held'); strip.dataset.on = k; put(k, here + off); window.Feel?.tick();
      strip.onpointermove = e => put(k, t(e) + off); const let_ = went => () => { strip.onpointermove = strip.onpointerup = strip.onpointercancel = null; held = null; strip.classList.remove('held'); if (!went) l = was; window.Feel?.land(); went && (l.a !== was.a || l.b !== was.b) ? o.set(l.a, l.b, k) : place() }; strip.onpointerup = let_(true); strip.onpointercancel = let_(false) };
    return { draw, at, lit } }

  return { on, taps, went, stops, heard, past, to, mark, like, clock, STEP };
})();
