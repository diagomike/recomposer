// A set is a text file: songs with the seconds they open up, lines from talks, and collections that put both in an order. One row, one fact,
// so two people can work on the same set and their changes still fit together. The rows are explained in sets/README.md.

// A video is the 11 letters YouTube has for it, or @name for a film, a clip or a song that lies on this computer (lib/film.mjs knows where).
const CUT = /^([.*])\s+(@?[\w-]+)\s+([\d.:]+)\s*-\s*([\d.:]+)((?:\s+\S+)*)$/, ID = /^([\w-]{11}|@[\w-]{1,40})$/;
export const SHAPES = ['square', 'wide', 'full'], TONES = ['plain', 'dark', 'grey', 'turn'];
// How long a cut may be, in seconds. A line that hits is often under ten. A thought that somebody works out takes what it takes: all together up to six
// minutes, the point of it up to one. A cut of a song has to run for a moment before it can come round again.
export const LONG = { hit: 60, talk: 360 }, SHORT = 4;
const secs = t => t.split(':').reduce((s, x) => s*60 + +x, 0);
const need = (ok, why) => { if (!ok) throw new Error(why) };
const list = t => t.split(',').map(x => x.trim().toLowerCase()).filter(Boolean);
// A category is a word or a few, in any script: #reasoning, #before a game. It is written small, so that it is the same one everywhere.
// A heading somebody made can be empty for now. What stands under LOOSE stands under no heading, because somebody wants it that way or has not said yet.
export const LOOSE = '-', tag = t => [...String(t ?? '').replace(/[#|,\s]+/g, ' ').trim().toLowerCase()].slice(0, 40).join('').trim();
// A cut as a link: ?cut=<video>_<from>-<to>_h<from>-<to>, in the order they play, h or the last one being what hits. Only ids and
// seconds stand in it, so a link can make nobody say anything. Older links go on with &over=, the song a line came in over back then. That is passed over.
const tenth = t => String(+Math.max(0, t).toFixed(1));
export const cutLink = (site, src, cuts) => `${site}?cut=${src}${cuts.map((c, i) => `_${c.hit && i < cuts.length - 1 ? 'h' : ''}${tenth(c.a)}-${tenth(c.b)}`).join('')}`;
export function readCut(link) {
  const t = String(link ?? ''), m = t.match(/[?&]cut=([\w-]{11})((?:_h?\d{1,5}(?:\.\d)?-\d{1,5}(?:\.\d)?){1,12})(?=&|#|\s|$)/); if (!m) return null;
  const parts = m[2].slice(1).split('_'), it = parts.findIndex(p => p[0] === 'h'), pieces = parts.map((p, i) => { const [a, b] = p.replace('h', '').split('-').map(Number); return { a, b, hit: i === (it < 0 ? parts.length - 1 : it) } }); if (pieces.some(p => !(p.b > p.a)) || pieces.reduce((n, p) => n + p.b - p.a, 0) > LONG.talk + 1) return null;
  return { src: m[1], pieces };
}
export const curve = heat => heat?.length ? heat.map(p => Math.round((p[1] ?? p)*35).toString(36)).join('') : '-';
export const heat = (text, dur) => !text || text === '-' ? [] : [...text].map((c, i) => [i*dur/text.length, parseInt(c, 36)/35]);
// What may stand behind a cut of an edit: is it heard (loud leads, low lies under the music), which point of the picture stands in the middle, how close.
const extra = (text, edit) => { const out = {}; for (const w of text.trim().split(/\s+/).filter(Boolean)) { const m = w.match(/^([xyz])(\d+(?:\.\d+)?)$/); need(edit && (m || w === 'loud' || w === 'low'), `cannot read "${w}"`); if (m) { need(m[1] === 'z' ? +m[2] >= 1 && +m[2] <= 4 : +m[2] <= 100, `${w} is too much`); out[m[1]] = +m[2] } else out.own = w } return out };

export const empty = (name = 'mine') => ({ name, title: name, songs: {}, voices: [], edits: [], runs: [], themes: [], known: {}, videos: {}, media: {}, notes: [], facts: [], bad: [] });
export function read(text, name = 'mine', file = `${name}.txt`) {
  const set = empty(name), said = new Set(); let now = null, notes = [];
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
        const m = rest.match(/^(\S+)\s+(\S+)\s+(.+)$/); need(m, 'a voice needs a name, a feeling and who is speaking'); need(!said.has(m[1]), `there is a second voice called ${m[1]}`); said.add(m[1]);
        set.voices.push(now = take({ key: m[1], feel: m[2], who: m[3], cuts: [], on: [] }));
      }
      else if (word === 'edit') { const [key, feel, ...more] = parts; need(key && feel && !more.length, 'an edit needs a name and a feeling'); need(!set.edits.some(e => e.key === key), `there is a second edit called ${key}`); set.edits.push(now = take({ key, feel, cuts: [], on: [] })) }
      // A collection: cuts of songs and talks in the order they are played, each a clip of its own. Below a step can stand others that may play in its place.
      else if (word === 'collection') { need(parts.length === 1 && rest, 'a collection needs a name, in one word'); need(!set.runs.some(r => r.key === rest), `there is a second collection called ${rest}`); set.runs.push(now = take({ key: rest, steps: [] })) }
      else if (word === 'step') { need(set.runs.includes(now), 'belongs to a collection'); need(rest && parts.length < 4, 'is the name of one cut, and a song if you like'); now.steps.push({ key: parts[0], ...(parts[1] ? { on: { song: parts[1], land: (+parts[2] || 1) - 1 } } : {}) }) }
      else if (word === 'or') { const s = set.runs.includes(now) && now.steps.at(-1), [k, on, ...more] = parts; need(s, 'stands below the step it can take the place of'); need(k && !more.length && (!on || on === 'plays'), 'is the name of one cut'); s.all ??= [s.key]; if (!s.all.includes(k)) s.all.push(k); if (on) s.key = k }
      else if (word === 'goes') { need(set.runs.includes(now) && rest === 'on', 'can only be goes on, in a collection'); now.goes = true }
      // Which categories belong together under one heading, for whoever looks for something among many of them.
      else if (word === 'theme') { const [name, tags] = rest.split(/\s*\|\s*/); need(name && tags !== undefined && !set.themes.some(t => t.name === name), 'a theme needs a name of its own and | its categories'); set.themes.push(take({ name, tags: list(tags) })) }
      // What is known about a video, cut or not: when it was, what it is, who is in it. A tune can say where it lands.
      else if (word === 'talk' || word === 'tune') {
        const [head, who, title, more = ''] = rest.split(/\s*\|\s*/), [id, dur, day, ...x] = (head ?? '').split(/\s+/), song = word === 'tune', form = song ? 'song' : x.shift(); need(ID.test(id) && +dur >= 0 && title && (day === '-' || /^\d{4}(-\d\d){0,2}$/.test(day)) && form, 'cannot read what is known about this video');
        set.known[id] = { id, kind: song ? 'song' : 'talk', dur: +dur, day: day === '-' ? '' : day, form: form === '-' ? '' : form, tags: list(x.join(' ')), people: song ? [who] : who.split(',').map(p => p.trim()).filter(Boolean), title, by: song ? who : more, ...(song && more ? { lands: more.split(/[\s,]+/).map(p => p.split('-').map(Number)).filter(([a, b]) => a >= 0 && b > a).map(([a, b]) => ({ a, b, bed: null })) } : {}) } }
      else if (word === 'video') { const m = rest.match(/^(\S+)\s+(\d+)\s+(\S+)\s+(.*?)\s*\|\s*(.*)$/); need(m && ID.test(m[1]), 'cannot read this video'); set.videos[m[1]] = { ...set.videos[m[1]], id: m[1], dur: +m[2], heat: heat(m[3], +m[2]), by: m[4], title: m[5] } }
      else if (word === 'board') { const [id, w, h, n, cols, rows, every, url] = parts; set.videos[id] = { ...set.videos[id], id, previews: { w: +w, h: +h, n: +n, cols: +cols, rows: +rows, every: +every, url } } }
      else if (word === 'level') { const [id, lkfs, ...bars] = parts; need(ID.test(id) && !isNaN(lkfs), 'cannot read this level'); (set.media[id] ??= {}).lkfs = +lkfs; set.media[id].bars = bars.length ? bars.map(Number) : [0, 0] }
      else if (word === 'notice') (set.media[parts[0]] ??= {}).notice = +parts[1];
      else if (word === '.' || word === '*') { const m = row.match(CUT), edit = set.edits.includes(now); need(m && now?.cuts && ID.test(m[2]), 'cannot read this cut'); const a = secs(m[3]), b = secs(m[4]); need(a < b, 'ends before it starts'); now.cuts.push({ src: m[2], a, b, hit: word === '*', ...extra(m[5], edit) }) }
      else if (!now) throw new Error('stands before any song or voice');
      else if (word === 'text' || word === 'then') { need(set.edits.includes(now), 'belongs to an edit'); now[word] = rest }
      else if (word === 'shape' || word === 'tone') { need(set.edits.includes(now) && (word === 'shape' ? SHAPES : TONES).includes(rest), `there is no ${word} called ${rest}`); now[word] = rest }
      else if (word === 'colour') { need(/^(#[0-9a-f]{6}|[a-z]{3,20})$/i.test(rest), 'not a colour'); now.colour = rest }
      else if (word === 'words') { need(rest === 'off', 'can only be off'); now.words = 'off' }
      else if (word === 'strong') now.strong = list(rest);
      else if (word === 'beat') { need(+rest >= 40 && +rest <= 240, 'is not a number of beats in a minute'); now.beat = +rest }
      else if (word === 'bed') { need(ID.test(rest), 'not a video'); now.bed = rest }
      else if (word === 'land' || word === 'only') { const [a, b] = parts[0].split('-').map(secs); need(a >= 0 && a < b, 'ends before it starts'); now[word === 'land' ? 'lands' : 'only'].push({ a, b, bed: parts[1] ? +parts[1] : null }) }
      else if (word === 'on') now.on.push({ song: parts[0], land: (+parts[1] || 1) - 1, ...(set.edits.includes(now) && +parts[2] ? { by: +parts[2] } : {}) });
      else if (['see', 'show', 'film'].includes(word)) now[word] = { song: parts[0], a: secs(parts[1]) };
      else if (word === 'crop') { need(+rest > 0 && +rest < .4, 'too much'); now.crop = +rest }
      else if (word === 'feel') now.feels = list(rest);
      else if (word === 'credit') now.credit = rest;
      else if (word === 'tags') now.tags = list(rest);
      else if (word === 'title') now.title = rest;
      else if (word === 'need') now.need = rest;
      else throw new Error('cannot read this row');
    } catch (e) { set.bad.push(`${file} row ${i + 1}: ${e.message}`) }
  });
  set.after = notes; return set;
}

const n2 = x => String(+x.toFixed(2)), span = x => `${n2(x.a)}-${n2(x.b)}`;
// Everything that can play in a step of a collection, in its order. key is the one that does. step makes one, and one alone needs no list.
export const allOf = s => s?.all ?? (s ? [s.key] : []), step = (all, plays) => ({ key: all.includes(plays) ? plays : all[0], ...(all.length > 1 ? { all } : {}) });

export function write(set) {
  const out = [], blank = () => out.length && out.at(-1) !== '' && out.push(''), put = (word, ...x) => out.push([word, ...x.filter(y => y !== '' && y != null)].join(' ')), notes = x => { if (x.notes?.length) { blank(); out.push(...x.notes) } };
  out.push(...set.notes ?? []); if (set.title !== set.name) put('set', set.title); blank();
  for (const s of Object.values(set.songs)) {
    notes(s); put('song', s.key, s.src, s.by, '|', s.title); if (s.feels?.length) put('feel', s.feels.join(', ')); if (s.tags?.length) put('tags', s.tags.join(', ')); if (s.credit) put('credit', s.credit); if (s.bed) put('bed', s.bed); if (s.beat) put('beat', s.beat);
    for (const x of s.lands) put('land', span(x), x.bed == null ? '' : n2(x.bed)); for (const x of s.only) put('only', span(x)); if (s.film) put('film', s.film.song, n2(s.film.a));
  }
  for (const v of set.voices) {
    blank(); notes(v); put('voice', v.key, v.feel, v.who); if (v.title) put('title', v.title); if (v.tags?.length) put('tags', v.tags.join(', ')); if (v.need) put('need', v.need);
    for (const c of v.cuts) put(c.hit ? '*' : '.', c.src, span(c)); for (const o of v.on) put('on', o.song, o.land + 1); for (const w of ['see', 'show']) if (v[w]) put(w, v[w].song, n2(v[w].a)); if (v.crop) put('crop', v.crop);
  }
  for (const e of set.edits ?? []) {
    blank(); notes(e); put('edit', e.key, e.feel); if (e.title) put('title', e.title); if (e.tags?.length) put('tags', e.tags.join(', ')); if (e.text) put('text', e.text); if (e.then) put('then', e.then);
    for (const c of e.cuts) put(c.hit ? '*' : '.', c.src, span(c), c.own, ...['x', 'y', 'z'].map(k => c[k] == null ? '' : k + n2(c[k]))); for (const o of e.on) put('on', o.song, o.land + 1, o.by ? n2(o.by) : '');
    if (e.shape && e.shape !== SHAPES[0]) put('shape', e.shape); if (e.tone && e.tone !== TONES[0]) put('tone', e.tone); if (e.words) put('words', e.words); if (e.strong?.length) put('strong', e.strong.join(', ')); if (e.colour) put('colour', e.colour);
  }
  for (const r of set.runs ?? []) { blank(); notes(r); put('collection', r.key); if (r.title) put('title', r.title); if (r.tags?.length) put('tags', r.tags.join(', ')); if (r.goes) put('goes', 'on'); for (const s of r.steps) { const [first, ...more] = s.all ?? [s.key]; put('step', first, ...(s.on ? [s.on.song, s.on.land + 1] : [])); for (const k of more) put('or', k, k === s.key ? 'plays' : '') } }
  blank(); for (const t of set.themes ?? []) { notes(t); put('theme', t.name, '|', t.tags.join(', ')) }
  blank(); for (const k of Object.values(set.known ?? {})) put(k.kind === 'song' ? 'tune' : 'talk', k.id, Math.round(k.dur), k.day || '-', ...(k.kind === 'song' ? [] : [k.form || '-']), k.tags.join(', '), '|', k.people.join(', '), '|', k.title, ...(k.kind === 'song' ? k.lands?.length ? ['|', k.lands.map(span).join(' ')] : [] : k.by ? ['|', k.by] : []));
  blank(); out.push(...set.facts ?? []); for (const v of Object.values(set.videos)) if (v.title) put('video', v.id, Math.round(v.dur), curve(v.heat), v.by, '|', v.title);
  for (const [id, m] of Object.entries(set.media)) { if ('lkfs' in m) put('level', id, m.lkfs, ...(m.bars?.some(b => b > .004) ? m.bars.map(b => b.toFixed(3)) : [])); if (m.notice) put('notice', id, m.notice) }
  for (const { id, previews: p } of Object.values(set.videos)) if (p) put('board', id, p.w, p.h, p.n, p.cols, p.rows, p.every, p.url);
  if (set.after?.length) { blank(); out.push(...set.after) }
  return out.join('\n').trimEnd() + '\n';
}

// What a set must be before it can play. words(id) gives the lines of a talk when they are known here.
export function check(set, words = () => null) {
  const bad = [...set.bad], where = x => `${set.name}: ${x.key}`, songs = set.songs, videos = set.videos;
  // A row that says how long it is and whose it is will do. How loud it is, the player finds out when it plays.
  const has = (id, x) => { if (!('lkfs' in (set.media[id] ?? {})) && !set.known?.[id]) bad.push(`${where(x)}: nothing is known about the video ${id}`) };
  for (const s of Object.values(songs)) {
    if (!s.lands.length && !s.only.length) bad.push(`${where(s)} has no second to land on`); if (s.key[0] !== '+') { has(s.src, s); if (s.bed) has(s.bed, s) }
    for (const x of [...s.lands, ...s.only]) { const dur = videos[s.src]?.dur || set.known?.[s.src]?.dur; if (dur && x.b > dur + 1) bad.push(`${where(s)}: ${span(x)} is outside the video`); if (x.b - x.a < SHORT - .01) bad.push(`${where(s)}: ${span(x)} is too short to land in`) }
    if (s.film && !songs[s.film.song]) bad.push(`${where(s)} borrows a picture from ${s.film.song}, which is not here`);
  }
  for (const v of set.voices) {
    const hits = v.cuts.filter(c => c.hit), long = v.cuts.reduce((n, c) => n + c.b - c.a, 0); if (hits.length !== 1) bad.push(`${where(v)} needs one line that lands`); else if (hits[0].b - hits[0].a > LONG.hit) bad.push(`${where(v)}: ${Math.round(hits[0].b - hits[0].a)} seconds is long for the line that lands`);
    if (long > LONG.talk) bad.push(`${where(v)} runs ${Math.round(long)} seconds`);
    for (const o of v.on) if (!songs[o.song]?.lands[o.land]) bad.push(`${where(v)} lands in ${o.song} ${o.land + 1}, which is not here`);
    for (const w of ['see', 'show']) if (v[w] && !songs[v[w].song]) bad.push(`${where(v)} borrows a picture from ${v[w].song}, which is not here`);
    for (const c of v.cuts) {
      has(c.src, v); const dur = videos[c.src]?.dur; if (dur && c.b > dur + 1) bad.push(`${where(v)}: ${span(c)} is outside the video`);
      // a cut may start or stop inside a line, never inside a word
      // The first word after a pause is given too early, because the pause is counted to it, and nobody knows how long the last one is.
      for (const l of words(c.src) ?? []) for (const edge of [c.a, c.b]) if (!l.t.startsWith('[') && l.a + .45 < edge && edge < Math.min(l.b - .25, (l.w?.at(-1) ?? l.b) + .3) && Math.min(...(l.w?.length ? l.w : [l.a]).map(w => Math.abs(edge - w))) > .12) bad.push(`${where(v)}: ${n2(edge)} cuts into a word`);
    }
  }
  for (const e of set.edits ?? []) {
    const hits = e.cuts.filter(c => c.hit), long = e.cuts.reduce((n, c) => n + c.b - c.a, 0); if (hits.length !== 1) bad.push(`${where(e)} needs one piece, and only one, that the song lands on`); if (long > 170) bad.push(`${where(e)} runs ${Math.round(long)} seconds`); if ((e.text?.length ?? 0) > 160 || (e.then?.length ?? 0) > 160) bad.push(`${where(e)}: the text is too long to read`);
    for (const o of e.on) if (!o.song.includes('/') && !songs[o.song]?.lands[o.land]) bad.push(`${where(e)} lands in ${o.song} ${o.land + 1}, which is not here`);      // world/believer is a song of another set
    for (const c of e.cuts) { has(c.src, e); const dur = videos[c.src]?.dur; if (dur && c.b > dur + 1) bad.push(`${where(e)}: ${span(c)} is outside the video`); if (c.b - c.a < .2) bad.push(`${where(e)}: ${span(c)} is too short to see`) }
  }
  return [...new Set(bad)];
}
