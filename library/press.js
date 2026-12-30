/* One press, two, or a long one, and how far a finger has to go. One on the heart says: this hits. Two on the picture say the same. A long one brings up what can be
   done with something, or where to put it, and that stays until somebody presses one of it. Nothing is chosen by sliding a finger. All that comes up by holding is
   there by a press as well, so nobody has to know about it. */
window.Press = (() => {
  const { make } = Ways, LONG = 400, RESTS = 480, TWICE = 340, NEAR = 12, calm = matchMedia('(prefers-reduced-motion: reduce)'), narrow = matchMedia('(max-width: 700px)'), stop = e => { e.stopImmediatePropagation(); e.preventDefault() }, feel = what => window.Feel?.[what]();
  let P = null, H = null, last = null, mute = 0;      // what is pressed, what came up under it, the press before, and until when a click means nothing

  const end = () => { if (!P) return; clearTimeout(P.timer); P.ring?.remove(); P = null };
  // What comes up belongs to this hand until it lets go, also over a player, which would keep the pointer for itself. A mouse goes to one of it with the button down and
  // lets go there, as in any menu. For a finger it only comes up.
  function open() { const p = P; end(); mute = Infinity; feel('hold'); const up = p.o.hold(...p.at, p.on) || {}, stay = () => up.stay?.(); H = { id: p.id, up: p.finger || !up.move ? { move() {}, drop: stay, stay } : up }; try { p.el.setPointerCapture(p.id) } catch { /* let go already */ } H.up.move(p.now[0], p.now[1]) }
  // el can be one button, or a whole page of them: what was pressed in it is handed on. o.bare: no circle that closes while somebody holds, where a finger often rests.
  function on(el, o) {
    const ok = e => o.ok?.(e.target) !== false;
    el.addEventListener('pointerdown', e => {
      if (e.button || e.ctrlKey || !e.isPrimary || !ok(e)) return; end(); const at = o.at?.() ?? [e.clientX, e.clientY], finger = e.pointerType === 'touch', ring = o.bare ? null : make('i', 'hold'); if (ring) { ring.innerHTML = '<svg viewBox="0 0 80 80"><circle cx="40" cy="40" r="37"/></svg>'; ring.style.left = at[0] + 'px'; ring.style.top = at[1] + 'px'; if (finger) ring.style.setProperty('--long', RESTS - 150 + 'ms'); (el.closest('dialog') ?? document.body).append(ring) }
      P = { el, o, at, ring, finger, on: e.target, id: e.pointerId, from: [e.clientX, e.clientY], now: [e.clientX, e.clientY], timer: setTimeout(open, finger ? RESTS : LONG) } });
    el.addEventListener('click', e => {
      if (performance.now() < mute) return stop(e); if (!ok(e)) return; const t = performance.now(), two = !!e.detail && last?.el === el && t - last.t < TWICE && Math.hypot(e.clientX - last.x, e.clientY - last.y) < 40;
      if (o.tap(e.clientX, e.clientY, two, e.target) === false) return void (last = null); stop(e); if (e.detail) el.blur?.(); last = two ? null : { el, t, x: e.clientX, y: e.clientY } }, true);
    // The other button of a mouse has everything that can be done with this one. A finger that rests brings no menu of the browser over it.
    el.addEventListener('contextmenu', e => { if (!ok(e)) return; e.preventDefault(); if (e.pointerType !== 'touch' && !H && performance.now() > mute) o.menu?.(e.clientX, e.clientY, e.target) }) }
  addEventListener('pointerdown', () => { if (!H) return; H.up.stay(); H = null; mute = 0 }, true);
  addEventListener('pointermove', e => { if (H?.id === e.pointerId) return H.up.move(e.clientX, e.clientY); if (P?.id !== e.pointerId) return; P.now = [e.clientX, e.clientY]; if (Math.hypot(e.clientX - P.from[0], e.clientY - P.from[1]) > NEAR) end() }, true);
  const let_ = went => e => { if (H?.id === e.pointerId) { const { up } = H; H = null; mute = performance.now() + 350; went ? up.drop() : up.stay() } else if (P?.id === e.pointerId) end() };
  addEventListener('pointerup', let_(true), true); addEventListener('pointercancel', let_(false), true); addEventListener('blur', end);
  // Letting go is no press, wherever the hand is then. What has just come up under it would take it for one, and be gone again.
  addEventListener('click', e => { if (e.isTrusted && performance.now() < mute) stop(e) }, true);
  addEventListener('dragstart', e => { if (P || H) e.preventDefault() }, true);
  // A finger that held something does not swipe to the next one as well.
  for (const w of ['touchstart', 'touchend']) addEventListener(w, e => { if (H || performance.now() < mute) e.stopImmediatePropagation() }, { capture: true, passive: true });

  // ---------- how far a finger has to go ----------
  // How fast it is, in pixels a thousandth of a second: over the last tenth of a second, and nothing once it rests.
  function pace() { const all = []; return { at(v) { const t = performance.now(); all.push([t, v]); while (all.length > 2 && t - all[0][0] > 100) all.shift() }, speed() { const [a] = all, b = all.at(-1); return !b || performance.now() - b[0] > 80 || b[0] - a[0] < 1 ? 0 : (b[1] - a[1])/(b[0] - a[0]) } } }
  // Whether what went along with it goes on when it lets go. by: how far it went. size: how far it is to the next one. A fifth of that is enough, and less when it was still on
  // the move. Whoever goes back with it stays where they are.
  const goes = (by, speed, size) => { const on = speed*Math.sign(by); return on > -.25 && (Math.abs(by) > size/5 || (on > .3 && Math.abs(by) > 12)) };
  // A sheet from below goes along with the finger that pulls it down, and is gone when that went far enough. What lies in it is moved first.
  function pull(d, shut = () => d.close(), ok = () => narrow.matches) {
    let at = null, by = 0, way = false, p; const let_ = () => { if (!at) return; const off = way && goes(by, p.speed(), 400), from = `0 ${by}px`; at = null; d.style.translate = ''; if (!by) return; if (calm.matches) return off && shut(); if (!off) return void d.animate([{ translate: from }, { translate: '0 0' }], { duration: 220, easing: 'cubic-bezier(.16, .8, .24, 1)' }); const a = d.animate([{ translate: from }, { translate: `0 ${d.offsetHeight + 40}px` }], { duration: 170, easing: 'ease-in', fill: 'forwards' }); setTimeout(() => { shut(true); a.cancel() }, 170) };
    d.addEventListener('touchstart', e => { let free = e.touches.length === 1 && ok() && !e.target.closest('.field, .tape, input, textarea'); for (let n = e.target; free && n && n !== d.parentNode; n = n.parentNode) if (n.scrollTop > 0) free = false; at = free ? [e.touches[0].clientX, e.touches[0].clientY] : null; by = 0; way = false; p = pace() }, { passive: true });
    d.addEventListener('touchmove', e => { if (!at) return; const { clientX: x, clientY: y } = e.touches[0]; if (!way) { if (Math.hypot(x - at[0], y - at[1]) < 8) return; if (y - at[1] < Math.abs(x - at[0])) return void (at = null); way = true; at[1] = y } by = Math.max(0, y - at[1]); p.at(by); d.style.translate = `0 ${by}px` }, { passive: true });
    d.addEventListener('touchend', let_, { passive: true }); d.addEventListener('touchcancel', let_, { passive: true }) }

  // ---------- the heart ----------
  // Where they pressed the picture it comes up, beats and flies off. The one that stays is the button.
  function love(x, y) { if (calm.matches) return; const h = make('i', 'love'); h.style.left = x + 'px'; h.style.top = y + 'px'; h.style.setProperty('--tilt', (Math.random()*30 - 15).toFixed(1) + 'deg'); document.body.append(h); setTimeout(() => h.remove(), 1000) }
  function beat(b, lit) { clearTimeout(b.beats); b.classList.remove('just'); if (!lit) return; void b.offsetWidth; b.classList.add('just'); b.beats = setTimeout(() => b.classList.remove('just'), 700); feel('beat') }
  const middle = b => { const r = b.getBoundingClientRect(); return [r.x + r.width/2, r.y + r.height/2] }, spot = (x, y) => ({ getBoundingClientRect: () => new DOMRect(x, y, 0, 0) });      // a sheet can stand at the hand as at a button
  return { on, pull, pace, goes, love, beat, middle, spot };
})();
