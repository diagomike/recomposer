/* Where to go in the library: the field of moods, what things are about, the people, what you keep together. The library page has it at its side, the players
   in a sheet. Every choice says how much is behind it, each one narrows what is there, and what was chosen can be taken back one by one. */
window.Ways = (() => {
  const SAID = ['kind', 'theme', 'feel', 'tag', 'mood', 'who', 'by', 'form', 'year', 'label', 'set', 'src', 'keys', 'like', 'hit', 'loose', 'q', 'far', 'run'], WIDE = 7, HIGH = 5;
  const make = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e }, num = n => n.toLocaleString('en'), big = t => t.replace(/^./u, c => c.toUpperCase()), listed = t => (t ?? '').split(',').filter(Boolean);
  const address = q => new URLSearchParams(SAID.flatMap(k => q[k] ? [[k, q[k]]] : [])).toString(), read = text => { const a = new URLSearchParams(text); return Object.fromEntries(SAID.flatMap(k => a.get(k) ? [[k, a.get(k)]] : [])) }, get = u => fetch(u).then(r => r.ok ? r.json() : Promise.reject(new Error('That did not work. Try it once more.')));

  // One more choice, or one less when it is chosen already. A collection is a place of its own, so any other choice leaves it. Among what waits one stays there,
  // as long as the choice says something about talks and songs nothing is cut from.
  const OUTSIDE = ['who', 'by', 'form', 'year', 'label', 'q'];
  function plus(q, k, v) {
    const n = { ...q }; if (k === 'run') return q.run === v ? {} : { run: v }; for (const x of ['run', 'keys', 'like', 'far']) if (x !== k && !(x === 'far' && OUTSIDE.includes(k))) delete n[x];
    if (k === 'tag') { const on = listed(n.tag), left = on.includes(v) ? on.filter(t => t !== v) : [...on, v]; left.length ? n.tag = left.join() : delete n.tag }
    else if (k === 'label') { const on = listed(n.label), left = on.includes(v) ? on.filter(t => t !== v) : [...on, v]; left.length ? n.label = left.join() : delete n.label }
    else if (k === 'kind') { const own = n.kind !== v && v; for (const x of ['who', 'by', 'form', 'label', 'theme', 'tag', 'src']) delete n[x]; own ? n.kind = v : delete n.kind }
    else if (!v || n[k] === v) delete n[k]; else n[k] = v; if (k === 'theme') delete n.tag; if (k === 'by') n.kind = 'music'; return n }

  // ---------- the field of moods ----------
  // From dark to bright and from still to wild, lit where there is something. A press takes the place and what lies around it, a pull exactly what it goes over.
  const SPOTS = { Loss: [14, 70], Calm: [57, 90], Beyond: [50, 50], Love: [79, 70], Joy: [93, 30], Alive: [79, 10], Fight: [36, 10] };
  const parse = t => { const m = /^(\d)(?:-(\d))?,(\d)(?:-(\d))?$/.exec(t ?? ''); return m && [+m[1], +(m[2] ?? m[1]), +m[3], +(m[4] ?? m[3])] }, written = ([a, b, c, d]) => `${a}-${b},${c}-${d}`, put = (e, [a, b, c, d]) => { e.style.left = a/WIDE*100 + '%'; e.style.width = (b - a + 1)/WIDE*100 + '%'; e.style.top = c/HIGH*100 + '%'; e.style.height = (d - c + 1)/HIGH*100 + '%' };
  function field(w, q, go) {
    const box = make('div', 'mood'), grid = make('div', 'field'), most = Math.max(1, ...w.field), chosen = parse(q.mood), frame = make('i', 'frame'), cells = w.field.map((n, i) => { const x = i % WIDE, y = i/WIDE | 0, b = make('button'); b.style.setProperty('--n', n ? (.1 + .62*Math.sqrt(n/most)).toFixed(2) : .035); b.tabIndex = i === (chosen ? chosen[2]*WIDE + chosen[0] : 17) ? 0 : -1; b.setAttribute('aria-label', `${x < 2 ? 'dark' : x > 4 ? 'bright' : 'in between'}, ${y < 2 ? 'wild' : y > 2 ? 'still' : 'neither wild nor still'}, ${num(n)}`); return b });
    grid.append(...cells, ...Object.entries(SPOTS).map(([name, [x, y]]) => { const s = make('span', '', name); s.style.left = x + '%'; s.style.top = y + '%'; return s }), frame); frame.hidden = !chosen; if (chosen) put(frame, chosen);
    const at = e => { const r = grid.getBoundingClientRect(), n = (v, most) => Math.max(0, Math.min(most - 1, Math.floor(v*most))); return [n((e.clientX - r.x)/r.width, WIDE), n((e.clientY - r.y)/r.height, HIGH)] }, around = (x, y) => [Math.max(0, x - 1), Math.min(WIDE - 1, x + 1), Math.max(0, y - 1), Math.min(HIGH - 1, y + 1)]; let from = null, last = null;
    const choose = r => { const same = chosen && written(chosen) === written(r); go(plus(q, 'mood', same ? '' : written(r))) };
    grid.onpointerdown = e => { if (e.button) return; from = last = at(e); grid.setPointerCapture(e.pointerId); frame.hidden = false; put(frame, [from[0], from[0], from[1], from[1]]) };
    grid.onpointermove = e => { if (!from) return; last = at(e); put(frame, [Math.min(from[0], last[0]), Math.max(from[0], last[0]), Math.min(from[1], last[1]), Math.max(from[1], last[1])]) };
    grid.onpointerup = () => { if (!from) return; const [a, b] = [from, last]; from = null; if (a[0] !== b[0] || a[1] !== b[1]) return choose([Math.min(a[0], b[0]), Math.max(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[1], b[1])]); const inside = chosen && a[0] >= chosen[0] && a[0] <= chosen[1] && a[1] >= chosen[2] && a[1] <= chosen[3]; choose(inside ? chosen : around(...a)) }; grid.onpointercancel = () => { from = null; frame.hidden = !chosen; if (chosen) put(frame, chosen) };
    grid.onkeydown = e => { const i = cells.indexOf(document.activeElement), d = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -WIDE, ArrowDown: WIDE }[e.key]; if (i < 0) return; if (d) { e.preventDefault(); e.stopPropagation(); const to = cells[i + d]; if (to && (Math.abs(d) > 1 || (i/WIDE | 0) === ((i + d)/WIDE | 0))) { cells[i].tabIndex = -1; to.tabIndex = 0; to.focus() } } else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); choose(around(i % WIDE, i/WIDE | 0)) } };
    box.append(make('em', 'up', 'Wild'), make('em', 'left', 'Dark'), grid, make('em', 'right', 'Bright'), make('em', 'down', 'Still')); return box }

  // ---------- lists ----------
  const row = (name, n, on, does, cls = '') => { const b = make('button', cls + (on ? ' on' : ''), name); if (n != null) b.append(make('small', '', num(n))); b.setAttribute('aria-pressed', !!on); b.onclick = () => does(); return b };
  // A few of them, and all of them on asking
  function few(name, rows, all, more) { const s = make('section', 'folk'), h = make('h3', '', name); s.append(h, ...rows); if (all > rows.length) { const b = make('button', 'all', `All ${num(all)}`); b.onclick = () => more(s, b); s.append(b) } return s }
  const parts = {
    mood: (w, o) => { if (!w.field.some(Boolean)) return null; const s = make('section', 'moods'); s.append(make('h3', '', 'Mood'), field(w, o.q, o.go)); return s },
    about: (w, o) => {
      const tags = listed(o.q.tag), s = make('section', 'about'), deep = t => o.q.theme === t.name || (w.themes.length === 1 && t.tags.length); if (!w.themes.length && !w.loose.length) return null; s.append(make('h3', '', 'What it is about')); if (tags.length && !w.themes.some(deep)) s.append(...tags.map(x => row(big(x), null, true, () => o.go(plus(o.q, 'tag', x)))));
      for (const t of w.themes) { s.append(row(t.name, t.n, o.q.theme === t.name, () => o.go(plus(o.q, 'theme', t.name)))); if (!deep(t)) continue; const own = make('div', 'under'); own.append(...tags.map(x => row(big(x), null, true, () => o.go(plus(o.q, 'tag', x)))), ...t.tags.map(x => row(big(x.name), x.n, false, () => o.go(plus(o.q, 'tag', x.name))))); s.append(own) }
      if (!w.themes.length) s.append(...w.loose.map(t => row(big(t.name), t.n, false, () => o.go(plus(o.q, 'tag', t.name))))); return s },
    people: (w, o) => {
      const sung = o.q.kind === 'music' || (o.q.by && !w.people.length), k = sung ? 'by' : 'who', all = sung ? w.artists : w.people, most = o.few ?? 6; if (!all.length || (all.length === 1 && !o.q[k])) return null; const show = l => l.map(p => row(p.name, p.n, o.q[k] === p.name, () => o.go(plus(o.q, k, p.name))));
      return few(sung ? 'Artists' : 'People', show(all.slice(0, most)), w.many[k], async (s, b) => { b.disabled = true; const d = await get(`/api/ways?${address(o.q)}&all=${k}`).catch(() => null); if (d) s.replaceChildren(s.firstChild, ...show(sung ? d.artists : d.people)); else b.disabled = false }) },
    feels: (w, o) => { const all = Object.entries(w.feels).sort((a, b) => b[1] - a[1]); if (all.length < 2 && !o.q.feel) return null; const s = make('section'); s.append(make('h3', '', 'How it feels'), ...all.map(([f, n]) => row(big(f), n, o.q.feel === f, () => o.go(plus(o.q, 'feel', f))))); return s },
    more: (w, o) => {
      const out = [], some = (name, k, all, title = x => x.title ?? big(x.name)) => { if (all.length > 1 || (all.length && o.q[k])) { const s = make('section'); s.append(make('h3', '', name), ...all.map(x => row(title(x), x.n, k === 'label' ? listed(o.q.label).includes(x.name) : o.q[k] === x.name, () => o.go(plus(o.q, k, x.name))))); out.push(s) } };
      some('Kind of talk', 'form', w.forms); some('Year', 'year', w.years); some(o.q.kind === 'talks' ? 'What it is about' : 'Language and style', 'label', w.labels); some('From', 'set', w.sets, x => x.name === 'mine' ? 'Yours' : x.title); if (!out.length) return null; const d = make('details', 'more'); d.open = !!(o.q.form || o.q.year || o.q.label || o.q.set) || o.wide; d.append(make('summary', '', 'More'), ...out); return d },
    kept: (w, o) => {
      const h = o.home, s = make('section', 'kept'); if (!h) return null; const all = h.collections.concat(h.given), rows = all.slice(0, o.few ?? 6).map(c => row(c.title, c.n, o.q.run === c.key, () => o.go(plus(o.q, 'run', c.key)))); s.append(make('h3', '', 'Your things')); if (h.saved.n) s.append(row('What hit you', h.saved.n, o.q.hit && !o.q.loose, () => o.go(o.q.hit ? plus(o.q, 'hit', '1') : { hit: '1' }), 'struck')); if (h.loose && h.collections.length) s.append(row('In no collection yet', h.loose, o.q.loose, () => o.go(o.q.loose ? {} : { loose: '1' })));
      s.append(...rows, ...h.together.slice(0, 3).map(g => row(g.name, g.keys.length, o.q.keys === g.keys.join(), () => o.go({ keys: g.keys.join() })))); if (all.length > rows.length) { const b = make('button', 'all', `All ${num(all.length)}`); b.onclick = () => o.wideKept ? o.wideKept() : s.replaceChildren(...parts.kept(w, { ...o, few: 999 }).children); s.append(b) } return s.children.length > 1 ? s : null },
  };
  // What was chosen, each with its way out
  const path = (w, q, go) => { const out = w.path.map(({ k, v, name }) => { const b = make('button', 'choice', name); b.append(make('i', '', '×')); b.setAttribute('aria-label', `Take ${name} away`); b.onclick = () => go(k === 'tag' || k === 'label' ? plus(q, k, v) : k === 'far' ? (({ far, kind, ...x }) => x)(q) : (({ [k]: gone, ...x }) => x)(q)); return b }), box = make('div', 'path'); if (out.length) { box.append(...out); if (out.length > 1) { const all = make('button', 'all', 'All away'); all.onclick = () => go({}); box.append(all) } } return box };
  // o: q, go(q), show: which parts and in which order
  const draw = (box, w, o) => { const held = document.activeElement?.closest?.('.ways') && document.activeElement.textContent, at = box.scrollTop; box.classList.add('ways'); box.replaceChildren(...o.show.flatMap(k => parts[k](w, o) ?? [])); box.scrollTop = at; if (held) [...box.querySelectorAll('button')].find(b => b.textContent === held)?.focus({ preventScroll: true }) };

  // ---------- the few that stand in view, in the players ----------
  // These names keep their place for as long as somebody stays. Only what they pin or take out themselves changes them.
  const pins = b => b.filter(x => x.pinned).map(x => x.at).join('\n'), steady = (old, now) => !now ? old : !old || pins(old) !== pins(now) ? now : old.map(x => now.find(y => y.at === x.at) ?? x);
  // Everything, the places somebody uses most, the one that is open if it is none of these, what hit you, and the way to all the others.
  function strip(box, { q, name, bar, saved, run, dots, go, open, look }) {
    const at = address(q), b = (text, to, a = address(to)) => { const x = make('button', a === at ? 'on' : '', text); x.dataset.at = a; x.onclick = () => { x.blur(); a === at && a ? open(x) : go(to) }; if (look && Object.keys(to).length === 1 && to.feel) look(x, to.feel); return x }, left = box.scrollLeft, out = [b('All', {}), ...bar.map(x => b(x.name, x.q, x.at))];
    if (at && at !== 'hit=1' && !bar.some(x => x.at === at)) { const x = b(name || run?.title || 'Here', q); x.id = 'here'; out.push(x) } if (saved || at === 'hit=1') { const x = b('What hit you', { hit: '1' }); x.id = 'kept'; out.push(x) } out.push(dots); box.replaceChildren(...out); box.scrollLeft = left;
    // A wide window shows whole names and no more than fit: the least used ones go first, and the dots lead to them too. On a phone a finger moves the row.
    if (innerWidth > 700) { for (let i = bar.length; i > 0 && box.scrollWidth > box.clientWidth + 10; i--) out[i].hidden = out[i].dataset.at !== at; return box.scrollLeft = 0 }
    // The one that is open comes into view when it changes, and stays where a finger moved it otherwise.
    const on = box.querySelector('.on'); if (on && box.dataset.now !== at && box.scrollWidth > box.clientWidth) box.scrollLeft = on.offsetLeft - box.offsetLeft - (box.clientWidth - on.offsetWidth)/2; box.dataset.now = at }

  // ---------- the same as a sheet, in the players ----------
  // What you choose plays at once behind it, and the sheet goes on to what is left in there. Typing leads anywhere by its name.
  const NAMED = { person: 'person', artist: 'artist', topic: 'topic', feeling: 'feeling', collection: 'collection', talk: 'talk', song: 'song' };
  function results(all, at, pick) { return all.map((x, i) => { const b = make('button', 'found' + (i === at ? ' at' : ''), x.name); b.append(make('small', '', x.kind === 'words' ? `${num(x.n)} cuts` : x.n ? `${NAMED[x.kind]}, ${num(x.n)}` : NAMED[x.kind])); b.onclick = () => pick(x); return b }) }
  let D = null;
  // plain: for somebody who has no library of their own to keep anything in
  function sheet({ q, go, anchor, library, finger, plain }) {
    if (D?.box.open) return D.box.close();
    if (!D) { const box = make('dialog', 'ways'); box.id = 'where'; box.setAttribute('aria-label', 'Where to'); box.innerHTML = '<div class="top"><input type="search" placeholder="A person, a topic, a feeling, a talk" aria-label="Find where to go" autocomplete="off" spellcheck="false"><button class="shut" aria-label="Close">×</button></div><div class="way"></div><div class="body"><div class="one"></div><div class="two"></div></div><div class="foot"><button class="pin"></button><button class="see">See it in the library</button></div>';
      document.body.append(box); const $ = s => box.querySelector(s); D = { box, $, field: $('input'), found: [], at: 0 }; box.onclick = e => { if (e.target === box) box.close() }; $('.shut').onclick = () => box.close(); for (const w of ['wheel', 'touchstart', 'touchend', 'pointermove']) box.addEventListener(w, e => e.stopPropagation(), { passive: true });
      box.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { if (!D.typed) return; e.preventDefault(); D.at = Math.max(0, Math.min(D.found.length - 1, D.at + (e.key === 'ArrowDown' ? 1 : -1))); type(true) } else if (e.key === 'Enter' && e.target === D.field && D.found[D.at]) { e.preventDefault(); pick(D.found[D.at]) } });
      let t; D.field.oninput = () => { clearTimeout(t); D.typed = D.field.value.trim(); D.at = 0; if (!D.typed) return redraw(); t = setTimeout(() => type(), 90) } }
    const { box, $, field } = D; async function redraw() { const { q } = D; const [w, h] = await Promise.all([get(`/api/ways?${address(q.run ? {} : q)}`), D.home ??= get('/api/home')]).catch(() => []); if (!w || D.typed || q !== D.q) return; const o = { q, go: step, home: h, few: 6 }, now = q.run ? { path: [{ k: 'run', v: q.run, name: D.name ?? h.collections.concat(h.given).find(c => c.key === q.run)?.title ?? 'A collection' }] } : w;
        draw($('.one'), w, { ...o, show: ['kept', 'people'] }); draw($('.two'), w, { ...o, show: ['mood', 'about', 'more'] }); $('.way').replaceChildren(path(now, q, step)); const a = address(q), pinned = h.bar.some(x => x.pinned && x.at === a); $('.foot').hidden = !a || D.plain; $('.pin').textContent = pinned ? 'Take it out of the bar' : 'Keep it in the bar'; $('.pin').onclick = async () => { await fetch('/api/mine', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ do: pinned ? 'unpin' : 'pin', what: a }) }).catch(() => {}); D.home = null; D.go(D.q, true); redraw() }; $('.see').hidden = !library; $('.see').onclick = () => { box.close(); library(a) } }
    async function step(q) { if (await D.go(q) === false) return; D.q = q; D.name = null; redraw() }
    const pick = async x => { if (await D.go(x.q) === false) return; D.q = x.q; D.name = x.name; box.close() };
    async function type(same) { const text = D.typed; if (!same) { const all = await get('/api/places?q=' + encodeURIComponent(text)).catch(() => []); if (text !== D.typed) return; D.found = all } $('.way').replaceChildren(); $('.foot').hidden = true; $('.two').replaceChildren(); $('.one').replaceChildren(...(D.found.length ? results(D.found, D.at, pick) : [make('p', '', 'Nothing in your library is called that.')])); $('.one .at')?.scrollIntoView({ block: 'nearest' }) }
    Object.assign(D, { q: { ...q }, go, plain, home: null, typed: '', name: null }); field.value = ''; $('.one').replaceChildren(); $('.two').replaceChildren(); $('.way').replaceChildren(); $('.foot').hidden = true; const r = anchor.getBoundingClientRect(); box.style.setProperty('--x', Math.max(12, Math.min(innerWidth - 712, r.x - 24)) + 'px'); box.style.setProperty('--y', r.bottom + 6 + 'px'); field.disabled = !!finger; box.showModal(); field.disabled = false; if (!finger) field.focus(); redraw() }

  return { address, read, plus, draw, path, strip, steady, sheet, results, big, num, make, isOpen: () => !!D?.box.open };
})();
