// All sets as one library, and the part of it you want to listen to.
import { curve, tag } from './set.mjs';

// Which feelings sit well together under one song.
const CLOSE = { alive: ['fight', 'love', 'beyond'], love: ['alive', 'loss', 'calm'], loss: ['love', 'beyond', 'calm'], fight: ['alive'], calm: ['beyond', 'love', 'loss'], beyond: ['calm', 'alive', 'loss'], joy: ['alive', 'love'] };
// Every song with a credit is in the category for free music by itself. It lies under voices, and comes alone only when somebody asks for it or has saved it.
export const FEELS = Object.keys(CLOSE), FREE = 'free music', quiet = s => !!s.credit && s.set !== 'mine';
const hash = t => { let h = 2166136261; for (const c of t) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return (h >>> 0)/2**32 };
const round = x => Math.round(x*100)/100;

// What you put into a category yourself, or took out of it, goes over what the set says.
const mix = (said, own) => own ? [...new Set([...said.filter(t => own.get(t) !== false), ...[...own].flatMap(([t, on]) => on ? [t] : [])])] : said;

export function gather(sets, tags = new Map()) {
  const all = { sets: [], songs: {}, voices: [], edits: [], media: {}, videos: {} };
  for (const s of [...sets].reverse()) { for (const [id, m] of Object.entries(s.media)) all.media[id] = { ...all.media[id], ...m }; for (const [id, v] of Object.entries(s.videos)) all.videos[id] = { ...all.videos[id], ...v } }
  for (const s of sets) {
    const front = s.name === 'mine' ? '' : s.name + '/', key = k => k[0] === '+' ? '+' + front + k.slice(1) : front + k, far = x => x && { ...x, song: key(x.song) };
    all.sets.push({ name: s.name, title: s.title, ships: s.ships }); const songs = {}, placed = {};
    for (const v of s.voices) for (const o of v.on) (placed[o.song] ??= []).push(v.feel);
    for (const x of Object.values(s.songs)) { const k = key(x.key), feels = x.feels ?? [...new Set(placed[x.key] ?? (x.only.length ? ['joy'] : []))]; songs[k] = { ...x, key: k, set: s.name, feels, film: far(x.film), groups: [...x.lands, ...x.only].map((_, i) => mix([...new Set([...feels, ...x.tags ?? [], ...x.credit ? [FREE] : []])], tags.get(`${k}~${i + 1}`))) } }
    for (const v of s.voices) all.voices.push({ ...v, key: key(v.key), set: s.name, tags: mix(v.tags ?? [], tags.get(key(v.key))).filter(t => t !== v.feel), on: v.on.map(far).filter(o => songs[o.song]?.lands[o.land]), see: far(v.see), show: far(v.show) });
    for (const e of s.edits ?? []) all.edits.push({ ...e, key: key(e.key), set: s.name, on: e.on.map(o => o.song.includes('/') ? o : far(o)) });
    Object.assign(all.songs, songs);
  }
  for (const e of all.edits) e.on = e.on.filter(o => all.songs[o.song]?.lands[o.land]);
  for (const m of Object.values(all.media)) m.bars ??= [0, 0];
  // The same song in two sets is shown once, the way the first set has it, and yours is the first.
  const first = new Map(); for (const s of Object.values(all.songs)) if (s.key[0] !== '+') { if (!first.has(s.src)) first.set(s.src, s.set); s.again = first.get(s.src) !== s.set }
  return all;
}

// A voice that has no song yet gets three that feel like it, best your own. A voice from someone else's set is laid over your songs
// first. Where none of yours fits, or none can be had without its singer, music steps in that is free to use and names who made it.
// Always the same three for the same voice, as long as the songs are the same.
export function pair(all, hits = new Map()) {
  const songs = Object.values(all.songs).filter(s => s.lands.length && s.key[0] !== '+'), free = songs.filter(s => s.credit), sung = songs.filter(s => !s.credit), own = sung.filter(s => s.set === 'mine'), lent = sung.filter(s => s.set === 'world'), clear = s => s.bed || s.credit;
  const fits = (v, s) => { const f = s.feels; return f[0] === v.feel ? 3 : f.includes(v.feel) ? 2.6 : (CLOSE[v.feel] ?? []).some(x => f.includes(x)) ? 1 : 0 };
  // Lines of the same talk come over different songs, and so do lines that stand next to each other.
  const inTalk = new Map(), lately = [], talk = v => v.cuts.find(c => c.hit)?.src ?? v.cuts[0].src, near = v => [...(inTalk.get(talk(v)) ?? []), ...lately], paired = v => { const k = v.on[0]?.song, t = talk(v); if (!k) return; inTalk.set(t, [...(inTalk.get(t) ?? []), k]); lately.push(k); if (lately.length > 3) lately.shift() };
  const best = (v, from, n) => {
    const heard = near(v);
    const long = v.cuts.reduce((t, c) => t + c.b - c.a, 0), room = l => Math.min(1, (l.bed ?? l.a)/(long > 60 ? long : Math.min(long, 40)));      // under a whole speech best a song that lasts as long
    return from.map(s => { const land = s.lands.map((l, i) => [room(l) + hash(v.key + s.key + i)*.4, i]).sort((a, b) => b[0] - a[0])[0]; return [fits(v, s) + land[0]*.6 + hash(v.key + s.key) + (clear(s) ? .8 : 0) - heard.filter(k => k === s.key).length*.9, { song: s.key, land: land[1] }] }).sort((a, b) => b[0] - a[0]).slice(0, n).map(x => x[1]) };
  const under = (v, from) => { const good = from.filter(s => fits(v, s) >= (clear(s) ? 1 : 2.6)), first = best(v, good, 3), more = first.length < 3 ? best(v, free.filter(s => fits(v, s)), 3 - first.length) : []; return first.length + more.length ? [...first, ...more] : best(v, from.length ? from : songs, 3) };
  for (const v of all.voices) {
    if (v.set !== 'mine' && own.length) v.on = [...under(v, own), ...v.on]; else if (!v.on.length) v.on = under(v, own.length ? own : lent.length ? lent : sung);
    const hit = [...hits.keys()].filter(k => k.startsWith(v.key + ' > ')).map(k => k.slice(v.key.length + 3).match(/^(\S+) (\d+)$/)).filter(m => m && all.songs[m[1]]?.lands[m[2] - 1]).map(m => ({ song: m[1], land: m[2] - 1 }));
    if (hit.length) { const same = (a, b) => a.song === b.song && a.land === b.land; if (!v.on.some(o => hit.some(h => same(h, o)))) v.on = [...hit, ...v.on] }
    paired(v);
  }
  return all;
}

// The ones you asked for. set, kind (music or talks), feel (a feeling or any other category), src (one video), by (an artist or a show), keys, hit
// (what hit you). A song comes with the numbers of the places in it that belong there.
export function pick(all, q, standing) {
  const many = x => x ? String(x).split(',').filter(Boolean) : null, set = many(q.set), feel = many(q.feel)?.map(tag), src = many(q.src), keys = many(q.keys), by = q.by?.toLowerCase();
  const inside = groups => !feel || groups.some(g => feel.includes(g)), hits = standing.hits, struck = v => [...hits.keys()].some(k => k.startsWith(v.key + ' > ')), whose = id => all.videos[id]?.by?.toLowerCase();
  const voices = q.kind === 'music' ? [] : all.voices.filter(v => (!set || set.includes(v.set)) && inside([v.feel, ...v.tags]) && (!src || v.cuts.some(c => src.includes(c.src))) && (!keys || keys.includes(v.key)) && (!by || v.who.toLowerCase().includes(by) || v.cuts.some(c => whose(c.src)?.includes(by))) && (!q.hit || struck(v)));
  const songs = q.kind === 'talks' ? [] : Object.values(all.songs).filter(s => s.key[0] !== '+' && (!s.again || set || keys || q.hit) && (!quiet(s) || set || src || keys || by || q.hit || feel?.some(f => !s.feels.includes(f))) &&
    (!set || set.includes(s.set)) && (!src || src.includes(s.src)) && (!keys || keys.includes(s.key)) && (!by || s.by.toLowerCase().includes(by)) && (!q.hit || [...hits.keys()].some(k => k.startsWith(` > ${s.key} `) || k.startsWith(` > ${s.key}~`)))).flatMap(s => { const at = s.groups.flatMap((g, i) => inside(g) ? [i] : []); return at.length ? [{ s, at }] : [] });
  return { voices, songs };
}

// Where a cut stands among the others of its talk: where it hits. A whole speech stands where it begins, before the single lines out of it.
const begins = v => { const h = v.cuts.find(c => c.hit) ?? v.cuts[0], p = v.cuts[v.cuts.indexOf(h) - 1]; return p?.src === h.src && p.b - p.a > 60 && Math.abs(h.a - p.b) < 3 ? p.a : h.a };

// What the player reads. Without a choice it is your own set just as it is written, or the world's while you have none.
export function feed(sets, q, standing) {
  const plain = !Object.keys(q).length, all = pair(gather(sets, standing.tags), standing.hits), mine = x => x.set === 'mine', home = all.voices.some(mine) || Object.values(all.songs).some(mine) ? 'mine' : 'world';
  const { voices, songs } = pick(all, plain ? { set: home } : q, standing), out = {}, said = v => v.cuts.find(c => c.hit) ?? v.cuts[0];
  const add = k => { const s = all.songs[k]; if (!s || out[k]) return; out[k] = { ...s, only: [] }; if (s.film) add(s.film.song) };
  if (plain) {
    // Your set as it is, and what hit you in somebody else's, which is yours from then on.
    for (const s of Object.values(all.songs)) if (s.set === home) { out[s.key] = { ...s }; if (s.film) add(s.film.song) }
    for (const v of all.voices) if (v.set !== home && [...standing.hits.keys()].some(k => k.startsWith(v.key + ' > '))) voices.push(v);
  } else {
    // Hits of the same talk stand together, in the order they are said.
    const turn = new Map(); for (const v of voices) if (!turn.has(said(v).src)) turn.set(said(v).src, turn.size); voices.sort((a, b) => turn.get(said(a).src) - turn.get(said(b).src) || begins(a) - begins(b));
    // You come into a talk with what hit you in it, or else where people go back to most. The first minutes are always watched most, so they do not count.
    const from = new Map(); for (const v of voices) { const { src, a, b } = said(v), x = all.videos[src] ?? {}, n = x.heat?.length ?? 0, h = [...standing.hits.keys()].some(k => k.startsWith(v.key + ' > ')) ? 9 : n && a > .06*x.dur ? Math.max(...x.heat.slice(Math.floor(a/x.dur*n), Math.ceil(b/x.dur*n) + 1).map(p => p[1])) : 0; if (h > (from.get(src)?.h ?? 0)) from.set(src, { h, v }) }
    for (const { v } of from.values()) v.top = true;
  }
  for (const v of voices) { for (const o of v.on) add(o.song); for (const w of ['see', 'show']) if (v[w]) add(v[w].song) }
  if (!plain) {
    for (const s of Object.values(all.songs)) if (s.set === home && s.lands.length && s.key[0] !== '+') add(s.key);       // to play with in Keys
    // A song stands by itself at every second it lands on.
    for (const { s, at } of songs) for (const i of at) { const k = `${s.key}~${i + 1}`, l = [...s.lands, ...s.only][i]; out[k] = { key: k, src: s.src, by: s.by, title: s.title, lands: [], only: [l], yours: s.yours, feels: s.feels, groups: [s.groups[i]], set: s.set, credit: s.credit } }
  }
  // The player cannot play a voice with no song to land in, and stands still if it gets one.
  const heard = voices.filter(v => v.on.length), media = {}; for (const id of [...heard.flatMap(v => v.cuts.map(c => c.src)), ...Object.values(out).flatMap(s => [s.src, s.bed])]) if (id && all.media[id]) media[id] = all.media[id];
  return { songs: out, voices: heard, media };
}

// Which second of which video shows what an edit is about. The names are the ones the player asks for.
export function scene(all, name) {
  let m;
  if (m = name.match(/^([ve])-(.+)$/)) {
    const v = all.voices.find(v => v.key === m[2]); if (!v) return null; const c = v.cuts.find(c => c.hit); if (m[1] === 'v' || !v.on.length) return [c.src, c.a + 1];
    const s = all.songs[v.on[0].song], show = v.show ?? s.film; return show ? [all.songs[show.song].src, show.a + 3] : [s.src, s.lands[v.on[0].land].a + 3];
  }
  if (m = name.match(/^(.+)~(\d+)-only$/)) { const s = all.songs[m[1]], l = s && [...s.lands, ...s.only][m[2] - 1]; return l ? [s.src, l.a + 3] : null }
  if (m = name.match(/^(.+)-(\d+|only)$/)) { const s = all.songs[m[1]], l = s && (m[2] === 'only' ? s.only[0] ?? s.lands[0] : s.lands[m[2] - 1]); return l ? [s.src, l.a + 3] : null }
  return null;
}

// The library page: every song and every talk with its replay graph and what is lit in it.
export function shelf(sets, standing, known) {
  const all = pair(gather(sets, standing.tags), standing.hits), sources = new Map(), struck = k => [...standing.hits.keys()].some(h => h.startsWith(k + ' > ') || h.startsWith(` > ${k} `) || h.startsWith(` > ${k}~`));
  const at = (id, kind, set) => { if (!sources.has(id)) { const v = all.videos[id] ?? {}, k = v.title ? v : known(id) ?? v; sources.set(id, { id, kind, sets: [], title: k.title ?? '', by: k.by ?? '', dur: k.dur ?? 0, curve: curve(k.heat), parts: [] }) } const s = sources.get(id); if (set && !s.sets.includes(set)) s.sets.push(set); return s };
  for (const v of all.voices) { const hit = v.cuts.find(c => c.hit), from = begins(v); at(hit.src, 'talk', v.set).parts.push({ key: v.key, set: v.set, a: hit.a, b: hit.b, ...(from < hit.a ? { from: round(from) } : {}), lead: v.cuts.filter(c => !c.hit && c.src === hit.src).map(c => [c.a, c.b]), title: v.title ?? '', who: v.who, feel: v.feel, tags: v.tags, more: v.need ?? '', song: v.on[0]?.song, hit: struck(v.key) }) }
  for (const s of Object.values(all.songs)) { if (s.key[0] === '+') continue; const x = at(s.src, 'song', s.set); if (s.again) { if (struck(s.key)) for (const p of x.parts) p.hit = true; continue } x.title = s.title; x.by = s.by; x.key = s.key; x.feels = s.feels; if (quiet(s)) x.quiet = true; for (const [i, l] of [...s.lands, ...s.only].entries()) x.parts.push({ key: `${s.key}~${i + 1}`, set: s.set, a: l.a, b: l.b, lead: [], title: s.title, who: s.by, feel: s.feels[0] ?? 'joy', tags: s.groups[i].filter(t => t !== s.feels[0]), hit: struck(s.key) }) }
  for (const [id, kind] of standing.added) { const v = known(id); if (v) at(id, kind ?? (v.music && v.dur < 900 ? 'song' : 'talk'), 'mine') }
  for (const s of sources.values()) { s.parts.sort((a, b) => (a.from ?? a.a) - (b.from ?? b.a)); for (const p of s.parts) { p.a = round(p.a); p.b = round(p.b) } if (s.kind === 'talk') s.who = s.parts[0]?.who ?? '' }
  return { sets: all.sets, feels: FEELS, sources: [...sources.values()] };
}
// What somebody asks Claude about: one hit, one place in a song, or all of a talk. In the words both of them know it by.
export function about({ key, src }, sources) {
  const s = sources.find(s => key ? s.parts.some(p => p.key === key) : s.id === src); if (!s) return src ? { src } : null; const p = key && s.parts.find(p => p.key === key);
  return { src: s.id, key: p?.key, title: p?.title || s.title, who: p?.who || s.who || s.by, at: p ? Math.floor(p.a) : undefined }; }
// Every category with how much is in it: the ones you used last, then the large ones, your own before those of others, and the feelings at the end, since they stand in view everywhere.
export function groups(sources, standing) {
  const all = new Map(), last = t => { const i = standing.lately?.indexOf(t) ?? -1; return i < 0 ? 1e9 : i };
  for (const s of sources) for (const p of s.parts) for (const t of new Set([p.feel, ...p.tags].filter(t => !s.quiet || !s.feels.includes(t)))) { const g = all.get(t) ?? { name: t, n: 0, yours: false, feeling: FEELS.includes(t) }; g.n++; g.yours ||= p.set === 'mine' || !!standing.tags?.get(p.key)?.get(t); all.set(t, g) }
  return [...all.values()].sort((a, b) => last(a.name) - last(b.name) || a.feeling - b.feeling || b.n + 15*b.yours - a.n - 15*a.yours || a.name.localeCompare(b.name));
}
