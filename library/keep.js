/* Saving is one press. Where it belongs is said afterwards, or never: the collections it fits best stand ready in one line, everything else in a sheet. A cut can
   be in as many collections and categories as you like, and it stays where it came from. */
window.Keep = (() => {
  const { make, num, big } = Ways, get = u => fetch(u).then(r => r.ok ? r.json() : Promise.reject(new Error('That did not work. Try it once more.')));
  const post = (u, v) => fetch(u, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(v) }).then(async r => { const d = await r.json().catch(() => null); if (!r.ok || !d) throw Object.assign(new Error(d?.error ?? 'That did not work. Try it once more.'), { enter: d?.enter }); return d });
  const collect = v => post('/api/collect', v), plain = t => t.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f#]/g, ''), name = t => t.replace(/[|\s]+/g, ' ').trim();

  // ---------- the line after saving ----------
  // It stays a few seconds, and as long as somebody is at it. o: of (the key), say(text) for what went wrong, open() for the sheet, box if it has a place of its own
  let L = null;
  async function saved(o) {
    if (!L) { L = make('div'); L.id = 'saved'; L.setAttribute('role', 'status'); (o.box ?? document.body).append(L); const stay = on => { clearTimeout(L.t); if (!on) L.t = setTimeout(hide, 3500) }; L.onpointerenter = () => stay(true); L.onpointerleave = () => stay(false); L.onfocusin = () => stay(true); L.onfocusout = () => stay(false) }
    const d = await get('/api/collections?of=' + encodeURIComponent(o.of)).catch(() => null); if (!d || o.still?.() === false) return; const had = d.all.filter(c => c.in), all = d.all.filter(c => !c.in).slice(0, 3);
    const into = c => async () => { try { const r = await collect({ do: 'put', key: c.key, keys: [o.of] }); L.replaceChildren(make('span', '', `In ${r.title} now.`), act('Take it out', async () => { await collect({ do: 'take', key: c.key, keys: [o.of] }).catch(e => o.say(e.message)); hide() })); wait(4000); o.done?.() } catch (e) { hide(); o.say(e.message) } }, act = (text, f) => { const b = make('button', '', text); b.onclick = e => { e.currentTarget.blur(); f() }; return b };
    L.replaceChildren(make('span', '', !all.length ? 'Saved.' : had.length ? 'Saved. Also put it in' : 'Saved. Put it in'), ...all.map(c => act(c.title, into(c))), act(d.all.length ? 'Somewhere else' : 'Put it in a collection', () => { hide(); o.open() })); L.classList.add('on'); wait(7000) }
  const wait = ms => { clearTimeout(L.t); L.t = setTimeout(hide, ms) }, hide = () => { if (!L) return; clearTimeout(L.t); L.classList.remove('on') };

  // ---------- the sheet ----------
  // o: of (the key) or keys (many of them), say, done(), finger, anchor, more: [[text, does]] for what else can be done with it
  let D = null;
  function sheet(o) {
    if (D?.box.open) return D.box.close(); hide();
    if (!D) { const box = make('dialog', 'ways'); box.id = 'put'; box.setAttribute('aria-label', 'Put it in'); box.innerHTML = '<div class="top"><input placeholder="Find one, or make a new one" aria-label="Find one, or make a new one" autocomplete="off" spellcheck="false" maxlength="80"><button class="shut" aria-label="Close">×</button></div><div class="body"></div><div class="foot"></div>'; document.body.append(box); D = { box, $: s => box.querySelector(s), field: box.querySelector('input') };
      box.onclick = e => { if (e.target === box) box.close() }; D.$('.shut').onclick = () => box.close(); for (const w of ['wheel', 'touchstart', 'touchend', 'pointermove']) box.addEventListener(w, e => e.stopPropagation(), { passive: true }); D.field.oninput = () => { D.at = D.field.value.trim() ? 0 : -1; list() };
      box.addEventListener('keydown', e => { e.stopPropagation(); const all = [...D.$('.body').querySelectorAll('.pick')]; if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); D.at = Math.max(0, Math.min(all.length - 1, D.at + (e.key === 'ArrowDown' ? 1 : -1))); list(); D.$('.at')?.scrollIntoView({ block: 'nearest' }) } else if (e.key === 'Enter' && e.target === D.field && all[Math.max(0, D.at)]) { e.preventDefault(); all[Math.max(0, D.at)].click() } }) }
    const { box, field, $ } = D; Object.assign(D, { o, now: null, first: null, did: new Map(), at: -1, all: false }); field.value = ''; $('.body').replaceChildren(); $('.foot').replaceChildren(...(o.more ?? []).map(([text, does]) => { const b = make('button', '', text); b.onclick = () => { box.close(); does() }; return b }));
    const r = o.anchor.getBoundingClientRect(), low = r.y > innerHeight/2; box.style.setProperty('--x', Math.max(12, Math.min(innerWidth - 392, r.x + r.width/2 - 190)) + 'px'); box.classList.toggle('low', low); box.style.setProperty('--y', (low ? innerHeight - r.y + 10 : r.bottom + 8) + 'px'); field.disabled = !!o.finger; box.showModal(); field.disabled = false; if (!o.finger) field.focus(); load() }
  async function load() { const { o } = D, now = await post('/api/of', { keys: o.keys ?? [o.of] }).catch(() => null); if (D.o !== o || !D.box.open) return; if (!now) { D.box.close(); return o.say('That did not work. Try it once more.') } D.first ??= { order: now.runs.map(c => c.key), tags: new Set(now.tags.filter(t => t.in).map(t => t.name)) }; D.now = now; list() }
  // What it is in stands first, and the order holds while you tick, so that nothing moves away under the hand. Of many, some can be in there already: one press
  // puts the others in, and the next one takes out only those.
  function list() {
    // Whoever types a # means a category
    const { o, $, field, now } = D, sharp = /^\s*#/.test(field.value), typed = name(field.value.replace(/^[\s#]+/, '')), want = plain(typed), is = t => plain(t).includes(want), rows = []; if (!now) return; const { keys, runs, tags, feel } = now, many = keys.length;
    const tick = (text, n, on, does, still) => { const b = make('button', 'pick' + (rows.length === D.at ? ' at' : ''), text); if (n != null) b.append(make('small', '', on && on < many ? `${num(on)} of ${num(many)}` : num(n))); b.setAttribute('aria-pressed', !on ? 'false' : on < many ? 'mixed' : 'true'); if (still) { b.disabled = true; b.title = 'This is how it feels' } b.onclick = does; rows.push(b); return b }, done = async (p, clear) => { try { const r = await p; if (clear) { field.value = ''; D.at = -1; D.first = null } o.done?.(r); await load(); return r } catch (e) { o.say(e.message) } };
    const turn = (id, on, put, take) => async () => { const all = on === many, some = all ? D.did.get(id) ?? keys : keys; D.did.delete(id); const r = await done(all ? take(some) : put(keys)); if (!all && on && r?.changed?.length) D.did.set(id, r.changed) };
    const at = k => D.first?.order.indexOf(k) ?? -1, sorted = [...runs].sort((a, b) => at(a.key) - at(b.key)).filter(c => !sharp && is(c.title)), some = want || D.all ? sorted : sorted.slice(0, 7), out = [], h = t => out.push(make('h3', '', t));
    if (some.length || want) { if (some.length) h('Collections'); out.push(...some.map(c => tick(c.title, c.n, c.in, turn('run ' + c.key, c.in, keys => collect({ do: 'put', key: c.key, keys }), keys => collect({ do: 'take', key: c.key, keys }))))) } if (sorted.length > some.length) { const b = make('button', 'all', `All ${sorted.length}`); b.onclick = () => { D.all = true; list() }; out.push(b) }
    if (typed && !sharp && !runs.some(c => plain(c.title) === want)) out.push(tick(`New collection: ${typed}`, null, 0, () => done(collect({ do: 'make', title: typed, keys }), true))); if (!runs.length && !typed) out.push(make('p', '', `Type a name, and the first collection is made with ${many > 1 ? 'these' : 'this one'} in it.`));
    const first = D.first?.tags ?? new Set(), shown = want ? tags.filter(t => is(t.name)).slice(0, 8) : tags.filter(t => t.in || first.has(t.name)), low = typed.toLowerCase(), sort = v => post('/api/category', v); if (shown.length || want) h('Categories'); out.push(...shown.map(t => tick('#' + t.name, t.n, t.in, turn('tag ' + t.name, t.in, keys => sort({ do: 'put', name: t.name, keys }), keys => sort({ do: 'take', name: t.name, keys })), t.name === feel))); if (typed && !tags.some(t => t.name === low)) out.push(tick(`New category: #${low}`, null, 0, () => done(sort({ do: 'put', name: low, keys }), true)));
    const y = $('.body').scrollTop; $('.body').replaceChildren(...out); $('.body').scrollTop = y }

  return { saved, hide, sheet, collect, isOpen: () => !!D?.box.open };
})();
