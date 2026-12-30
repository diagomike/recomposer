/* Everything there is besides what plays, on a phone: rows of pictures below it. A row goes sideways under the finger and comes to rest at a picture, all the rows go up
   and down, and a tap plays. Nothing has to be held for it, and nothing has to be steered. */
window.Rows = (() => {
  const { make, still } = Ways, calm = matchMedia('(prefers-reduced-motion: reduce)'), EDGE = 50, HAND = 2500;
  // box: where they lie. loop: the button for auto play, which stands at the end of the first name. A row is { id, name, note, list: [{ key, pic, title, says, struck }],
  // key (of the one that plays), go(item), all() (every one of them, in a list), more() (somebody comes to its end) }. Or it is { id, does: [{ text, does }] }: what
  // can be done, one below the other.
  function on(box, loop) {
    const had = new Map();
    function lay(r) {
      const e = { box: make('section', r.does ? 'acts' : 'line'), keys: [], at: null, hand: -1e9, asked: 0 }; if (r.does) return e; e.top = make('div', 'top'); e.name = make('button', 'called'); e.film = make('div', 'film'); e.name.append(make('b'), make('small')); e.top.append(e.name); e.box.append(e.top, e.film); e.name.onclick = () => { e.name.blur(); e.r.all?.() };
      e.film.onclick = ev => { const b = ev.target.closest('.still'), x = b && e.r.list[[...e.film.children].indexOf(b)]; if (x) { b.blur(); window.Feel?.land(); e.r.go(x) } };
      // Under a finger it ticks from picture to picture, and before it comes to its end it asks for the rest.
      let n = 0; const hand = down => () => { e.down = down; e.hand = performance.now() }; e.film.addEventListener('touchstart', hand(true), { passive: true }); for (const w of ['touchend', 'touchcancel']) e.film.addEventListener(w, hand(false), { passive: true });
      e.film.addEventListener('scroll', () => { const f = e.film, to = Math.round(f.scrollLeft/((f.firstChild?.offsetWidth ?? 158) + 12)); if (to !== n) { n = to; if (performance.now() - e.hand < HAND) window.Feel?.tick() } if (f.scrollLeft + 3*f.clientWidth > f.scrollWidth && e.asked !== e.keys.length) { e.asked = e.keys.length; e.r.more?.() } }, { passive: true }); return e }
    // The one that plays comes into view when it is another one, and a little of the one before it. A finger that is on the row has it for itself.
    function come(e, slow) { const b = [...e.film.children].find(b => b.classList.contains('on')); if (!b || e.down) return; e.hand = -1e9; e.film.scrollTo({ left: Math.max(0, b.offsetLeft - e.film.offsetLeft - EDGE), behavior: slow && !calm.matches ? 'smooth' : 'instant' }) }
    function draw(rows) {
      const all = rows.filter(r => (r.does ?? r.list).length); for (const [id, e] of had) if (!all.some(r => r.id === id)) { e.box.remove(); had.delete(id) }
      all.forEach((r, i) => {
        const e = had.get(r.id) ?? lay(r); had.set(r.id, e); e.r = r; if (box.children[i] !== e.box) box.insertBefore(e.box, box.children[i] ?? null);
        if (r.does) { const keys = r.does.map(x => x.text); if (keys.join('\n') !== e.keys.join('\n')) { e.keys = keys; e.box.replaceChildren(...keys.map((text, n) => { const b = make('button', '', text); b.onclick = () => { b.blur(); e.r.does[n].does() }; return b })) } return }
        if (!i && loop.parentNode !== e.top) e.top.append(loop); e.name.firstChild.textContent = r.name; e.name.lastChild.textContent = r.note ?? ''; e.name.disabled = !r.all;
        // What is there already stays where it is, and what is new comes in behind it.
        const keys = r.list.map(x => [x.key, x.title, x.says].join('\n')), on = e.keys.length && e.keys.every((k, n) => k === keys[n]); if (!on) { e.film.replaceChildren(...r.list.map(x => still(x))); e.film.scrollLeft = 0; e.at = null; e.asked = 0 } else if (keys.length > e.keys.length) e.film.append(...r.list.slice(e.keys.length).map(x => still(x))); e.keys = keys;
        [...e.film.children].forEach((b, n) => { const x = r.list[n], here = r.key != null && x.key === r.key; b.dataset.key = x.key; b.classList.toggle('on', here); b.classList.toggle('struck', !!x.struck); b.toggleAttribute('aria-current', here) });
        if (r.key != null && r.key !== e.at) { const slow = e.at != null; e.at = r.key; come(e, slow) } }) }
    // fresh: they are looked at once more from the beginning.
    return { draw, fresh() { box.scrollTop = 0; for (const e of had.values()) { e.at = null; if (e.film) e.film.scrollLeft = 0 } } } }
  return { on };
})();
