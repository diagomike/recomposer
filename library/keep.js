/* Where a cut belongs is chosen in one sheet: every collection with its picture and a tick, a new one by its name, and the categories. A press puts it in, and the next
   one takes it out again. A cut can be in as many of them as you like, and it stays where it came from. */
window.Keep = (() => {
  const { make, num } = Ways, art = pic => `/frames/${encodeURIComponent(pic)}.jpg`, plain = t => t.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f#]/g, ''), name = t => t.replace(/[|\s]+/g, ' ').trim();
  const post = (u, v) => fetch(u, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(v) }).then(async r => { const d = await r.json().catch(() => null); if (!r.ok || !d) throw Object.assign(new Error(d?.error ?? 'That did not work. Try it once more.'), { enter: d?.enter }); return d }), collect = v => post('/api/collect', v);

  // o: of (the key) or keys (many of them), say(text) for what went wrong, done() after a change, finger, anchor (what it stands at), below (where the picture ends, that stays in sight on a phone), more: [[text, does]] for what else can be done
  let D = null;
  function sheet(o) {
    if (D?.box.open) return D.box.close();
    if (!D) { const box = make('dialog', 'ways'); box.id = 'put'; box.setAttribute('aria-label', 'Put it in'); box.innerHTML = '<div class="top"><input aria-label="Find one, or make a new one" autocomplete="off" spellcheck="false" maxlength="80"><button class="shut" aria-label="Close">×</button></div><div class="body"></div><div class="foot"></div>'; document.body.append(box); D = { box, $: s => box.querySelector(s), field: box.querySelector('input') };
      box.onclick = e => { if (e.target === box) box.close() }; D.$('.shut').onclick = () => box.close(); for (const w of ['wheel', 'touchstart', 'touchend', 'pointermove']) box.addEventListener(w, e => e.stopPropagation(), { passive: true }); window.Press?.pull(box); D.field.oninput = () => { D.at = D.field.value.trim() ? 0 : -1; list() };
      box.addEventListener('keydown', e => { e.stopPropagation(); const all = [...D.$('.body').querySelectorAll('.pick')]; if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); D.at = Math.max(0, Math.min(all.length - 1, D.at + (e.key === 'ArrowDown' ? 1 : -1))); list(); D.$('.at')?.scrollIntoView({ block: 'nearest' }) } else if (e.key === 'Enter' && e.target === D.field && all[Math.max(0, D.at)]) { e.preventDefault(); all[Math.max(0, D.at)].click() } }) }
    const { box, field, $ } = D; Object.assign(D, { o, now: null, first: null, did: new Map(), at: -1, all: false }); field.value = ''; field.placeholder = 'Find a collection'; $('.body').replaceChildren(); $('.foot').replaceChildren(...(o.more ?? []).map(([text, does]) => { const b = make('button', '', text); b.onclick = () => { box.close(); does() }; return b }));
    const r = o.anchor.getBoundingClientRect(), low = r.y > innerHeight/2; box.style.setProperty('--x', Math.max(12, Math.min(innerWidth - 392, r.x + r.width/2 - 190)) + 'px'); box.classList.toggle('low', low); box.style.setProperty('--below', Math.min(o.below ?? 0, innerHeight - 300) + 'px'); box.style.setProperty('--y', (low ? innerHeight - r.y + 10 : r.bottom + 8) + 'px'); field.disabled = !!o.finger; box.showModal(); field.disabled = false; if (!o.finger) field.focus(); load() }
  async function load() { const { o } = D, now = await post('/api/of', { keys: o.keys ?? [o.of] }).catch(() => null); if (D.o !== o || !D.box.open) return; if (!now) { D.box.close(); return o.say('That did not work. Try it once more.') } D.first ??= { order: now.runs.map(c => c.key), tags: new Set(now.tags.filter(t => t.in).map(t => t.name)) }; D.now = now; list() }
  // What it is in stands first, and the order holds while you tick, so that nothing moves away under the hand. Of many, some can be in there already: one press
  // puts the others in, and the next one takes out only those.
  function list() {
    // Whoever types a # means a category
    const { o, $, field, now } = D, sharp = /^\s*#/.test(field.value), typed = name(field.value.replace(/^[\s#]+/, '')), want = plain(typed), is = t => plain(t).includes(want), rows = []; if (!now) return; const { keys, runs, tags, feel } = now, many = keys.length;
    const line = (text, cls, does) => { const b = make('button', cls + (rows.length === D.at ? ' at' : '')); b.append(make('span', '', text)); b.onclick = does; rows.push(b); return b };
    const tick = (text, n, on, does, still) => { const b = line(text, 'pick', does); b.append(make('small', '', on && on < many ? `${num(on)} of ${num(many)}` : num(n))); b.setAttribute('aria-pressed', !on ? 'false' : on < many ? 'mixed' : 'true'); if (still) { b.disabled = true; b.title = 'This is how it feels' } return b }, fresh = (text, does) => line(text, 'pick new', does);
    const done = async (p, clear) => { try { const r = await p; window.Feel?.land(); if (clear) { field.value = ''; D.at = -1; D.first = null } o.done?.(r); await load(); return r } catch (e) { o.say(e.message) } };
    const turn = (id, on, put, take) => async () => { const all = on === many, some = all ? D.did.get(id) ?? keys : keys; D.did.delete(id); const r = await done(all ? take(some) : put(keys)); if (!all && on && r?.changed?.length) D.did.set(id, r.changed) };
    const at = k => D.first?.order.indexOf(k) ?? -1, sorted = [...runs].sort((a, b) => at(a.key) - at(b.key)).filter(c => !sharp && is(c.title)), some = want || D.all ? sorted : sorted.slice(0, 7), out = [], h = t => out.push(make('h3', '', t));
    if (!typed && !sharp) out.push(fresh('New collection', () => { field.placeholder = 'Its name'; field.focus() }));
    out.push(...some.map(c => { const b = tick(c.title, c.n, c.in, turn('run ' + c.key, c.in, keys => collect({ do: 'put', key: c.key, keys }), keys => collect({ do: 'take', key: c.key, keys }))), i = new Image(); i.alt = ''; if (c.pic) i.src = art(c.pic); b.prepend(i); return b })); if (sorted.length > some.length) { const b = make('button', 'all', `All ${sorted.length}`); b.onclick = () => { D.all = true; list() }; out.push(b) }
    if (typed && !sharp && !runs.some(c => plain(c.title) === want)) out.push(fresh(`New collection: ${typed}`, () => done(collect({ do: 'make', title: typed, keys }), true))); if (!runs.length && !typed) out.push(make('p', '', `The first collection is made with ${many > 1 ? 'these' : 'this one'} in it.`));
    const first = D.first?.tags ?? new Set(), shown = want ? tags.filter(t => is(t.name)).slice(0, 8) : tags.filter(t => t.in || first.has(t.name)), low = typed.toLowerCase(), sort = v => post('/api/category', v); if (shown.length || want) h('Categories'); out.push(...shown.map(t => tick('#' + t.name, t.n, t.in, turn('tag ' + t.name, t.in, keys => sort({ do: 'put', name: t.name, keys }), keys => sort({ do: 'take', name: t.name, keys })), t.name === feel))); if (typed && !tags.some(t => t.name === low)) out.push(fresh(`New category: #${low}`, () => done(sort({ do: 'put', name: low, keys }), true)));
    const y = $('.body').scrollTop; $('.body').replaceChildren(...out); $('.body').scrollTop = y }

  // Whoever holds one of a list of cuts, or presses it with the other button of a mouse, has the sheet for it. at(target): the element of the one that is meant, with its key in
  // data-key. done(e, key): what changes there.
  function holds(el, { at, done, ...o }) {
    const does = (x, y, t) => { const e = at(t), of = e.dataset.key; sheet({ ...o, of, done: () => done?.(e, of), anchor: Press.spot(x, y), finger: matchMedia('(pointer: coarse)').matches }) }; Press.on(el, { bare: true, ok: t => !!at(t), tap: () => false, hold: does, menu: does }) }

  return { sheet, holds, collect, isOpen: () => !!D?.box.open };
})();
