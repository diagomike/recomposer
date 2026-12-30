/* Categories and the headings they stand under, for whoever puts them in order: all of them on one page, and what can be done with the one you are in. Nothing
   here touches a cut. Taking a category away leaves everything that was in it where it is. */
const Sorts = (() => {
  const sort = v => post('/api/category', v), head = v => post('/api/heading', v), LOOSE = '-', free = q => q.tag === 'free music';
  // Every change says how it was before, so it can be had back in one press.
  const undo = (f, r) => () => f({ do: 'back', back: r.back }).then(() => show(), trouble), stay = q => { L.q = q; history.replaceState(history.state, '', '/library?' + Ways.address(q)); return show(true) };
  const move = (name, under) => sort({ do: 'under', name, under }).then(async r => { await show(); say(r.under ? `${big(name)} stands under ${r.under} now.` : `${big(name)} stands under no heading now.`, 'Undo', undo(sort, r)) }, trouble);

  // ---------- all of them ----------
  function page(d) {
    // Headings stand by their name, so that none of them moves away while somebody sorts
    d.heads.sort((a, b) => a.name.localeCompare(b.name)); const box = $('#rows'), n = d.heads.reduce((n, h) => n + h.tags.length, d.loose.length); let held = null;
    heading('Categories', n ? `${many(n, 'category', 'categories')} under ${many(d.heads.length, 'heading')}. ${finger ? 'Open one to put it under another heading.' : 'Pull one onto another heading to move it.'}` : '', act('New category', () => named('Its name', '', name => sort({ do: 'make', name }).then(r => visit({ tag: r.name }), trouble)), 'main new'), act('New heading', () => named('Its name', '', name => head({ do: 'make', name }).then(r => { show(); say(r.had ? `${r.name} is there already.` : `${r.name} is there. Pull categories onto it.`) }, trouble))));
    const word = t => { const b = act(big(t.name), () => visit({ tag: t.name })); b.append(el('small', '', t.n ? Ways.num(t.n) : 'empty')); if (t.name === 'free music') return b; b.draggable = true; b.ondragstart = e => { held = t.name; e.dataTransfer.effectAllowed = 'move'; box.classList.add('pulling') }; b.ondragend = () => { held = null; box.classList.remove('pulling') }; return b };
    const block = (name, n, tags, to) => { const s = el('section', 'sorted'), h = el('h2'), p = el('div', 'words'); if (to) { const b = act(name, () => visit({ theme: name })); if (n) b.append(el('small', '', Ways.num(n))); h.append(b) } else h.textContent = name; p.append(...tags.map(word)); if (!tags.length) p.append(el('span', '', 'Nothing stands here yet.')); s.append(h, p);
      s.ondragover = e => { if (!held || tags.some(t => t.name === held)) return; e.preventDefault(); s.classList.add('here') }; s.ondragleave = e => s.contains(e.relatedTarget) || s.classList.remove('here'); s.ondrop = e => { e.preventDefault(); s.classList.remove('here'); if (held) move(held, to ? name : LOOSE) }; return s };
    box.append(...d.heads.map(h => block(h.name, h.n, h.tags, true)), ...(d.loose.length || d.heads.length ? [block('Under no heading', 0, d.loose)] : [])); if (!n && !d.heads.length) box.append(el('p', 'empty', 'A category is a word for what several cuts have in common: a subject, a way of arguing, an hour of the day. Make one here, or press the plus on any cut.')) }

  // ---------- the one you are in ----------
  // The place of one category or one heading, and nothing else chosen: what can be done with it
  function tools() {
    const { q, home, ways } = L, k = Object.keys(q); if (k.length !== 1) return null;
    if (q.theme) return { does: [act('Rename', () => named('Its name', q.theme, to => head({ do: 'name', name: q.theme, to }).then(async r => { await stay({ theme: r.name }); say(`It is called ${r.name} now.`, 'Undo', () => head({ do: 'back', back: r.back }).then(() => stay(q), trouble)) }, trouble))), act('Take the heading away', () => head({ do: 'away', name: q.theme }).then(async r => { await visit({}, { see: 'categories' }); say(`The heading is gone. ${r.n === 1 ? 'Its category stands' : 'Its categories stand'} under none now.`, 'Bring it back', undo(head, r)) }, trouble))] };
    if (!q.tag || q.tag.includes(',') || free(q)) return null; const name = q.tag, under = el('label', 'under-it'), s = el('select'), now = ways?.under ?? ''; s.append(new Option('no heading', LOOSE, false, !now), ...home.heads.map(h => new Option(h, h, false, h === now)), new Option('a new heading', '+')); under.append('Under', s);
    s.onchange = () => s.value === '+' ? (s.value = now || LOOSE, named('The new heading', '', to => move(name, to))) : move(name, s.value);
    return { under, empty: 'It is empty. Press “Add cuts” and choose what belongs in here.', add: act('Add cuts', () => { Pick.start({ tag: name }); visit({}) }, ways?.n.cuts || ways?.n.songs ? '' : 'main'), does: [act('Rename', () => named('Its name', name, to => sort({ do: 'name', name, to }).then(async r => { await stay({ tag: r.name }); say(r.had ? `${big(r.name)} was there already, so the two are one now.` : `It is called ${r.name} now.`, 'Undo', () => sort({ do: 'back', back: r.back }).then(() => stay(q), trouble)) }, trouble))),
      act('Delete', () => sort({ do: 'away', name }).then(async r => { await visit({}, { see: 'categories' }); say(`${big(name)} is gone.${r.changed.length ? ` ${r.changed.length === 1 ? 'The cut that was in it is' : `The ${many(r.changed.length, 'cut')} that were in it are`} still in your library.` : ''}`, 'Bring it back', undo(sort, r)) }, trouble))] } }
  return { page, tools };
})();
