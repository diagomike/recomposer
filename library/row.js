/* One row, in Flow and in the player of the website: a talk or a song with every cut in it. */
window.Row = (() => {
  /* The row of a talk or a song: its graph with every cut in it, and the one you are in. The more there are the thinner each one is, so that they stay apart. */
  // name: a second one on the same page needs a name of its own for its outline.
  const strip = (r, struck, name = 'hill') => {
    const h = hill(r.curve), least = Math.min(1.3, 55/r.parts.length), here = r.parts.find(p => p.key === r.of), rect = (p, n, more) => `<rect x="${(p.a/r.dur*100).toFixed(2)}" width="${Math.max(n, (p.b - p.a)/r.dur*100).toFixed(2)}" ${more}/>`;
    return `<svg viewBox="0 0 100 34" preserveAspectRatio="none"><clipPath id="${name}"><path d="${h}"/></clipPath><path d="${h}" class="hill"/><g clip-path="url(#${name})">${r.parts.map(p => rect(p, least, `height="30" class="${struck(p) ? 'struck' : 'lit'}" data-key="${p.key}"`)).join('')}</g>${here ? rect({ a: here.from ?? here.a, b: here.b }, 1.3, 'y="31.6" height="2.4" class="here"') : ''}</svg>` };

  /* What in a row goes by these words: its name, who says it, how it feels, a category. */
  const within = (r, words) => {
    const plain = t => t.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f\u2019'#]/g, ''), all = plain(words).split(/\s+/).filter(Boolean);
    return all.length ? r.parts.filter(p => { const t = plain([p.title, p.who, p.feel, ...p.tags ?? []].join(' ')); return all.every(w => t.includes(w)) }) : r.parts };

  /* Whether one of them hit somebody, from the marks they left. */
  const hit = hits => { const all = [...hits.keys()]; return p => all.some(k => k.startsWith(p.key + ' > ') || k.startsWith(` > ${p.key} `)) };

  return { strip, within, hit } })();
