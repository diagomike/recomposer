/* Several at once. "Choose several" stands in every place: from then on a press takes a cut instead of playing it, on a whole talk everything of it that belongs
   here, and the line at the bottom says what can happen with them. "Add cuts" is the same the other way round, there it is said first where they go. What waits in
   the library is chosen the same way. */
const Pick = (() => {
  // all: what is chosen, a cut by its key, a video that waits by its id with what has to be known to bring it in. rows: the cuts of a whole talk, once somebody asked
  let P = null; const cuts = n => many(n, 'cut'), keys = () => [...P.all.keys()], waits = () => L.see === 'waiting', name = x => x.title ?? big(x.tag);
  // The one category or collection this place is about
  const place = () => L.q.run ? L.run?.mine && { run: L.run.key, title: L.run.title } : /^[^,]+$/.test(L.q.tag ?? '') && L.q.tag !== 'free music' ? { tag: L.q.tag } : null;
  function start(to) { P = { all: new Map(), rows: new Map(), to, far: !to && waits(), last: null }; paint() }
  function stop() { P = null; paint() }
  function turn(items) { const on = items.every(([k]) => P.all.has(k)); for (const [k, x] of items) on ? P.all.delete(k) : P.all.set(k, x); paint() }

  // ---------- choosing ----------
  const thing = e => [e.dataset.key ?? e.dataset.far, e.thing], all = () => $$('#rows :is([data-key], [data-far])');
  addEventListener('click', e => {
    if (!P || !e.target.closest('#rows')) return; const it = e.target.closest('[data-key], [data-far]'), row = !it && e.target.closest('.pic, .name') && e.target.closest('[data-src]'); if (!it && !row) return; e.preventDefault(); e.stopPropagation();
    if (it) { const list = all(), i = list.indexOf(it), k = list.indexOf(P.last), some = e.shiftKey && k >= 0 ? list.slice(Math.min(i, k), Math.max(i, k) + 1).filter(x => !P.all.has(thing(x)[0]) || x === it) : [it]; P.last = it; return some.length > 1 ? (some.forEach(x => P.all.set(...thing(x))), paint()) : turn([thing(it)]) }
    const { src } = row.dataset, at = P; (P.rows.has(src) ? Promise.resolve() : get(`/api/keys?${Ways.address({ ...L.q, src })}`).then(d => at.rows.set(src, d.keys))).then(() => P === at && turn(P.rows.get(src).map(k => [k])), trouble) }, true);
  addEventListener('keydown', e => { if (!P || e.key !== 'Escape' || $('#list').hidden || $('dialog[open]')) return; e.preventDefault(); e.stopImmediatePropagation(); stop() }, true);
  // What is chosen looks like it, on whatever has been drawn since
  function paint() {
    if (P && !P.to && P.far !== waits()) P = null; $('#list').classList.toggle('choosing', !!P); $('#list').classList.toggle('adding', !!P?.to); const seen = (e, on) => { e.classList.toggle('chosen', on); const b = $('button', e); P ? b.setAttribute('aria-pressed', on) : b.removeAttribute('aria-pressed') };
    for (const e of all()) seen(e, !!P?.all.has(thing(e)[0])); for (const e of $$('#rows [data-src]')) { const own = P?.rows.get(e.dataset.src); seen(e, !!own?.length && own.every(k => P.all.has(k))) } line() }

  // ---------- what can be done with them ----------
  function line() {
    const box = $('#pick'), sign = P && JSON.stringify([P.to, P.far, place(), L.q.kind]); box.hidden = !P; if (!P) { document.body.style.removeProperty('--bar'); return box.replaceChildren() } const n = P.all.size;
    if (box.dataset.sign !== sign || !box.children.length) { box.dataset.sign = sign; const at = place(), does = el('div', 'does'), add = (text, f, cls) => { const b = act(text, f, cls); b.dataset.some = ''; does.append(b); return b };
      if (P.to) add(`Put them in ${name(P.to)}`, put, 'main'); else if (P.far) { L.q.kind === 'talks' ? add('Let Claude cut them', claude, 'main') : add('Add them', bring, 'main'); if (L.q.far) add('Take them off the list', off) }
      else { const b = add('Put them in…', () => Keep.sheet({ keys: keys(), anchor: b, finger, say, done: () => L.stale = true }), 'main'); if (at) add('Take them out', () => out(at)); add('Delete', away).dataset.away = '' }
      const every = act('All in here', everything, 'every'), end = el('div', 'does'); end.append(every, act(P.to ? 'Not now' : 'Done', () => { const to = P.to; stop(); if (to) visit(to.run ? { run: to.run } : { tag: to.tag }); else if (L.stale) { L.stale = false; show() } })); box.replaceChildren(el('output'), does, end) }
    $('output', box).textContent = n ? `${Ways.num(n)} chosen` : P.to ? `Choose what belongs in ${name(P.to)}` : P.far ? 'Choose the ones you mean' : 'Choose the cuts you mean'; for (const b of $$('[data-some]', box)) b.disabled = !n; $('.every', box).hidden = !$('#head h1') || !Object.keys(L.q).length;
    // A song goes as a whole. Its single places are taken out where it is.
    document.body.style.setProperty('--bar', box.offsetHeight + 'px'); const songs = new Set(keys().filter(k => /~\d+$/.test(k)).map(k => k.replace(/~\d+$/, ''))).size, rest = keys().filter(k => !/~\d+$/.test(k)).length, b = $('[data-away]', box); if (b) b.textContent = songs ? `Delete ${[many(songs, 'song'), rest && cuts(rest)].filter(Boolean).join(' and ')}` : NARROW.matches ? 'Delete' : 'Delete from the library' }
  // Everything in this place, or nothing of it when it is chosen already. A collection and a short list are there as a whole.
  async function everything() { const at = P; try { const d = L.q.run || (waits() && !L.q.far) ? null : await get('/api/keys?' + Ways.address(L.q)); if (P !== at) return; if (d?.more) return say(`That is ${many(d.more, 'video')} at once. Narrow it down first.`); turn(d ? d.keys.map(k => [k, d.things?.[k]]) : (L.q.run ? $$('#rows .step') : all()).map(thing)) } catch (e) { trouble(e) } }
  const undo = (text, back) => () => back().then(() => show(), trouble), done = f => async () => { try { await f() } catch (e) { trouble(e) } };
  const put = done(async () => { const { to } = P, own = keys(), r = to.tag ? await post('/api/category', { do: 'put', name: to.tag, keys: own }) : await Keep.collect({ do: 'put', key: to.run, keys: own }), n = r.changed.length, had = own.length - n - (r.lost?.length ?? 0); stop(); visit(to.tag ? { tag: to.tag } : { run: to.run });
    say(n ? `${cuts(n)} put in ${name(to)}.${had > 0 ? ` ${had} ${had === 1 ? 'was' : 'were'} in there already.` : ''}` : 'They were all in there already.', n && 'Undo', undo('', () => to.tag ? post('/api/category', { do: 'back', back: r.back }) : Keep.collect({ do: 'take', key: to.run, keys: r.changed }))) });
  const out = at => done(async () => { const own = keys(), r = at.tag ? await post('/api/category', { do: 'take', name: at.tag, keys: own }) : await Keep.collect({ do: 'take', key: at.run, keys: own }); P.all.clear(); await show(); say(`${cuts(r.changed.length)} taken out of ${name(at)}.`, 'Undo', undo('', () => at.tag ? post('/api/category', { do: 'back', back: r.back }) : Keep.collect({ do: 'back', ...r.back }))) })();
  const away = done(async () => { const own = [...new Set(keys().map(k => k.replace(/~\d+$/, '')))], r = await post('/api/drop', { keys: own }), stays = new Set(r.lost.map(x => x.key)); for (const k of keys()) if (!stays.has(k.replace(/~\d+$/, ''))) P.all.delete(k); await show(); say([r.all.length && `${Ways.num(r.all.length)} deleted.`, stays.size && `${stays.size} ${stays.size === 1 ? 'belongs' : 'belong'} to a set that comes with the app, and ${stays.size === 1 ? 'stays' : 'stay'}.`].filter(Boolean).join(' '), r.all.length && 'Bring them back', undo('', () => post('/api/restore', { all: r.all }))) });
  // ---------- what waits ----------
  const bring = done(async () => { const n = P.all.size; await post('/api/line', { things: [...P.all.values()] }); stop(); say(`${many(n, 'song')} ${n === 1 ? 'is on its' : 'are on their'} way.`) });
  const claude = () => { const all = keys(); if (all.length > 60) return say('Claude can take 60 of them at once.'); stop(); askClaude(`Read ${all.length === 1 ? 'this talk' : 'these talks'} whole${all.length === 1 ? '' : ', one after the other'}, and cut every concept in ${all.length === 1 ? 'it' : 'them'}, each with its build-up and its hit: ${all.map(id => 'https://youtu.be/' + id).join(' ')}`) };
  const off = done(async () => { const r = await post('/api/about', { do: 'away', ids: keys() }); P.all.clear(); await show(); say(`${many(r.n, 'video')} off the list.`, 'Put them back', undo('', () => post('/api/about', { do: 'back', ...r.back }))) });

  return { start, stop, paint, on: () => !!P, take: k => P && turn([[k]]), button: () => act('Choose several', () => start(), 'choose') };
})();
