// The same file, changed in two places at once: on this computer and on the website, or on two computers. base is what both began with, ours is what stands
// here, theirs is what stands there. What only one side touched is as that side has it. What both touched is as it is here, one field at a time.
import { read, write } from './set.mjs';

const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b), rows = t => (t ?? '').split('\n').filter(x => x.trim());
const blend = (b, o, t) => { if (eq(o, b)) return t; if (eq(t, b) || !o || !t) return o; const x = { ...t }; for (const k of new Set([...Object.keys(o), ...Object.keys(t)])) if (!eq(o[k], b?.[k])) { if (o[k] === undefined) delete x[k]; else x[k] = o[k] } return x };
// All the lines of one that the other does not have, as often as they are there more
const without = (a, b) => { const n = new Map(); for (const r of b) n.set(r, (n.get(r) ?? 0) + 1); return a.filter(r => { const k = n.get(r) ?? 0; if (k) n.set(r, k - 1); return !k }) };

// ---------- marks ----------
// Only ever longer. What was marked here since then goes behind what is there.
export const news = (base, ours) => without(rows(ours), rows(base));
export const joinMarks = (base, ours, theirs) => [...rows(theirs), ...without(news(base, ours), news(base, theirs))].map(r => r + '\n').join('');
// A cut that got another name takes its marks along: names says which, and for a song which landing became which.
export function renamed(row, names) {
  let m; try { m = JSON.parse(row) } catch { return row } const nth = (x, n) => (x.lands?.[n - 1] ?? n - 1) + 1, one = k => { const [, key, n] = String(k).match(/^(.*?)(?:~(\d+))?$/), x = names.get(key); return x ? x.key + (n ? `~${nth(x, +n)}` : '') : k };
  const over = w => { const p = String(w).match(/^(.*) > (\S+) (\d+)$/), x = p && names.get(p[2]); return p ? `${one(p[1])} > ${x ? `${x.key} ${nth(x, +p[3])}` : `${p[2]} ${p[3]}`}` : one(w) };
  return JSON.stringify({ ...m, ...(typeof m.what === 'string' ? { what: over(m.what) } : {}), ...Object.fromEntries(['voice', 'snug'].filter(k => typeof m[k] === 'string').map(k => [k, one(m[k])])) }) }

// ---------- what somebody comes back to ----------
export function joinPast(ours, theirs) {
  if (!theirs || ours === theirs) return ours; if (!ours) return theirs; const a = JSON.parse(ours), b = JSON.parse(theirs), key = x => `${x.title} ${x.by}`.toLowerCase(), most = (x, y) => ({ ...x, ...y, days: Math.max(x.days, y.days), ...(x.seen != null || y.seen != null ? { seen: Math.max(x.seen ?? 0, y.seen ?? 0) } : {}) });
  const all = k => { const m = new Map((b[k] ?? []).map(x => [key(x), x])); for (const x of a[k] ?? []) m.set(key(x), m.has(key(x)) ? most(m.get(key(x)), x) : x); return [...m.values()].sort((x, y) => y.days - x.days) }, late = [a.at, b.at].filter(Boolean).sort(), early = [a.since, b.since].filter(Boolean).sort();
  return JSON.stringify({ at: late.at(-1), since: early[0], songs: all('songs'), talks: all('talks'), channels: [...new Set([...b.channels ?? [], ...a.channels ?? []])] }, null, 1) }

// ---------- sets ----------
const NEAR = 3, hit = v => v.cuts.find(c => c.hit) ?? v.cuts[0], close = (a, b, by) => Math.abs(a - b) <= by;
const sameCuts = (a, b) => a.cuts.length === b.cuts.length && a.cuts.every((c, i) => c.src === b.cuts[i].src && close(c.a, b.cuts[i].a, .5) && close(c.b, b.cuts[i].b, .5));
// Two that came about apart from each other and are the same thing: a song by its video, a line by its seconds, an edit by its seconds and what it says.
const twin = { songs: (a, b) => a.src === b.src, voices: sameCuts, edits: (a, b) => sameCuts(a, b) && a.text === b.text };
const both = (a, b) => [...new Set([...a ?? [], ...b ?? []])];
// Gives the text of the set, and which names changed on the way.
export function joinSets(base, ours, theirs, name = 'mine') {
  const [B, O, T] = [base ?? '', ours, theirs].map(t => read(t, name)), out = read(theirs, name), names = new Map(), list = (s, kind) => kind === 'songs' ? Object.values(s.songs) : s[kind], get = (s, kind, key) => kind === 'songs' ? s.songs[key] : s[kind].find(v => v.key === key);
  const keys = s => ['songs', 'voices', 'edits'].flatMap(k => list(s, k).map(x => x.key)), there = new Set(keys(T)), taken = new Set([...there, ...keys(O)]), put = (kind, x) => { if (kind === 'songs') out.songs[x.key] = x; else { const i = out[kind].findIndex(v => v.key === x.key); if (i < 0) out[kind].push(x); else out[kind][i] = x } }, away = (kind, key) => { if (kind === 'songs') delete out.songs[key]; else out[kind] = out[kind].filter(v => v.key !== key) };
  // A song both have: the places it opens up at in both of them. Nobody lands twice in the same three seconds.
  const lands = (o, t) => { const all = t.lands.map(l => ({ ...l })), to = o.lands.map(l => { const i = all.findIndex(x => close(x.a, l.a, NEAR)); return i >= 0 ? i : all.push(o.bed === t.bed ? l : { ...l, bed: null }) - 1 }); return [all, to] };
  const point = x => { const y = { ...x }, to = o => { const n = names.get(o.song); return n ? { ...o, song: n.key, ...('land' in o ? { land: n.lands?.[o.land] ?? o.land } : {}) } : o }; if (y.on) y.on = y.on.map(to); for (const k of ['see', 'show', 'film']) if (y[k]) y[k] = to(y[k]); return y };
  for (const kind of ['songs', 'voices', 'edits']) {
    for (const o of list(O, kind)) {
      const b = get(B, kind, o.key), t = get(T, kind, o.key); if (b && eq(o, b)) continue;      // not touched here
      if (b) { put(kind, point(t && !eq(t, b) && kind === 'songs' && !eq(t.lands, b.lands) && !eq(o.lands, b.lands) ? { ...blend(b, o, t), lands: lands(t, o)[0] } : blend(b, o, t))); continue }
      if (t && eq(o, t)) continue; const old = t && twin[kind](o, t) ? t : list(T, kind).find(x => twin[kind](o, x) && !get(O, kind, x.key));
      if (old) {
        const x = { ...o, ...old }; for (const k of ['tags', 'feels']) if (x[k]) x[k] = both(old[k], o[k]); if (kind === 'songs') { const [all, to] = lands(o, old); x.lands = all; if (old.key !== o.key || to.some((n, i) => n !== i)) names.set(o.key, { key: old.key, lands: to }) } else { x.on = both(old.on.map(s => JSON.stringify(s)), point(o).on.map(s => JSON.stringify(s))).map(s => JSON.parse(s)); if (old.key !== o.key) names.set(o.key, { key: old.key }) }
        put(kind, x); continue }
      let key = o.key; if (there.has(key)) for (let n = 2; taken.has(key); n++) key = o.key + n; taken.add(key); if (key !== o.key) names.set(o.key, { key }); put(kind, point({ ...o, key }));
    }
    for (const b of list(B, kind)) if (!get(O, kind, b.key) && eq(get(T, kind, b.key), b)) away(kind, b.key);      // taken out here, not touched there
  }
  // A line over a song that is not there any more goes on without it.
  for (const v of [...out.voices, ...out.edits]) v.on = v.on.filter(o => o.song.includes('/') || out.songs[o.song] || !(O.songs[o.song] || T.songs[o.song] || B.songs[o.song]));
  for (const k of ['videos', 'media']) for (const id of new Set([...Object.keys(O[k]), ...Object.keys(T[k])])) { const x = blend(B[k][id], O[k][id], T[k][id]); if (x) out[k][id] = x; else delete out[k][id] }
  const used = new Set([...Object.values(out.songs).flatMap(s => [s.src, s.bed]), ...[...out.voices, ...out.edits].flatMap(v => v.cuts.map(c => c.src))]); for (const id of used) for (const k of ['videos', 'media']) { const x = id && (O[k][id] ?? T[k][id]); if (x) out[k][id] ??= x }
  if (O.title !== B.title && ours && base != null) out.title = O.title; for (const k of ['notes', 'facts']) if (!eq(O[k], B[k])) out[k] = both(T[k], O[k]);
  const told = new Set(); for (const x of [...Object.values(out.songs), ...out.voices, ...out.edits]) if (x.notes) { x.notes = x.notes.filter(n => !told.has(n) && told.add(n)); if (!x.notes.length) delete x.notes }
  return { text: write(out), names, bad: [...O.bad, ...T.bad] } }
