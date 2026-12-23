// A set is a text file: songs with the second they land on, and lines from talks that come in over them. One row, one fact,
// so two people can work on the same set and their changes still fit together. The rows are explained in sets/README.md.

const CUT = /^([.*])\s+([\w-]{11})\s+([\d.:]+)\s*-\s*([\d.:]+)$/, ID = /^[\w-]{11}$/;
const secs = t => t.split(':').reduce((s, x) => s*60 + +x, 0);
const need = (ok, why) => { if (!ok) throw new Error(why) };
const list = t => t.split(',').map(x => x.trim().toLowerCase()).filter(Boolean);
// A category is a word or a few, in any script: #reasoning, #before a game. It is written small, so that it is the same one everywhere.
export const tag = t => [...String(t ?? '').replace(/[#|,\s]+/g, ' ').trim().toLowerCase()].slice(0, 40).join('').trim();
// A cut as a link: ?cut=<video>_<from>-<to>_h<from>-<to>, in the order they play, h or the last one being what hits, and &over=<video>_<second> for the song it
// comes in over. Only ids and seconds stand in it, so a link can make nobody say anything.
const tenth = t => String(+Math.max(0, t).toFixed(1));
export const cutLink = (site, src, cuts, over) => `${site}?cut=${src}${cuts.map((c, i) => `_${c.hit && i < cuts.length - 1 ? 'h' : ''}${tenth(c.a)}-${tenth(c.b)}`).join('')}${over ? `&over=${over.src}_${tenth(over.a)}` : ''}`;
export function readCut(link) {
  const t = String(link ?? ''), m = t.match(/[?&]cut=([\w-]{11})((?:_h?\d{1,5}(?:\.\d)?-\d{1,5}(?:\.\d)?){1,12})(?=&|#|\s|$)/), o = t.match(/[?&]over=([\w-]{11})_(\d{1,5}(?:\.\d)?)(?=&|#|\s|$)/); if (!m) return null;
  const parts = m[2].slice(1).split('_'), it = parts.findIndex(p => p[0] === 'h'), pieces = parts.map((p, i) => { const [a, b] = p.replace('h', '').split('-').map(Number); return { a, b, hit: i === (it < 0 ? parts.length - 1 : it) } }); if (pieces.some(p => !(p.b > p.a)) || pieces.reduce((n, p) => n + p.b - p.a, 0) > 171) return null;
  return { src: m[1], pieces, over: o ? { src: o[1], a: +o[2] } : null };
}
export const curve = heat => heat?.length ? heat.map(p => Math.round((p[1] ?? p)*35).toString(36)).join('') : '-';
export const heat = (text, dur) => !text || text === '-' ? [] : [...text].map((c, i) => [i*dur/text.length, parseInt(c, 36)/35]);

export function read(text, name = 'mine') {
  const set = { name, title: name, songs: {}, voices: [], videos: {}, media: {}, notes: [], facts: [], bad: [] }; let now = null, notes = [];
  const take = x => { if (notes.length) x.notes = notes; notes = []; return x };
  text.split(/\r?\n/).forEach((line, i) => {
    const row = line.trim(); if (!row) return; if (row[0] === '#') return void notes.push(row);
    const at = row.search(/\s/), word = at < 0 ? row : row.slice(0, at), rest = at < 0 ? '' : row.slice(at).trim(), parts = rest.split(/\s+/);
    if (['video', 'board', 'level', 'notice'].includes(word) && notes.length) { set.facts.push(...notes); notes = [] }
    try {
      if (word === 'set') { set.title = rest; set.notes = notes; notes = [] }
      else if (word === 'song') {
        const m = rest.match(/^(\S+)\s+(\S+)\s+(.*?)\s*\|\s*(.*)$/); need(m && ID.test(m[2]), 'a song needs a name, a video, who and | the title'); need(!set.songs[m[1]], `there is a second song called ${m[1]}`);
        now = set.songs[m[1]] = take({ key: m[1], src: m[2], by: m[3], title: m[4], lands: [], only: [], yours: m[1][0] !== '+' });
      }
      else if (word === 'voice') {
        const m = rest.match(/^(\S+)\s+(\S+)\s+(.+)$/); need(m, 'a voice needs a name, a feeling and who is speaking'); need(!set.voices.some(v => v.key === m[1]), `there is a second voice called ${m[1]}`);
        set.voices.push(now = take({ key: m[1], feel: m[2], who: m[3], cuts: [], on: [] }));
      }
      else if (word === 'video') { const m = rest.match(/^(\S+)\s+(\d+)\s+(\S+)\s+(.*?)\s*\|\s*(.*)$/); need(m && ID.test(m[1]), 'cannot read this video'); set.videos[m[1]] = { ...set.videos[m[1]], id: m[1], dur: +m[2], heat: heat(m[3], +m[2]), by: m[4], title: m[5] } }
      else if (word === 'board') { const [id, w, h, n, cols, rows, every, url] = parts; set.videos[id] = { ...set.videos[id], id, previews: { w: +w, h: +h, n: +n, cols: +cols, rows: +rows, every: +every, url } } }
      else if (word === 'level') { const [id, lkfs, ...bars] = parts; need(ID.test(id) && !isNaN(lkfs), 'cannot read this level'); (set.media[id] ??= {}).lkfs = +lkfs; set.media[id].bars = bars.length ? bars.map(Number) : [0, 0] }
      else if (word === 'notice') (set.media[parts[0]] ??= {}).notice = +parts[1];
      else if (word === '.' || word === '*') { const m = row.match(CUT); need(m && now?.cuts, 'cannot read this cut'); const a = secs(m[3]), b = secs(m[4]); need(a < b, 'ends before it starts'); now.cuts.push({ src: m[2], a, b, hit: word === '*' }) }
      else if (!now) throw new Error('stands before any song or voice');
      else if (word === 'bed') { need(ID.test(rest), 'not a video'); now.bed = rest }
      else if (word === 'land' || word === 'only') { const [a, b] = parts[0].split('-').map(secs); need(a >= 0 && a < b, 'ends before it starts'); now[word === 'land' ? 'lands' : 'only'].push({ a, b, bed: parts[1] ? +parts[1] : null }) }
      else if (word === 'on') now.on.push({ song: parts[0], land: (+parts[1] || 1) - 1 });
      else if (['see', 'show', 'film'].includes(word)) now[word] = { song: parts[0], a: secs(parts[1]) };
      else if (word === 'crop') { need(+rest > 0 && +rest < .4, 'too much'); now.crop = +rest }
      else if (word === 'feel') now.feels = list(rest);
      else if (word === 'credit') now.credit = rest;
      else if (word === 'tags') now.tags = list(rest);
      else if (word === 'title') now.title = rest;
      else if (word === 'need') now.need = rest;
      else throw new Error('cannot read this row');
    } catch (e) { set.bad.push(`${name}.txt row ${i + 1}: ${e.message}`) }
  });
  set.after = notes; return set;
}

const n2 = x => String(+x.toFixed(2)), span = x => `${n2(x.a)}-${n2(x.b)}`;
export function write(set) {
  const out = [], blank = () => out.length && out.at(-1) !== '' && out.push(''), put = (word, ...x) => out.push([word, ...x.filter(y => y !== '' && y != null)].join(' ')), notes = x => { if (x.notes?.length) { blank(); out.push(...x.notes) } };
  out.push(...set.notes ?? []); if (set.title !== set.name) put('set', set.title); blank();
  for (const s of Object.values(set.songs)) {
    notes(s); put('song', s.key, s.src, s.by, '|', s.title); if (s.feels?.length) put('feel', s.feels.join(', ')); if (s.tags?.length) put('tags', s.tags.join(', ')); if (s.credit) put('credit', s.credit); if (s.bed) put('bed', s.bed);
    for (const x of s.lands) put('land', span(x), x.bed == null ? '' : n2(x.bed)); for (const x of s.only) put('only', span(x)); if (s.film) put('film', s.film.song, n2(s.film.a));
  }
  for (const v of set.voices) {
    blank(); notes(v); put('voice', v.key, v.feel, v.who); if (v.title) put('title', v.title); if (v.tags?.length) put('tags', v.tags.join(', ')); if (v.need) put('need', v.need);
    for (const c of v.cuts) put(c.hit ? '*' : '.', c.src, span(c)); for (const o of v.on) put('on', o.song, o.land + 1); for (const w of ['see', 'show']) if (v[w]) put(w, v[w].song, n2(v[w].a)); if (v.crop) put('crop', v.crop);
  }
  blank(); out.push(...set.facts ?? []); for (const v of Object.values(set.videos)) if (v.title) put('video', v.id, Math.round(v.dur), curve(v.heat), v.by, '|', v.title);
  for (const [id, m] of Object.entries(set.media)) { if ('lkfs' in m) put('level', id, m.lkfs, ...(m.bars?.some(b => b > .004) ? m.bars.map(b => b.toFixed(3)) : [])); if (m.notice) put('notice', id, m.notice) }
  for (const { id, previews: p } of Object.values(set.videos)) if (p) put('board', id, p.w, p.h, p.n, p.cols, p.rows, p.every, p.url);
  if (set.after?.length) { blank(); out.push(...set.after) }
  return out.join('\n').trimEnd() + '\n';
}

// What a set must be before it can play. words(id) gives the lines of a talk when they are known here.
export function check(set, words = () => null) {
  const bad = [...set.bad], where = x => `${set.name}: ${x.key}`, songs = set.songs, videos = set.videos;
  const has = (id, x) => { if (!('lkfs' in (set.media[id] ?? {}))) bad.push(`${where(x)}: nothing is known about the video ${id}`) };
  for (const s of Object.values(songs)) {
    if (!s.lands.length && !s.only.length) bad.push(`${where(s)} has no second to land on`); if (s.key[0] !== '+') { has(s.src, s); if (s.bed) has(s.bed, s) }
    for (const x of [...s.lands, ...s.only]) { const dur = videos[s.src]?.dur; if (dur && x.b > dur + 1) bad.push(`${where(s)}: ${span(x)} is outside the video`); if (x.b - x.a < 8) bad.push(`${where(s)}: ${span(x)} is too short to land in`) }
    if (s.film && !songs[s.film.song]) bad.push(`${where(s)} borrows a picture from ${s.film.song}, which is not here`);
  }
  for (const v of set.voices) {
    const hits = v.cuts.filter(c => c.hit), long = v.cuts.reduce((n, c) => n + c.b - c.a, 0); if (hits.length !== 1) bad.push(`${where(v)} needs one line that lands`); else if (hits[0].b - hits[0].a > 24) bad.push(`${where(v)}: ${Math.round(hits[0].b - hits[0].a)} seconds is long for the line that lands`);
    if (long > 170) bad.push(`${where(v)} runs ${Math.round(long)} seconds`);
    for (const o of v.on) if (!songs[o.song]?.lands[o.land]) bad.push(`${where(v)} lands in ${o.song} ${o.land + 1}, which is not here`);
    for (const w of ['see', 'show']) if (v[w] && !songs[v[w].song]) bad.push(`${where(v)} borrows a picture from ${v[w].song}, which is not here`);
    for (const c of v.cuts) {
      has(c.src, v); const dur = videos[c.src]?.dur; if (dur && c.b > dur + 1) bad.push(`${where(v)}: ${span(c)} is outside the video`);
      // a cut may start or stop inside a line, never inside a word
      for (const l of words(c.src) ?? []) for (const edge of [c.a, c.b]) if (!l.t.startsWith('[') && l.a + .25 < edge && edge < l.b - .25 && Math.min(...(l.w?.length ? l.w : [l.a]).map(w => Math.abs(edge - w))) > .12) bad.push(`${where(v)}: ${n2(edge)} cuts into a word`);
    }
  }
  return [...new Set(bad)];
}
