/* The library on a phone, the way a phone works: a page goes up and down between the line on top and the five pages at the bottom, a row goes sideways, and whatever
   is not needed at first comes up in a sheet from below. What there is and what it does is made by the others. Here it only gets its place. */
const Phone = (() => {
  const list = $('#list'), top = $('#list > header'), main = $('#list main'), calm = matchMedia('(prefers-reduced-motion: reduce)'), trail = [];
  const button = (cls, label, f) => { const b = el('button', cls); b.setAttribute('aria-label', label); b.title = label; b.onclick = f; return b }, look = button('look', 'Search, paste a link, or ask Claude', () => seek(true)), dots = button('dots', 'Everything else', () => more()); dots.setAttribute('aria-haspopup', 'menu'); top.append(look, dots);
  // The name of a place goes into the line on top, and the ways in go along with the page.
  const seat = () => { if (NARROW.matches) { top.append($('#head')); main.prepend($('#open')) } else { main.insertBefore($('#head'), $('#rows')); list.insertBefore($('#open'), $('#rail')) } }; seat(); NARROW.onchange = () => { seat(); seek(false); if (!list.hidden && L.here != null) show().catch(trouble) };
  main.addEventListener('scroll', () => list.classList.toggle('under', main.scrollTop > 6), { passive: true });

  // ---------- from page to page ----------
  // The page somebody presses is lit at once, and what stands there steps back until the new one is there.
  const turn = b => { if (NARROW.matches) for (const x of $$('#kinds button')) x.classList.toggle('on', x === b) }, stay = () => main.classList.remove('away'), leave = () => { if (inFlow) trail.push(location.search); if (NARROW.matches) { $('#q').blur(); main.classList.add('away') } };
  // way: 1 further in, -1 back out, 0 the same place once more
  function drawn(way) { stay(); if (NARROW.matches && way && !calm.matches) $('#rows').animate([{ opacity: 0, translate: `${way*16}px` }, { opacity: 1, translate: '0px' }], { duration: 220, easing: 'cubic-bezier(.16, .8, .24, 1)' }); if (NARROW.matches && finger && $('#rows [data-key]:not(.step)')) once('hold', 'Hold a picture to put it into a collection.') }
  // The way back goes one step out, as it does everywhere on a phone. From the five pages it leads to what plays.
  const outside = () => !L.q.run && (['collections', 'categories'].includes(L.see) || (!L.see && Object.keys(L.q).every(k => k === 'kind')));
  function up() {
    if (list.matches('.seeking')) { const q = $('#q'); seek(false); q.blur(); if (q.value) { q.value = ''; q.dispatchEvent(new Event('input')) } return true } if (Pick.on() && !list.matches('.adding')) { Pick.stop(); return true } if (outside()) return false;
    if (inFlow) { if (!trail.length) return false; const a = trail.pop(); addressed(new URLSearchParams(a)); history.replaceState({}, '', '/library' + a); show().catch(trouble); return true } if (history.state?.n) { history.back(); return true } if (before_) return false;
    const { kind } = L.q; visit(kind && !L.see ? { kind } : {}, L.q.run ? { see: 'collections' } : {}); trail.length = 0; return true }

  // ---------- looking for something ----------
  // It takes the whole line on top, for as long as something stands in it.
  function seek(on) { list.classList.toggle('seeking', on); if (on) $('#q').focus() }
  let t; $('#q').addEventListener('blur', () => { clearTimeout(t); t = setTimeout(() => document.activeElement !== $('#q') && !$('#q').value.trim() && seek(false), 250) }); const sought = () => { if (document.activeElement !== $('#q')) list.classList.toggle('seeking', !!L.q.q) };

  // ---------- the ways in ----------
  // Each of them is one press away, and says so only when there is something behind it. Several that were chosen stand in front, each with its way out.
  function ways(show, o) {
    const w = L.ways, path = w.path.filter(p => !['kind', 'far'].includes(p.k)), probe = el('div'), chosen = path.length > 1 ? [...Ways.path({ path }, L.q, q => visit(q)).querySelectorAll('.choice')] : [];
    $('#open').replaceChildren(...chosen, ...show.flatMap(([k, name]) => { Ways.draw(probe, w, { ...o, show: [k] }); if (!probe.children.length) return []; const b = act(name, () => into(k, name, o)); b.setAttribute('aria-haspopup', 'dialog'); return b })) }
  let box = null;
  function sheet(name, ...what) {
    if (!box) { box = el('dialog', 'ways'); box.id = 'in'; body.append(box); box.onclick = e => { if (e.target === box) box.close() }; pull(box) } const roll = el('div', 'roll'), head = el('header'), shut = button('shut', 'Close', () => box.close()); shut.textContent = '×'; head.append(el('h2', '', name), shut); box.setAttribute('aria-label', name);
    roll.append(...what); box.replaceChildren(head, roll); box.showModal(); document.activeElement?.blur?.(); return roll }
  const into = (k, name, o) => Ways.draw(sheet(name), L.ways, { ...o, show: [k], wide: true, few: 8, go: q => { box.close(); visit(q) } });
  // A sheet goes along with the finger that pulls it down, and is gone when that went far enough.
  function pull(d) {
    let y = null, by = 0; const let_ = () => { if (y == null) return; y = null; d.style.transition = d.style.translate = ''; if (by > 80) d.close() };
    d.addEventListener('touchstart', e => { const r = e.target.closest('.roll, .rows, ol'); y = e.touches.length === 1 && !e.target.closest('.field, input') && !(r?.scrollTop > 0) ? e.touches[0].clientY : null; by = 0 }, { passive: true });
    d.addEventListener('touchmove', e => { if (y == null) return; by = Math.max(0, e.touches[0].clientY - y); if (by > 5) { d.style.transition = 'none'; d.style.translate = `0 ${by}px` } }, { passive: true }); d.addEventListener('touchend', let_, { passive: true }); d.addEventListener('touchcancel', let_, { passive: true }) }

  // ---------- everything else ----------
  // Whatever can be done in a place and does not stand in the line on top. The buttons for it are there, only out of sight, so nothing is written down twice.
  function menu(rows, name) { const r = dots.getBoundingClientRect(); Steps.menu({ x: r.right, y: r.bottom - 8, below: 0, name, rows }); const d = $('#hand'); if (!d.dataset.pull) { d.dataset.pull = 1; pull(d) } }
  function rows() {
    if (!L.home) return []; const lay = $$('#head .as:not(.to) button').map(b => ({ text: b.firstChild.textContent, is: b.getAttribute('aria-pressed') === 'true', does: () => b.click() })), does = $$('#head.short > .does > :not(.main, .now)').map(b => b.matches('.auto') ? { text: 'Auto play', on: b.getAttribute('aria-checked') === 'true', does: () => b.click() } : { text: b.textContent, does: () => b.click() });
    const s = !L.see && L.ways && !L.q.run ? Sorts.tools()?.under?.querySelector('select') : null; if (s) does.push({ text: 'Heading', n: big(s.selectedOptions[0].text), stays: true, does: () => menu([...s.options].map(x => ({ text: big(x.text), is: x.selected, does: () => { s.value = x.value; s.onchange() } })), 'Under which heading') });
    const { far } = L.home.n, a = $('.account', top), home = !L.see && !Object.keys(L.q).length ? [...(far.talks + far.songs ? [{ text: 'Waiting for their first cut', n: far.talks + far.songs, does: () => visit({}, { see: 'waiting' }) }] : []), ...(a ? [{ text: a.textContent, does: () => a.click() }] : []), ...(window.Feel ? [{ text: 'Settings', does: () => sheet('Settings', el('p', 'far', 'For this device. Each one has its own.'), Feel.settings()) }] : [])] : []; return [lay, does, home].filter(x => x.length).flatMap((x, i) => i ? [null, ...x] : x) }
  const more = () => menu(rows());
  // What a place says about itself comes in several goes, so this looks at it when all of them are through.
  new MutationObserver(() => { if (NARROW.matches) { const to = $('#head > .as.to'); if (to) $('#open').prepend(...to.children); $('#open').prepend(...$$('#head > .does > .near')) } dots.hidden = !rows().length }).observe($('#head'), { childList: true });
  // What is cut from a talk lies folded below it.
  function fold(r, label) { const b = button('fold', label, () => b.setAttribute('aria-expanded', !r.classList.toggle('folded'))); b.setAttribute('aria-expanded', false); r.classList.add('folded'); r.append(b) }
  // Said one time only, and never again on this phone. The players keep what they said in the same place.
  function once(k, text) { try { const all = JSON.parse(localStorage.told ?? '[]'); if (all.includes(k)) return; localStorage.told = JSON.stringify([...all, k]); setTimeout(() => $('#say').classList.contains('on') || say(text), 900) } catch {} }

  return { turn, leave, stay, drawn, up, seek, sought, ways, fold };
})();
