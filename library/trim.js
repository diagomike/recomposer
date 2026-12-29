/* One cut under the hand, in both players: where it begins, where its hit begins and where that ends. What stands here is what plays, so every change is heard at once,
   and nothing is kept until somebody says so. Everything else about a cut has its place on the page of its video. */
window.Trim = (() => {
  const { make } = Ways, limit = (x, a, b) => Math.min(b, Math.max(a, x)), copy = ps => ps.map(p => ({ ...p })), two = x => +x.toFixed(2), tell = (b, set) => { for (const k in set) b.setAttribute(k, set[k]); return b };
  const clock = t => { const m = Math.floor(t/60), s = (t - m*60).toFixed(1).padStart(4, '0'); return m > 59 ? `${m/60 | 0}:${String(m % 60).padStart(2, 0)}:${s}` : `${m}:${s}` };
  // A hit is a minute at most, and all of it six. What comes round again and again needs four seconds.
  const HIT = 60, ALL = 360, SONG = 4, LINE = .4, LEAD = 8, sum = ps => ps.reduce((n, p) => n + p.b - p.a, 0), touch = (p, q) => p && q && Math.abs(p.b - q.a) < .3;
  const NAMES = { a: 'Build-up begins', h: 'Hit begins', b: 'Hit ends' }, SUNG = { h: 'Begins', b: 'Ends' };
  let T = null;

  // Moves one end. What touches it goes along, and a build-up that is pushed into its hit is gone.
  function put(ps, end, t, { sung, dur }) {
    const least = sung ? SONG : LINE, last = (dur || 1e6) - .1; let i = ps.findIndex(p => p.hit); const hit = ps[i], before = ps[i - 1], after = ps[i + 1];
    if (end === 'b') { const near = touch(hit, after); hit.b = two(limit(t, hit.a + least, Math.min(sung ? last : hit.a + HIT, near ? after.b - LINE : after ? after.a : last))); if (near) after.a = hit.b }
    else if (end === 'h') { const near = touch(before, hit); hit.a = two(limit(t, Math.max(sung ? 0 : hit.b - HIT, near ? before.a + LINE : before ? before.b : 0), hit.b - least)); if (near) before.b = hit.a }
    else { while (!ps[0].hit && t > ps[0].b - LINE) ps.shift(); const p = ps[0]; if (!p.hit) p.a = two(limit(t, Math.max(0, p.b - (ALL - sum(ps) + p.b - p.a)), p.b - LINE)) }
    return ps }
  const at = (ps, end) => { const h = ps.find(p => p.hit); return end === 'b' ? h.b : end === 'h' ? h.a : ps[0].a };

  // o: title (null where it has no name of its own, and then called says what it is a part of), sung, pieces, dur, struck. now() is the second it is at, hear(pieces, t) plays them from there, over(t) shows a
  // second while a hand moves, save({ pieces, title }) keeps it, shut() is called when it is over, and more() leads to everything else.
  function open(box, o) {
    shut(); const was = JSON.stringify(o.pieces), head = make('div', 'head'), name = o.title == null ? make('b', '', o.called) : tell(make('input'), { 'aria-label': 'Its name', autocomplete: 'off', spellcheck: 'false', maxlength: 80, placeholder: 'Give it a name' }), away = tell(make('button', 'shut', '×'), { 'aria-label': 'Close without keeping it' }), tape = make('div', 'tape'), rows = make('div', 'ends'), foot = make('div', 'foot'), keep = make('button', 'main', 'Keep the change'), hear = make('button', '', 'Hear it'), more = make('button', '', 'All settings'), line = make('i', 'now');
    T = { box, o, ps: copy(o.pieces), on: o.pieces.length > 1 && !o.pieces[0].hit ? 'a' : 'h', view: [0, 1], held: false }; const me = T, says = o.sung ? SUNG : NAMES, ends = () => o.sung ? ['h', 'b'] : ['a', 'h', 'b']; if (o.title != null) name.value = o.title;
    const changed = () => JSON.stringify(T.ps) !== was || (o.title != null && name.value.trim() !== o.title), x = t => (t - T.view[0])/(T.view[1] - T.view[0])*100, lead = () => !T.ps[0].hit;
    // All of it when it fits. A long one shows what lies around the end somebody moves. It stays where it is until that end comes near its edge.
    function look(first) { const on = x(at(T.ps, T.on)); if (!first && on > 9 && on < 91) return; const a = T.ps[0].a, b = T.ps.at(-1).b, long = b - a, wide = limit(long*1.5, 16, 70), c = long*1.25 < 70 ? (a + b)/2 : at(T.ps, T.on) + (T.on === 'b' ? -wide*.2 : wide*.2), from = Math.max(0, c - wide/2); T.view = [from, Math.min(o.dur || 1e6, from + wide)] }
    function draw() {
      tape.replaceChildren(...T.ps.map(p => { const e = make('span', p.hit ? `hit${o.struck ? ' struck' : ''}` : ''); e.style.left = limit(x(p.a), -2, 102) + '%'; e.style.width = limit(x(p.b), -2, 102) - limit(x(p.a), -2, 102) + '%'; return e }), line, ...ends().filter(k => k !== 'a' || lead()).map(k => { const b = tell(make('button', 'grip' + (k === T.on ? ' on' : '')), { 'aria-label': says[k], tabindex: -1 }), at_ = x(at(T.ps, k)); b.dataset.end = k; b.style.left = limit(at_, 0, 100) + '%'; b.hidden = at_ < -1 || at_ > 101; return b }));
      for (const k of ends()) { const r = rows.querySelector(`[data-row=${k}]`), none = k === 'a' && !lead(); r.classList.toggle('on', k === T.on); r.classList.toggle('none', none); r.firstChild.firstChild.textContent = none ? 'No build-up' : says[k]; r.firstChild.lastChild.textContent = none ? '' : clock(at(T.ps, k)); r.children[1].hidden = r.children[2].hidden = none; r.lastChild.hidden = !none }
      keep.disabled = !changed() }
    // Where one hears best what has changed: from the new beginning on, from just before the hit, or the last seconds of it.
    const from = end => { const h = T.ps.find(p => p.hit); return end === 'b' ? Math.max(h.a, h.b - 2.5) : end === 'h' && lead() ? Math.max(T.ps[T.ps.indexOf(h) - 1].a, h.a - 1.5) : at(T.ps, end) }, listen = (end = T.on) => o.hear(copy(T.ps), from(end));
    const move = (end, t) => { T.on = end; put(T.ps, end, t, o); if (end === 'a' && !lead()) T.on = 'h'; look(); draw(); listen() };
    // One press is one step, and it goes on for as long as it is held. It is heard when the hand lets go.
    function step(end, by) { const b = tell(make('button', 'step', by < 0 ? '−' : '+'), { 'aria-label': `${says[end]} a little ${by < 0 ? 'earlier' : 'later'}` }); let t, went = false; const one = () => { T.on = end; put(T.ps, end, at(T.ps, end) + by, o); draw(); navigator.vibrate?.(4) }, let_ = () => { clearTimeout(t); if (went) { went = false; look(); draw(); listen(end) } };
      b.onpointerdown = e => { if (e.button) return; e.preventDefault(); b.setPointerCapture(e.pointerId); went = true; one(); const again = () => { one(); t = setTimeout(again, 80) }; t = setTimeout(again, 380) }; b.onpointerup = b.onpointercancel = let_; b.onclick = e => { if (!e.detail) move(end, at(T.ps, end) + by) }; return b }
    const by = o.sung ? .1 : .2; for (const k of ends()) { const r = make('div', 'end'), b = make('button', 'what'), add = make('button', 'add', 'Add what leads up to it'); r.dataset.row = k; b.append(make('span'), make('time')); b.onclick = () => { if (k === 'a' && !lead()) return add.click(); T.on = k; look(); draw(); listen(k) }; add.onclick = () => { const h = T.ps[0]; if (h.a < 1) return; T.ps.unshift({ a: two(Math.max(0, h.a - LEAD)), b: h.a, hit: false }); T.on = 'a'; look(); draw(); listen('a') }; r.append(b, step(k, -by), step(k, by), add); rows.append(r) }
    // An end goes along with the hand, and the picture shows the second it is at. A press between them plays from there.
    tape.onpointerdown = e => {
      if (e.button) return; const r = tape.getBoundingClientRect(), t = e => T.view[0] + limit((e.clientX - r.x)/r.width, 0, 1)*(T.view[1] - T.view[0]), k = e.target.closest('.grip')?.dataset.end, base = copy(T.ps), off = k ? at(base, k) - t(e) : 0; let last = 0, went = false; e.preventDefault(); if (!k) return o.hear(copy(T.ps), t(e), true); tape.setPointerCapture(e.pointerId); T.on = k; T.held = true; box.classList.add('held'); draw();
      tape.onpointermove = e => { went = true; T.ps = put(copy(base), k, t(e) + off, o); T.on = k === 'a' && !lead() ? 'h' : k; draw(); const ms = performance.now(); if (ms - last > 220) { last = ms; o.over(at(T.ps, T.on)) } };
      tape.onpointerup = tape.onpointercancel = () => { tape.onpointermove = tape.onpointerup = tape.onpointercancel = null; T.held = false; box.classList.remove('held'); look(); draw(); listen() } };
    name.oninput = () => keep.disabled = !changed(); away.onclick = () => shut(); hear.onclick = () => { hear.blur(); o.hear(copy(T.ps), T.ps[0].a) }; more.onclick = () => o.more(); keep.onclick = async () => { keep.disabled = true; keep.textContent = 'Keeping…'; try { await o.save({ pieces: copy(T.ps), title: o.title == null ? undefined : name.value.trim() }); if (T === me) shut(true) } catch { if (T === me) { keep.textContent = 'Keep the change'; draw() } } };
    box.onkeydown = e => { e.stopPropagation(); if (e.key === 'Escape') { e.preventDefault(); shut() } else if (e.key === 'Enter' && !keep.disabled && !e.target.closest('button')) { e.preventDefault(); keep.click() } };
    head.append(name, away); foot.append(keep, hear, more); box.replaceChildren(head, tape, rows, foot); box.hidden = false; look(true); draw(); (function run() { if (T !== me) return; const t = x(o.now()); line.hidden = T.held || !(t >= 0 && t <= 100); line.style.left = t + '%'; requestAnimationFrame(run) })(); o.hear(copy(T.ps), from(T.on)) }

  // One cut where it plays, for both players. x is the cut (v from a talk, s from a song), key and src say which, and so on as above. play(y, t, free) plays y, which is the cut with
  // its ends where they are now, from the second t on. shut(kept, key) is called when it is over: key is there when the change went into a copy of
  // their own, and undone() when they took it back.
  function cut(box, { x, key, src, sung, play, say, undone, ...o }) {
    const called = (x.v ?? x.s).title ?? '', pieces = (x.v?.cuts ?? [{ ...x.s.only[0], hit: true }]).map(({ a, b, hit }) => ({ a, b, hit: !!hit })), bare = { line: null, lines: null, card: null }; let own = null;
    const as = ps => sung ? { s: { ...x.s, only: [{ ...x.s.only[0], a: ps[0].a, b: ps[0].b }] } } : { v: { ...x.v, cuts: ps.map(p => ({ src, ...p })) } };
    const keep = async (ps, title) => { const q = await fetch('/api/trim', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ key, pieces: ps, title }) }).catch(() => null), r = await q?.json().catch(() => null); if (!q?.ok || !r) throw new Error(r?.error ?? 'The connection broke off. Try it once more.'); Object.assign(x, bare); if (sung) x.s = as(ps).s; else { x.v.cuts = as(ps).v.cuts; if (title !== undefined) x.v.title = r.title } return r };
    open(box, { ...o, sung, pieces, called, title: sung ? null : called, hear: (ps, t, free) => play({ ...x, ...bare, ...as(ps) }, t, free), shut: kept => o.shut(kept, own),
      async save({ pieces: ps, title }) { try { const r = await keep(ps, title); own = r.key === key ? null : r.key; say('Kept.', 7000, own ? '' : 'Undo', () => keep(pieces, sung ? undefined : called).then(undone, e => say(e.message, 4000))) } catch (e) { say(e.message, 5000); throw e } } }) }
  function shut(kept) { if (!T) return; const { box, o } = T; T = null; box.hidden = true; box.replaceChildren(); o.shut(!!kept) }
  return { open, cut, shut, put, clock, isOpen: () => !!T } })();
