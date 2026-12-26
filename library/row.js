/* One row, in Flow and in the player of the website: a talk or a song with every cut in it. */
window.Row = (() => {
  /* The row of a talk or a song: its graph with every cut in it, and the one you are in. The more there are the thinner each one is, so that they stay apart. */
  const strip = (r, struck) => {
    const h = hill(r.curve), least = Math.min(1.3, 55/r.parts.length), here = r.parts.find(p => p.key === r.of), rect = (p, n, more) => `<rect x="${(p.a/r.dur*100).toFixed(2)}" width="${Math.max(n, (p.b - p.a)/r.dur*100).toFixed(2)}" ${more}/>`;
    return `<svg viewBox="0 0 100 34" preserveAspectRatio="none"><clipPath id="hill"><path d="${h}"/></clipPath><path d="${h}" class="hill"/><g clip-path="url(#hill)">${r.parts.map(p => rect(p, least, `height="30" class="${struck(p) ? 'struck' : 'lit'}" data-key="${p.key}"`)).join('')}</g>${here ? rect({ a: here.from ?? here.a, b: here.b }, 1.3, 'y="31.6" height="2.4" class="here"') : ''}</svg>` };

  /* What in a row goes by these words: its name, who says it, how it feels, a category. */
  const within = (r, words) => {
    const plain = t => t.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f\u2019'#]/g, ''), all = plain(words).split(/\s+/).filter(Boolean);
    return all.length ? r.parts.filter(p => { const t = plain([p.title, p.who, p.feel, ...p.tags ?? []].join(' ')); return all.every(w => t.includes(w)) }) : r.parts };

  /* What hit them: a pair of a line and a song each, and this one is in it. */
  const hit = hits => { const all = [...hits.keys()]; return p => all.some(k => k.startsWith(p.key + ' > ') || k.startsWith(` > ${p.key} `)) };

  /* A talk by what it is about: one line for each cut in it, in the order it is said, with who says it where more than one person talks. What hit them is rose. */
  const lines = (r, words, at, go, struck) => {
    const folk = new Set(r.parts.map(p => p.who)).size > 1, make = (tag, name, text) => { const e = document.createElement(tag); if (name) e.className = name; if (text) e.textContent = text; return e }, clock = t => [t/3600 | 0, (t/60 | 0) % 60, t % 60 | 0].map((n, i) => String(n).padStart(i ? 2 : 1, 0)).join(':').replace(/^0:0?/, '');
    return within(r, words).map((p, i) => { const li = make('li', i === at ? 'at' : ''), b = make('button', 'to' + (p.key === r.of ? ' on' : '') + (struck?.(p) ? ' struck' : '')); li.dataset.key = p.key; b.append(make('time', '', clock(p.from ?? p.a)), make('span', '', p.title)); if (folk) b.append(make('small', '', p.who)); b.onclick = () => go(p); li.append(b); return li }) };

  /* What stands for one of them: the frame of a line, or of a song. */
  const face = (r, key) => `/frames/${encodeURIComponent(r.kind === 'song' ? key + '-only' : 'v-' + key)}.jpg`;

  return { strip, within, lines, hit, face } })();
