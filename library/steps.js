/* What stands in a line, for both players and for the page of a collection in the library: its steps in their order, or everything that is cut from one talk. It is there as a
   strip and as a list in the room the picture leaves free, and what can be done with one of them comes up when somebody holds it. All of it is names and
   pictures. A video is opened when its turn comes, or when somebody chooses it. */
window.Steps = (() => {
  const { make, num } = Ways, limit = (x, a, b) => Math.min(b, Math.max(a, x)), calm = matchMedia('(prefers-reduced-motion: reduce)'), narrow = matchMedia('(max-width: 860px)'), OUT = 'cubic-bezier(.16, .8, .24, 1)';
  const get = u => fetch(u).then(r => r.ok ? r.json() : Promise.reject(new Error('That did not work. Try it once more.'))), clock = t => [t/3600 | 0, (t/60 | 0) % 60, t % 60 | 0].map((n, i) => String(n).padStart(i ? 2 : 1, 0)).join(':').replace(/^0:0?/, '');
  const art = pic => `/frames/${encodeURIComponent(pic)}.jpg`, tell = (b, set) => { for (const k in set) b.setAttribute(k, set[k]); return b };

  // ---------- the strip ----------
  // Each one as wide as it is long, only that a whole speech does not push the others away. The bright one is where you are, and rose is what hits.
  const lay = steps => { const long = steps.map(s => Math.sqrt(limit(s.long || 12, 4, 120))), gap = Math.min(1.2, 40/steps.length), all = long.reduce((a, b) => a + b, 0), room = 100 - gap*(steps.length - 1); let x = 0; return steps.map((s, i) => { const w = long[i]/all*room, at = x; x += w + gap; return { s, at, w } }) };
  const strip = (steps, key, struck) => `<svg viewBox="0 0 100 34" preserveAspectRatio="none" class="steps">${lay(steps).map(({ s, at, w }) => `<rect x="${at.toFixed(2)}" y="13" width="${w.toFixed(2)}" height="8" class="${s.key === key ? 'here' : ''}${struck(s) ? ' struck' : ''}" data-key="${s.key}"/>`).join('')}</svg>`;
  // The one that lies nearest to a hand. x: from 0 to 1 along the strip
  const under = (steps, x) => { const far = p => Math.max(p.at - x*100, x*100 - p.at - p.w, 0); return lay(steps).reduce((m, p) => far(p) < far(m) ? p : m).s };

  // ---------- one of them, to look at ----------
  // Below its title stands who it is. A talk says which one it is as well, and a song that hits in several places where this one begins.
  const says = s => ({ at: s.many ? clock(s.a) : '', who: s.kind === 'talk' && s.from && s.from !== s.title ? `${s.who}, ${s.from}` : s.who });
  function below(s, tag = 'small') { const { at, who } = says(s), e = make(tag, 'below', who); if (at) e.prepend(make('time', '', at + ' ')); return e }
  // The picture is as large as YouTube asks for where a press on it plays a video: 120 by 70 at least.
  function card(s) { const b = make('button', 'to'), i = new Image(), t = make('span'); Object.assign(i, { loading: 'lazy', alt: '', draggable: false, src: art(s.pic) }); t.append(make('b', '', s.title), below(s)); b.append(i, t); return b }

  // ---------- what else can play in a step ----------
  // How many there are to choose from stands beside it. A press on that opens them below it: a ring at each, and one dot that goes to the one somebody picks.
  // shown: the steps that are open, each known by the first one in it.
  const name = s => s.all?.[0].key, place = s => s.all.findIndex(a => a.key === s.key);
  function others(s) { const ul = tell(make('ul', 'or'), { role: 'radiogroup', 'aria-label': 'What can play here' }); ul.style.setProperty('--at', place(s)); ul.append(...s.all.map(a => { const li = make('li'), b = tell(card(a), { role: 'radio', 'aria-checked': a.key === s.key }); li.dataset.or = a.key; li.append(b); return li })); return ul }
  function choices(li, s, shown) { if (!s.all) return li; const open = shown.has(name(s)); li.append(tell(make('button', 'n', num(s.all.length)), { 'aria-expanded': open, 'aria-label': `${s.all.length} to choose from` })); if (open) li.append(others(s)); return li }
  function dot(li, s) { const ul = li.querySelector('.or'); if (!ul) return; ul.style.setProperty('--at', place(s)); s.all.forEach((a, i) => ul.children[i]?.firstChild.setAttribute('aria-checked', a.key === s.key)) }
  function unfold(li, s, shown) { const k = name(s), had = shown.delete(k); if (!had) shown.add(k); li.querySelector('.n').setAttribute('aria-expanded', !had); const ul = li.querySelector('.or') ?? li.appendChild(others(s)), full = ul.offsetHeight, a = calm.matches ? null : ul.animate([{ height: 0, opacity: 0 }, { height: full + 'px', opacity: 1 }], { duration: 200, easing: OUT, direction: had ? 'reverse' : 'normal' }); if (had) setTimeout(() => ul.remove(), a ? 190 : 0); else ul.scrollIntoView({ block: 'nearest', behavior: calm.matches ? 'instant' : 'smooth' }) }

  // ---------- the list ----------
  // It lies over nothing. What plays goes on beside it, and it stays until somebody closes it. o.what(): { name (of the line), steps or row, key (of the one that
  // plays), struck }. o.go(key) plays one, o.pick(of, to) moves the dot, o.from() is where the title stands that opens it, o.turned(open) makes room for it.
  const LONG = 12;
  function list(box, o) { let way;
    const head = make('button', 'head'), find = make('input'), ol = make('ol'), shown = new Set(); let open = false, was = null, on = null; tell(find, { type: 'search', placeholder: 'Find something in here', 'aria-label': 'Find something in here', autocomplete: 'off', spellcheck: 'false', maxlength: 80 }); head.append(make('b')); box.append(head, find, ol);
    function step(s) { const li = make('li'); li.dataset.key = s.key; li.append(card(s)); return choices(li, s, shown) }
    const cut = (p, folk) => { const li = make('li', 'cut'), b = make('button', 'to'), t = make('span'); li.dataset.key = p.key; t.append(make('b', '', p.title)); if (folk) t.append(make('small', '', p.who)); b.append(make('time', '', clock(p.from ?? p.a)), t); li.append(b); return li };
    // The one that plays in a step has changed: its name goes up, and the dot glides over.
    function paint(li, s) { if (li.dataset.key === s.key) return; li.dataset.key = s.key; li.firstChild.replaceWith(card(s)); dot(li, s) }
    function draw() {
      if (!open) return; const w = o.what(), { steps, row } = w, words = find.value.trim(), all = steps ?? (row ? Row.within(row, words) : []), sign = JSON.stringify([!!steps, words, all.map(s => s.all?.map(a => a.key) ?? (s.all === undefined && steps ? s.key : [s.key, s.title]))]); head.firstChild.textContent = w.name; find.hidden = !row || row.parts.length <= LONG;
      if (sign !== was) { was = sign; const folk = row && new Set(row.parts.map(p => p.who)).size > 1, top = ol.scrollTop; ol.replaceChildren(...all.map(s => steps ? step(s) : cut(s, folk))); ol.scrollTop = top; if (!all.length) ol.append(make('p', '', words ? 'Nothing in here goes by that.' : 'Nothing is in here yet.')) } else if (steps) all.forEach((s, i) => paint(ol.children[i], s));
      for (const li of ol.querySelectorAll(':scope > [data-key]')) { const here = li.dataset.key === w.key; li.classList.toggle('on', here); li.firstChild.toggleAttribute('aria-current', here); li.classList.toggle('struck', !!w.struck(li.dataset.key)) }
      if (on !== w.key) { on = w.key; follow(true) } }
    // The one that plays comes into view by itself, and nothing moves while it is there.
    function follow(slow) { const li = ol.querySelector(':scope > .on'); if (!li) return; const a = li.offsetTop - ol.offsetTop, b = a + li.firstChild.offsetHeight; if (a >= ol.scrollTop && b <= ol.scrollTop + ol.clientHeight) return; ol.scrollTo({ top: a - ol.clientHeight*.3, behavior: slow && !calm.matches ? 'smooth' : 'instant' }) }
    // From the title it was opened with it comes up, and there it goes down again. In a wide window it stands beside the picture.
    function slide(back) { if (calm.matches) return null; const r = box.getBoundingClientRect(), t = o.from().getBoundingClientRect(), dy = limit(t.top - r.top, 0, r.height), far = narrow.matches ? { transform: `translateY(${dy}px)`, clipPath: `inset(0 0 ${dy}px 0)` } : { transform: 'translateX(28px)', opacity: 0, clipPath: 'inset(0)' }, near = narrow.matches ? { transform: 'none', clipPath: 'inset(0)' } : { transform: 'none', opacity: 1, clipPath: 'inset(0)' }; return box.animate(back ? [near, far] : [far, near], { duration: back ? 180 : 280, easing: back ? 'ease-in' : OUT, fill: back ? 'forwards' : 'none' }) }
    // The back key of a phone closes it, too.
    function turn(to) {
      if (to === open) return; open = to; way?.destroy(); way = null; if (to) { if (window.CloseWatcher) { way = new CloseWatcher(); way.onclose = () => { way = null; turn(false) } } find.value = ''; was = on = null; box.hidden = false; o.turned(true); draw(); on = o.what().key; follow(); slide(); return }
      if (box.contains(document.activeElement)) document.activeElement.blur(); const a = slide(true); setTimeout(() => { a?.cancel(); if (!open) { box.hidden = true; o.turned(false) } }, a ? 170 : 0) }
    head.onclick = () => turn(false); find.oninput = draw; find.onkeydown = e => { e.stopPropagation(); if (e.key === 'Escape') { e.preventDefault(); find.value ? (find.value = '', draw()) : turn(false) } else if (e.key === 'Enter') ol.querySelector('.to')?.click() };
    ol.onclick = e => {
      const li = e.target.closest('ol > li'), b = e.target.closest('button'); if (!li || !b) return; const s = o.what().steps?.find(s => s.key === li.dataset.key), or = e.target.closest('[data-or]'); if (or) return or.dataset.or !== s.key && o.pick(s.key, or.dataset.or); if (!b.classList.contains('n')) return o.go(li.dataset.key); was = null; unfold(li, s, shown) };
    // Whoever pulls it down when it stands at its top puts it away.
    let y0 = null; box.addEventListener('touchstart', e => y0 = e.touches.length === 1 && ol.scrollTop < 2 ? e.touches[0].clientY : null, { passive: true }); box.addEventListener('touchend', e => { if (y0 != null && narrow.matches && e.changedTouches[0].clientY - y0 > 60 && ol.scrollTop < 2) turn(false); y0 = null }, { passive: true });
    return { draw, open: () => turn(true), close: () => turn(false), turn: () => turn(!open), isOpen: () => open, step: key => o.what().steps?.find(s => s.key === key || s.all?.some(a => a.key === key)) } }

  // ---------- what comes up under the hand ----------
  // One sheet for what can be done and for choosing another one. On a phone it stands below the picture, so that one still sees what it is about. at: where the
  // hand is, and below: where the picture ends.
  let D = null;
  function sheet(kind, { below = 0 }, wide) {
    if (!D) { D = tell(make('dialog', 'ways'), { id: 'hand' }); document.body.append(D); D.onclick = e => { if (e.target === D) D.close() }; for (const w of ['wheel', 'touchstart', 'touchend', 'pointermove']) D.addEventListener(w, e => e.stopPropagation(), { passive: true }); D.addEventListener('close', () => { until = performance.now() + 200; D.replaceChildren() }) }
    D.className = `ways ${kind}`; D.style.setProperty('--wide', wide + 'px'); D.style.setProperty('--below', Math.min(below, innerHeight - 300) + 'px'); return D }
  let until = 0;
  // Below the hand or above it when it fits there, and otherwise beside it.
  function raise(d, { x, y }) { if (!d.open) d.showModal(); const { offsetWidth: w, offsetHeight: h } = d, low = y + 14 + h <= innerHeight - 12, high = y - 14 - h >= 12, left = low || high ? x - 60 : x + 22 + w <= innerWidth - 12 ? x + 22 : x - 22 - w; d.style.setProperty('--x', limit(left, 12, Math.max(12, innerWidth - w - 12)) + 'px'); d.style.setProperty('--y', Math.max(12, low ? y + 14 : high ? y - 14 - h : innerHeight - h - 12) + 'px') }
  // rows: { text, does, on, stays }, or null for a gap. on is true or false for what is switched. stays: the sheet goes on to something else. The hand can stay
  // down, go to one of them and let go there. So this gives back what Press wants to know about it.
  function menu(o) {
    const d = sheet('do', o, 290), rows = make('div', 'rows'); d.onkeydown = e => { e.stopPropagation(); const all = [...rows.querySelectorAll('button')], i = all.indexOf(document.activeElement), by = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (by) { e.preventDefault(); all[(i + by + all.length) % all.length].focus() } }; tell(rows, { role: 'menu', 'aria-label': o.name || 'What to do' });
    rows.append(...o.rows.map(r => { if (!r) return make('hr'); const b = tell(make('button', '', r.text), { role: r.on == null ? 'menuitem' : 'menuitemcheckbox' }); if (r.on != null) { b.append(make('i')); b.setAttribute('aria-checked', r.on) } b.onclick = () => { if (r.on != null) { b.setAttribute('aria-checked', !r.on); setTimeout(() => d.close(), calm.matches ? 0 : 240) } else if (!r.stays) d.close(); r.does(!r.on) }; return b }));
    d.replaceChildren(...(o.name ? [make('p', 'about', o.name)] : []), rows); raise(d, o); document.activeElement?.blur?.(); let at = null, went = false;
    return { move(x, y) { if (Math.hypot(x - o.x, y - o.y) > 26) went = true; const b = went ? document.elementFromPoint(x, y)?.closest?.('#hand .rows button') : null; if (b === at) return; at?.classList.remove('at'); at = b; if (b) { b.classList.add('at'); navigator.vibrate?.(5) } }, drop() { at?.classList.remove('at'); at?.click(); at = null }, stay() { at?.classList.remove('at') } } }

  // ---------- another one ----------
  // as: next (after this step), or (could play here too), swap (in the place of it). run, of: which step. put(key) and take(key) do it. What suits it comes from
  // its categories, each of them can be pressed to see only that, and whoever types looks through everything.
  const SAYS = { next: t => `After “${t}”`, or: t => `Could play instead of “${t}”`, swap: t => `In the place of “${t}”` };
  function find(o) {
    const d = sheet('find', o, 420), top = make('div', 'top'), field = tell(make('input'), { type: 'search', placeholder: 'Search your library', 'aria-label': 'Search your library', autocomplete: 'off', spellcheck: 'false', maxlength: 80, enterkeyhint: 'search' }), shut = tell(make('button', 'shut', '×'), { 'aria-label': 'Close' }), words = make('div', 'words'), ol = make('ol'), did = new Set(); let tag = '', nth = 0, t, at = -1; shut.onclick = () => d.close(); top.append(field, shut);
    const mark = () => [...ol.children].forEach((li, i) => { const had = did.has(li.dataset.key); li.classList.toggle('did', had); li.classList.toggle('at', i === at); li.firstChild?.setAttribute?.('aria-pressed', had) });
    async function choose(k) { if (o.as === 'swap') { d.close(); return o.put(k).catch(() => {}) } const had = did.has(k); had ? did.delete(k) : did.add(k); mark(); await (had ? o.take(k) : o.put(k)).catch(() => { had ? did.add(k) : did.delete(k); mark() }) }
    async function look() {
      const me = ++nth, q = field.value.trim(), r = await get('/api/fit?' + new URLSearchParams(Object.entries({ run: o.run, of: o.of, as: o.as === 'next' ? 'next' : 'or', q, tag }).filter(x => x[1]))).catch(() => null); if (me !== nth || !d.open) return; if (!r) return void ol.replaceChildren(make('p', '', 'That did not work. Try it once more.')); at = q ? 0 : -1;
      words.replaceChildren(...(q ? [] : [...new Set([...tag ? [tag] : [], ...r.tags])].map(name => { const b = tell(make('button', name === tag ? 'on' : '', '#' + name), { 'aria-pressed': name === tag }); b.onclick = () => { tag = tag === name ? '' : name; look() }; return b })));
      ol.replaceChildren(...r.rows.map(s => { const li = make('li'), b = card(s); li.dataset.key = s.key; b.onclick = () => choose(s.key); li.append(b); return li })); ol.scrollTop = 0; if (!r.rows.length) ol.append(make('p', '', q ? 'Nothing goes by that.' : 'Nothing like it is in your library yet. Search for something, or ask Claude for more.')); mark() }
    field.oninput = () => { clearTimeout(t); t = setTimeout(look, 140) }; d.onkeydown = e => { e.stopPropagation(); const n = ol.querySelectorAll('li').length, by = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (by && n) { e.preventDefault(); at = limit(at + by, 0, n - 1); mark(); ol.children[at].scrollIntoView({ block: 'nearest' }) } else if (e.key === 'Enter' && e.target === field && n) { e.preventDefault(); choose(ol.children[Math.max(0, at)].dataset.key) } };
    d.replaceChildren(make('p', 'about', SAYS[o.as](o.name)), top, words, ol); raise(d, o); if (matchMedia('(pointer: coarse)').matches) document.activeElement?.blur?.(); else field.focus(); look() }

  // ---------- what can be done with one ----------
  // It comes up where somebody holds the screen, or a line in the list. In a collection something can go in beside it, into it, or into its place, and every change
  // can be taken back. o: run() is the collection that is open, name(key) what one is called. goes() and goOn(on) are for auto play, where there is one. into(q) opens another place and
  // renew(q) this one as it is now, lines() what there is of them. more(key, spot): what else can be done here, as rows.
  function hands(o) {
    const wrong = e => o.hint(e.message, 4000);
    // What plays goes on. If it is the one that went, what stands in its place now plays.
    async function change(v, says) { let r; try { r = await Keep.collect({ key: o.run().key, ...v }) } catch (e) { wrong(e); throw e } await (r.n ? o.renew({ run: r.key }) : o.into({})); o.lines(); if (says) o.hint(says, 7000, 'Undo', () => Keep.collect({ do: 'back', ...r.back }).then(() => { o.lines(); return o.run()?.key === r.key ? o.renew() : o.into({ run: r.key }) }, wrong)) }
    // Several can go in one after the other. Each one comes after the last.
    function choose(as, of, spot) { const did = []; find({ ...spot, as, of, run: o.run().key, name: o.name(of), take: async k => { await change({ do: 'take', keys: [k] }); did.splice(did.indexOf(k), 1) }, put: async k => { await change(as === 'next' ? { do: 'put', keys: [k], after: did.at(-1) ?? of } : as === 'or' ? { do: 'or', of, keys: [k] } : { do: 'swap', of, to: k }, as === 'swap' ? 'Replaced.' : ''); did.push(k) } }) }
    const pop = (of, spot) => { const to = (text, as) => ({ text, stays: true, does: () => choose(as, of, spot) }); return menu({ ...spot, name: o.name(of), rows: [...(o.goes() == null ? [] : [{ text: 'Auto play', on: o.goes(), does: o.goOn }, null]), ...(o.run() ? [to('Add next', 'next'), to('Add as an alternative', 'or'), to('Replace', 'swap'), { text: 'Take it out', does: () => change({ do: 'take', keys: [of] }, 'Taken out.').catch(() => {}) }, null] : []), ...o.more(of, spot)] }) };
    return { pop, change } }

  // ---------- from one collection to another ----------
  // They stand one above the other: what hit somebody, then their collections, and everything else after the last one. The order holds for as long as they stay, and
  // each goes on where they last were in it (spots). The one beside this one is asked for beforehand, so that its first clip can stand ready too. One that was made
  // up on the spot has another one of its kind below it. o.q() is what is open, o.place(q) brings another one, and o.bring(d) takes in what came with it.
  const MADE = /^([a-z]+>[a-z]+)(?:~(\d+))?$/, address = l => Ways.address(l.q);
  function ring(o) {
    let all = []; const near = new Map(), spots = new Map(), here = () => Ways.address(o.q());
    async function load() { const d = await get('/api/collections').catch(() => null); if (!d) return; const had = all.map(address), there = new Map(d.lines.map(l => [address(l), l])), hit = l => l.q.hit ? 0 : 1; all = [...d.lines.filter(l => !had.includes(address(l))), ...had.filter(a => there.has(a)).map(a => there.get(a))].sort((a, b) => hit(a) - hit(b)) }
    function line(d) {
      const q = o.q(), m = MADE.exec(q.run ?? ''); if (m) { const n = (+m[2] || 0) + d; return n < 0 ? null : { q: { ...q, run: n ? `${m[1]}~${n}` : m[1] } } }
      const lines = [...all, { q: {} }], i = lines.findIndex(l => address(l) === here()); return i < 0 ? lines[d > 0 ? 0 : lines.length - 1] : lines[(i + d + lines.length) % lines.length] }
    function coming(d) { const l = line(d); if (!l || address(l) === here()) return null; const at = address(l); if (!near.has(at)) { const x = { q: l.q, at, d: null }; near.set(at, x); x.got = o.place(l.q).then(d => { o.bring(d); return x.d = d }, () => { near.delete(at); return null }) } return near.get(at) }
    // Where one comes in: at the one they were at last, or at the first.
    const entry = x => { const order = x?.d?.order ?? [], last = spots.get(x?.at); return order.includes(last) ? last : order[0] };
    return { load, coming, entry, spots, clear: () => near.clear() } }

  return { strip, under, says, below, card, choices, unfold, dot, list, menu, find, hands, ring, close: () => D?.open && D.close(), isOpen: () => !!D?.open || performance.now() < until };
})();
