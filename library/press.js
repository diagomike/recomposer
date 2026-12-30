/* One press, two, or a long one. One on the heart says: this hits. Two put the cut in the collection you used last as well. And whoever keeps holding has all of
   theirs under the hand, goes to one and lets go. A mouse, a pen and a finger do the same. A circle that closes while you hold says that there is more. */
window.Press = (() => {
  const { make } = Ways, LONG = 400, TWICE = 340, NEAR = 12, calm = matchMedia('(prefers-reduced-motion: reduce)'), stop = e => { e.stopImmediatePropagation(); e.preventDefault() }, feel = what => window.Feel?.[what]();
  let P = null, H = null, last = null, mute = 0;      // what is pressed, what came up under it, the press before, and until when a click means nothing

  const end = () => { if (!P) return; clearTimeout(P.timer); P.ring.remove(); P = null };
  // What comes up belongs to this hand until it lets go, also over a player, which would keep the pointer for itself.
  function open() { const p = P; end(); mute = Infinity; feel('hold'); const up = p.o.hold(...p.at, p.on); if (!up) { mute = performance.now() + 700; return } H = { id: p.id, up }; try { p.el.setPointerCapture(p.id) } catch { /* let go already */ } up.move(p.now[0], p.now[1]) }
  // el can be one button, or a whole page of them: what was pressed in it is handed on. o.long: where a shorter while is enough.
  function on(el, o) {
    const ok = e => o.ok?.(e.target) !== false;
    el.addEventListener('pointerdown', e => {
      if (e.button || e.ctrlKey || !e.isPrimary || !ok(e)) return; end(); const at = o.at?.() ?? [e.clientX, e.clientY], ring = make('i', 'hold'); ring.innerHTML = '<svg viewBox="0 0 80 80"><circle cx="40" cy="40" r="37"/></svg>'; ring.style.left = at[0] + 'px'; ring.style.top = at[1] + 'px'; if (o.long) ring.style.setProperty('--long', o.long - 150 + 'ms'); (el.closest('dialog') ?? document.body).append(ring);
      P = { el, o, at, ring, on: e.target, id: e.pointerId, from: [e.clientX, e.clientY], now: [e.clientX, e.clientY], timer: setTimeout(open, o.long ?? LONG) }; o.soon?.(e.target) });
    el.addEventListener('click', e => {
      if (performance.now() < mute) return stop(e); if (!ok(e)) return; const t = performance.now(), two = !!e.detail && last?.el === el && t - last.t < TWICE && Math.hypot(e.clientX - last.x, e.clientY - last.y) < 40;
      if (o.tap(e.clientX, e.clientY, two, e.target) === false) return void (last = null); stop(e); if (e.detail) el.blur?.(); last = two ? null : { el, t, x: e.clientX, y: e.clientY } }, true);
    // The other button of a mouse has everything that can be done with this one. A finger that rests brings no menu of the browser over it.
    el.addEventListener('contextmenu', e => { if (!ok(e)) return; e.preventDefault(); if (e.pointerType !== 'touch' && !H && performance.now() > mute) o.menu?.(e.clientX, e.clientY, e.target) });
    // While something is up, the page stays where it is under the finger.
    el.addEventListener('touchmove', e => { if (H && e.cancelable) e.preventDefault() }, { passive: false }) }
  addEventListener('pointerdown', () => { if (!H) return; H.up.stay(); H = null; mute = 0 }, true);
  addEventListener('pointermove', e => {
    if (H?.id === e.pointerId) return H.up.move(e.clientX, e.clientY); if (P?.id !== e.pointerId) return; P.now = [e.clientX, e.clientY];
    if (Math.hypot(e.clientX - P.from[0], e.clientY - P.from[1]) > NEAR) P.o.pull ? open() : end() }, true);
  const let_ = went => e => { if (H?.id === e.pointerId) { const { up } = H; H = null; mute = performance.now() + 350; went ? up.drop() : up.stay() } else if (P?.id === e.pointerId) end() };
  addEventListener('pointerup', let_(true), true); addEventListener('pointercancel', let_(false), true); addEventListener('blur', end);
  addEventListener('dragstart', e => { if (P || H) e.preventDefault() }, true);
  // A finger that goes to a collection does not swipe to the next cut.
  for (const w of ['touchstart', 'touchend']) addEventListener(w, e => { if (H || performance.now() < mute) e.stopImmediatePropagation() }, { capture: true, passive: true });

  // ---------- the heart ----------
  // Where they pressed the picture it comes up, beats and flies off. The one that stays is the button.
  function love(x, y) { if (calm.matches) return; const h = make('i', 'love'); h.style.left = x + 'px'; h.style.top = y + 'px'; h.style.setProperty('--tilt', (Math.random()*30 - 15).toFixed(1) + 'deg'); document.body.append(h); setTimeout(() => h.remove(), 1000) }
  function beat(b, lit) { clearTimeout(b.beats); b.classList.remove('just'); if (!lit) return; void b.offsetWidth; b.classList.add('just'); b.beats = setTimeout(() => b.classList.remove('just'), 700); feel('beat') }
  const middle = b => { const r = b.getBoundingClientRect(); return [r.x + r.width/2, r.y + r.height/2] }, spot = (x, y) => ({ getBoundingClientRect: () => new DOMRect(x, y, 0, 0) });      // a sheet can stand at the hand as at a button
  return { on, love, beat, middle, spot };
})();
