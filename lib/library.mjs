// All sets as one library, and the part of it you want to listen to. There can be thousands of cuts in it, so everything that only depends on the sets is
// worked out once (library), and what a page needs of it is looked up in there: which ones belong to a choice (choose), and in which order they come (arrange).
import { mixed } from './habit.mjs';
import { cell, region, WHERE, within } from './mood.mjs';
import { allOf, curve, LOOSE, tag } from './set.mjs';

// Which feelings sit well together under one song.
const CLOSE = { alive: ['fight', 'love', 'beyond'], love: ['alive', 'loss', 'calm'], loss: ['love', 'beyond', 'calm'], fight: ['alive'], calm: ['beyond', 'love', 'loss'], beyond: ['calm', 'alive', 'loss'], joy: ['alive', 'love'] };
// Every song with a credit is in the category for free music by itself. It is there for edits, and comes in between only when somebody asks for it or has saved it.
export const FEELS = Object.keys(CLOSE), FREE = 'free music', quiet = s => !!s.credit && s.set !== 'mine';
export const clock = t => { const s = Math.floor(t), h = Math.floor(s/3600), r = `${String(Math.floor(s/60) % 60).padStart(h ? 2 : 1, '0')}:${String(s % 60).padStart(2, '0')}`; return h ? `${h}:${r}` : r };
const hash = t => { let h = 2166136261; for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619); return (h >>> 0)/2**32 };
const round = x => Math.round(x*100)/100, push = (m, k, x) => { const l = m.get(k); if (l) l.push(x); else m.set(k, [x]) }, once = (of, k, make) => { let m = kept.get(of); if (!m) kept.set(of, m = new Map()); if (!m.has(k)) m.set(k, make()); return m.get(k) }, kept = new WeakMap();

// What you put into a category yourself, or took out of it, goes over what the set says.
const mix = (said, own) => own ? [...new Set([...said.filter(t => own.get(t) !== false), ...[...own].flatMap(([t, on]) => on ? [t] : [])])] : said;

// A song nobody gave a feeling has the feelings of the voices over it, the one most of them have first. In which file they stand makes no difference.
const led = all => { const n = f => all.filter(x => x === f).length; return [...new Set(all)].sort((a, b) => n(b) - n(a) || FEELS.indexOf(a) - FEELS.indexOf(b)) };

export function gather(sets, tags = new Map()) {
  const all = { sets: [], songs: {}, voices: [], edits: [], runs: [], themes: [], known: {}, media: {}, videos: {} };
  for (const s of [...sets].reverse()) { for (const [id, m] of Object.entries(s.media)) all.media[id] = { ...all.media[id], ...m }; for (const [id, v] of Object.entries(s.videos)) all.videos[id] = { ...all.videos[id], ...v }; for (const [id, k] of Object.entries(s.known ?? {})) all.known[id] = { ...k, set: s.name } }
  for (const s of sets) {
    const front = s.name === 'mine' ? '' : s.name + '/', key = k => k[0] === '+' ? '+' + front + k.slice(1) : front + k, far = x => x && { ...x, song: key(x.song) };
    all.sets.push({ name: s.name, title: s.title, ships: s.ships }); for (const t of s.themes ?? []) all.themes.push({ name: t.name, tags: t.tags, own: s.name === 'mine' }); const songs = {}, placed = {};
    for (const v of s.voices) for (const o of v.on) (placed[o.song] ??= []).push(v.feel);
    for (const x of Object.values(s.songs)) { const k = key(x.key), feels = x.feels ?? (placed[x.key] ? led(placed[x.key]) : x.only.length ? ['joy'] : []); songs[k] = { ...x, key: k, set: s.name, feels, film: far(x.film), groups: [...x.lands, ...x.only].map((_, i) => mix([...new Set([...feels, ...x.tags ?? [], ...x.credit ? [FREE] : []])], tags.get(`${k}~${i + 1}`))) } }
    for (const v of s.voices) all.voices.push({ ...v, key: key(v.key), set: s.name, tags: mix(v.tags ?? [], tags.get(key(v.key))).filter(t => t !== v.feel), on: v.on.map(far).filter(o => songs[o.song]?.lands[o.land]), see: far(v.see), show: far(v.show) });
    for (const e of s.edits ?? []) all.edits.push({ ...e, key: key(e.key), set: s.name, on: e.on.map(o => o.song.includes('/') ? o : far(o)) });
    for (const r of s.runs ?? []) all.runs.push({ ...r, key: key(r.key), set: s.name, steps: r.steps.map(s => { const full = k => k.includes('/') ? k : key(k); return { key: full(s.key), ...(s.all ? { all: s.all.map(full) } : {}), ...(s.on ? { on: s.on.song.includes('/') ? s.on : far(s.on) } : {}) } }) });
    Object.assign(all.songs, songs);
  }
  for (const e of all.edits) e.on = e.on.filter(o => all.songs[o.song]?.lands[o.land]);
  for (const m of Object.values(all.media)) m.bars ??= [0, 0];
  // The same song in two sets is shown once, the way the first set has it, and yours is the first.
  const first = new Map(); for (const s of Object.values(all.songs)) if (s.key[0] !== '+') { if (!first.has(s.src)) first.set(s.src, s.set); s.again = first.get(s.src) !== s.set }
  return all;
}

// ---------- which song an edit made from a voice opens up with ----------
const hitOf = v => v.cuts.find(c => c.hit) ?? v.cuts[0], talk = v => hitOf(v).src;
// What hit you, by the voice, and the songs that hit you. Every cut plays alone, so nothing but "-" stands behind a voice. A mark from before that says over which
// landing it hit you.
export const struck = hits => { const old = lit.get(hits); if (old?.n === hits.size) return old; const voices = new Map(), songs = new Set(); for (const k of hits.keys()) { const m = k.match(/^(.*) > (\S+) (\d+)$/); if (m) m[1] ? push(voices, m[1], { song: m[2], land: m[3] - 1 }) : songs.add(m[2]) } const now = { voices, songs, n: hits.size, lit: p => p.song ? songs.has(p.key) || songs.has(p.song) : voices.has(p.key) }; lit.set(hits, now); return now }, lit = new WeakMap(), NONE = new Map();

// A voice that has no song yet gets three that feel like it, best your own. A voice from someone else's set is laid over your songs
// first. Where none of yours fits, or none can be had without its singer, music steps in that is free to use and names who made it.
// Always the same three for the same voice, as long as the songs are the same. They are for edits: in the player every cut plays alone.
const clear = s => s.bed || s.credit, fits = (feel, s) => { const f = s.feels; return f[0] === feel ? 3 : f.includes(feel) ? 2.6 : (CLOSE[feel] ?? []).some(x => f.includes(x)) ? 1 : 0 };
// The songs there are to choose from, by who they are from and how a voice feels. Out of hundreds every voice gets a handful to choose from, not all of them.
const ENOUGH = 60, few = (list, key) => { if (list.length <= ENOUGH) return list; const at = Math.floor(hash(key)*list.length); return Array.from({ length: ENOUGH }, (_, i) => list[(at + i) % list.length]) };
const songsOf = all => once(all, 'songs', () => {
  const songs = Object.values(all.songs).filter(s => s.lands.length && s.key[0] !== '+'), sung = songs.filter(s => !s.credit), own = sung.filter(s => s.set === 'mine'), lent = sung.filter(s => s.set === 'world'), from = { own, home: own.length ? own : lent.length ? lent : sung, free: songs.filter(s => s.credit) }, made = new Map();
  // Those that feel exactly like it and can be had without the singer come first, and are enough when there are many of them.
  const good = (who, feel) => { const k = `${who} ${feel}`; if (!made.has(k)) { const all = from[who].filter(s => who === 'free' ? fits(feel, s) : fits(feel, s) >= (clear(s) ? 1 : 2.6)), best = all.filter(s => fits(feel, s) === 3 && clear(s)); made.set(k, best.length > ENOUGH ? best : all) } return made.get(k) };
  return { songs, from, good } });
function best(v, list, n, heard) {
  const long = v.cuts.reduce((t, c) => t + c.b - c.a, 0), room = l => Math.min(1, (l.bed ?? l.a)/(long > 60 ? long : Math.min(long, 40)));      // under a whole speech best a song that lasts as long
  return few(list, v.key).map(s => { const land = s.lands.map((l, i) => [room(l) + hash(v.key + s.key + i)*.4, i]).sort((a, b) => b[0] - a[0])[0]; return [fits(v.feel, s) + land[0]*.6 + hash(v.key + s.key) + (clear(s) ? .8 : 0) - heard.filter(k => k === s.key).length*.9, { song: s.key, land: land[1] }] }).sort((a, b) => b[0] - a[0]).slice(0, n).map(x => x[1]) }
function under(all, v, who, heard) { const { songs, from, good } = songsOf(all), first = best(v, good(who, v.feel), 3, heard), more = first.length < 3 ? best(v, good('free', v.feel), 3 - first.length, heard) : []; return first.length + more.length ? [...first, ...more] : best(v, from[who].length ? from[who] : songs, 3, heard) }
// A talk is done as a whole, in the order its lines are said: lines of the same talk come over different songs. Nothing else has to be looked at for it, so it
// is kept as long as neither its lines nor the songs are other ones, whatever else changes.
const tunes = all => once(all, 'tunes', () => { const t = songsOf(all).songs.map(s => `${s.key} ${s.feels} ${clear(s) ? 1 : 0} ${s.lands.map(l => `${l.a} ${l.bed}`)}`).join('|'); return `${t.length} ${hash(t)}` }), laid = new Map();
const paired = (all, src) => once(all, 'under ' + src, () => {
  const lines = [...bySource(all).get(src) ?? []].sort((a, b) => begins(a) - begins(b)), name = `${tunes(all)} ${src} ${lines.map(v => `${v.key} ${v.set} ${v.feel} ${Math.round(v.cuts.reduce((n, c) => n + c.b - c.a, 0))} ${v.on.map(o => `${o.song} ${o.land}`)}`).join('|')}`; let got = laid.get(name);
  if (!got) { const heard = [], own = songsOf(all).from.own.length; got = lines.map(v => { const on = v.set !== 'mine' && own ? [...under(all, v, 'own', heard), ...v.on] : v.on.length ? v.on : under(all, v, 'home', heard); if (on[0]) heard.push(on[0].song); return on }); laid.set(name, got); if (laid.size > 1500) laid.delete(laid.keys().next().value) } return new Map(lines.map((v, i) => [v, got[i]])) });
const bySource = all => once(all, 'sources', () => { const m = new Map(); for (const v of all.voices) push(m, talk(v), v); return m });
export const dress = (all, voices, hits = NONE) => voices.map(v => {
  const on = paired(all, talk(v)).get(v) ?? v.on, hit = (struck(hits).voices.get(v.key) ?? []).filter(o => all.songs[o.song]?.lands[o.land]), same = o => hit.some(h => h.song === o.song && h.land === o.land); return { ...v, on: hit.length && !on.some(same) ? [...hit, ...on] : on } });
export const pair = (all, hits) => ({ ...all, voices: dress(all, all.voices, hits) });

// ---------- everything there is, once ----------
// Where a cut stands among the others of its talk: where it hits. A whole speech stands where it begins, before the single lines out of it.
const begins = v => { const h = hitOf(v), p = v.cuts[v.cuts.indexOf(h) - 1]; return p?.src === h.src && p.b - p.a > 60 && Math.abs(h.a - p.b) < 3 ? p.a : h.a };
// Somebody without a name is nobody you could look for.
export const named = w => w && !/^(some(one|body)\b|(a|an|the|his|her)\s)|, (in|on) the /i.test(w);
export const plain = t => String(t ?? '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f\u2018\u2019'#]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
// Every song and every talk with all that is cut out of it, and what is only known so far: far are the ones nothing is cut from yet.
export function library(sets, standing = {}, known = () => null) {
  const all = gather(sets, standing.tags), sources = new Map(), part = new Map(), voice = new Map(all.voices.map(v => [v.key, v]));
  const at = (id, kind, set) => { let s = sources.get(id); if (!s) { const v = all.videos[id] ?? {}, k = v.title ? v : known(id) ?? v, c = all.known[id] ?? {}; sources.set(id, s = { id, kind, sets: [], title: (kind === 'talk' && c.title) || k.title || c.title || '', by: k.by || c.by || '', dur: k.dur || c.dur || 0, curve: curve(k.heat), heat: k.heat ?? [], day: c.day ?? '', form: c.form ?? '', people: c.people ?? [], labels: c.tags ?? [], parts: [] }) } if (set && !s.sets.includes(set)) s.sets.push(set); return s };
  // How much people go back to it. The first minutes are always watched most, so they do not count.
  const warm = (s, a, b) => { const n = s.heat.length; if (!n || !(a > .06*s.dur)) return 0; let m = 0; for (let i = Math.floor(a/s.dur*n), to = Math.min(n - 1, Math.ceil(b/s.dur*n)); i <= to; i++) m = Math.max(m, s.heat[i][1]); return m };
  // What comes with the app makes way for one of their own that says the same.
  const ships = new Set(all.sets.filter(s => s.ships).map(s => s.name)); for (const v of all.voices) { /* one without a name goes by where it is */ v.title ||= `At ${clock(begins(v))}`; const hit = hitOf(v), from = begins(v), s = at(hit.src, 'talk', v.set), p = { key: v.key, set: v.set, a: round(hit.a), b: round(hit.b), ...(from < hit.a ? { from: round(from) } : {}), lead: v.cuts.filter(c => !c.hit && c.src === hit.src).map(c => [c.a, c.b]), title: v.title, who: v.who, feel: v.feel, tags: v.tags, more: v.need ?? '', warm: warm(s, hit.a, hit.b), long: round(v.cuts.reduce((n, c) => n + c.b - c.a, 0)) }; (ships.has(v.set) && s.parts.some(q => !ships.has(q.set) && Math.min(p.b, q.b) - Math.max(p.a, q.a) > .5*(p.b - p.a)) ? s.twins ??= [] : s.parts).push(p); part.set(v.key, [p, s]) }
  for (const s of Object.values(all.songs)) {
    if (s.key[0] === '+') continue; const x = at(s.src, 'song', s.set), own = [...s.lands, ...s.only].map((l, i) => ({ key: `${s.key}~${i + 1}`, song: s.key, set: s.set, a: round(l.a), b: round(l.b), lead: [], title: s.title, who: s.by, feel: s.feels[0] ?? 'joy', tags: s.groups[i].filter(t => t !== s.feels[0]), warm: warm(x, l.a, l.b), long: round(l.b - l.a) }));
    for (const p of own) part.set(p.key, [p, x]); if (s.again) { (x.twins ??= []).push(...own); continue } x.title = s.title; x.by = s.by; x.key = s.key; x.feels = s.feels; if (quiet(s)) x.quiet = true; x.parts.push(...own) }
  for (const [id, kind] of standing.added ?? []) { const s = sources.get(id); if (s) { if (!s.sets.includes('mine')) s.sets.push('mine'); continue } const v = known(id); if (v) at(id, kind ?? (v.music && v.dur < 900 ? 'song' : 'talk'), 'mine') }
  for (const s of sources.values()) { s.parts.sort((a, b) => (a.from ?? a.a) - (b.from ?? b.a)); const n = new Map(); for (const p of s.parts) n.set(p.who, (n.get(p.who) ?? 0) + 1); const said = [...n].sort((a, b) => b[1] - a[1]).map(x => x[0]); if (s.kind === 'talk') { s.who = said.find(named) ?? said[0] ?? s.people[0] ?? ''; s.people = [...new Set([...s.people, ...said.filter(named)])] } else s.people = [s.by] }
  const far = Object.values(all.known).filter(k => !sources.has(k.id)).map(k => ({ id: k.id, kind: k.kind, sets: [k.set], title: k.title, by: k.by, who: k.people[0] ?? k.by, dur: k.dur, curve: '-', heat: [], day: k.day, form: k.form, people: k.people, labels: k.tags, parts: [], far: true, lands: k.lands }));
  // A step that is not there any more is left out, and stands in the file for the day it comes back. Where there were several to choose from, the next one plays.
  const there = s => { const all = allOf(s).filter(k => part.has(k)); return all.length ? [{ ...s, key: all.includes(s.key) ? s.key : all[0], all: all.length > 1 ? all : undefined }] : [] };
  const runs = all.runs.map(r => { const steps = r.steps.flatMap(there); return { ...r, title: r.title || r.key, steps, parts: steps.map(s => part.get(s.key)[0]) } });
  return { all, sources: [...sources.values()], far, runs, part, voice, kept: new Set(runs.filter(r => r.set === 'mine').flatMap(r => r.steps.flatMap(allOf))), ...headings(all.themes, part) };
}
// Under which heading a category stands: theme is category > heading. What you say yourself goes before what comes with the app. One that nobody has put anywhere
// goes where most of its cuts are already, by the categories they share. heads are the headings you made, and own the categories you put somewhere: both are there
// even while they are empty.
function headings(themes, part) {
  const mine = themes.filter(x => x.own), heads = [...new Set(mine.map(x => x.name).filter(n => n !== LOOSE))], own = new Set(mine.flatMap(x => x.tags)), of = new Map(), set = new Set(), loose = new Map(); for (const { name, tags } of themes) for (const t of tags) if (!set.has(t)) { set.add(t); if (name !== LOOSE) of.set(t, name) } if (!of.size) return { theme: of, heads, own };
  for (const [p] of part.values()) if (!p.song) for (const t of p.tags) if (!set.has(t)) { let n = loose.get(t); if (!n) loose.set(t, n = new Map()); n.set('', (n.get('') ?? 0) + 1); for (const x of p.tags) if (of.has(x)) n.set(of.get(x), (n.get(of.get(x)) ?? 0) + 1) }
  for (const [t, n] of loose) { const all = n.get(''); n.delete(''); const [name, k] = [...n].sort((a, b) => b[1] - a[1])[0] ?? []; if (all > 2 && k > all/3) of.set(t, name) } return { theme: of, heads, own } }
const asLibrary = (x, standing) => Array.isArray(x) ? library(x, standing) : x;

// ---------- the ones you asked for ----------
// kind: music or talks. feel: a feeling or any other category, or several with commas between them. tag: categories it has to be in all at once. who: a person or an
// artist by their whole name, by: a part of it, or of the channel. form: debate, podcast … year. label: what is known about it, like a language; other stands for the ones nothing is known about. set, src (one
// video), keys, hit: what hit you. loose: what hit you and is in no collection. q: words in it. far: only what nothing is cut from yet. theme: a heading with all the categories under it. mood: a part of the
// field between dark and bright, still and wild. like: what goes with one cut.
const KIND = { song: 'music', talk: 'talks' }, listed = x => x ? String(x).split(',').map(t => t.trim()).filter(Boolean) : null;
export const SAID = ['kind', 'theme', 'feel', 'tag', 'mood', 'who', 'by', 'form', 'year', 'label', 'set', 'src', 'keys', 'like', 'hit', 'loose', 'q', 'far', 'run'], only = q => Object.fromEntries(SAID.flatMap(k => q[k] && (k !== 'kind' || q[k] === 'music' || q[k] === 'talks') ? [[k, q[k]]] : []));
const textOf = (of, make) => { let t = texts.get(of); if (t === undefined) texts.set(of, t = make()); return t }, texts = new WeakMap(), sourceText = s => textOf(s, () => ` ${plain([s.title, s.by, ...s.people, s.form, s.day, ...s.labels].join(' '))}`), partText = p => textOf(p, () => ` ${plain([p.title, p.who, p.feel, ...p.tags, p.more].join(' '))}`);
// Goes through the library once. Each one counts for a group when nothing but the choice in that very group speaks against it, so a group always says how many
// there are if you change to it.
export function survey(lib, q, hits = NONE, count) {
  const near = q.like && new Map(alike(lib, q.like, hits).map((p, i) => [p.key, i])), set = listed(q.set), feel = listed(q.feel)?.map(tag), tags = listed(q.tag)?.map(tag), src = listed(q.src), keys = q.keys && new Set(listed(q.keys)), field = region(q.mood), under = q.theme && (t => lib.theme.get(t) === q.theme), labels = listed(q.label), by = q.by?.toLowerCase(), who = q.who, words = q.q && plain(q.q).split(' ').filter(Boolean), hit = struck(hits).lit, out = [];
  for (const s of q.far ? lib.far : lib.sources) {
    let not = '', n = 0; const no = k => { not = k; n++ };
    if (q.kind && KIND[s.kind] !== q.kind) no('kind'); if (src && !src.includes(s.id)) no('src'); if (q.form && (s.form || 'other') !== q.form) no('form'); if (q.year && !s.day.startsWith(q.year)) no('year'); if (labels && !labels.every(l => l === 'other' ? !s.labels.length : s.labels.includes(l))) no('label'); if (n > (count ? 1 : 0)) continue;
    // Free music is there for edits. It comes by itself where you ask for it.
    if (s.quiet && !(set || src || keys || by || who || words || q.hit || q.loose || near || [...feel ?? [], ...tags ?? []].some(t => !s.feels.includes(t)))) continue;
    if (q.far) { if (who && !s.people.includes(who)) no('who'); if (by && ![s.by, ...s.people].some(w => w.toLowerCase().includes(by))) no('by'); if (set && !s.sets.some(x => set.includes(x))) no('set'); if (words && !words.every(w => sourceText(s).includes(w))) no('q'); if (feel || tags || q.hit || q.loose || keys || near || field || under) continue; if (n === 0) out.push([s, []]); if (count && n < 2) count(s, null, n ? not : ''); continue }
    const parts = [], all = s.twins && (set || keys || q.hit) ? [...s.parts, ...s.twins] : s.parts, head = by && s.by.toLowerCase().includes(by), rest = words?.filter(w => !sourceText(s).includes(w)); let seen;
    for (const p of all) {
      let m = n, why = not; const no = k => { why = k; m++ };
      if (set && !set.includes(p.set)) no('set'); if (feel && !feel.some(f => p.feel === f || p.tags.includes(f))) no('feel'); if (tags && !tags.every(t => p.feel === t || p.tags.includes(t))) no('tag'); if (keys && !keys.has(p.key) && !(p.song && keys.has(p.song))) no('keys'); if (near && !near.has(p.key)) no('like'); if (field && !within(field, cell(p.feel, p.tags))) no('mood'); if (under && !p.tags.some(under)) no('theme'); if (who && p.who !== who) no('who'); if (by && !head && !p.who.toLowerCase().includes(by)) no('by'); if (q.hit && !hit(p)) no('hit'); if (q.loose && (!hit(p) || lib.kept.has(p.key))) no('loose'); if (rest?.length && !rest.every(w => partText(p).includes(w))) no('q');
      if (m === 0) parts.push(p); if (count && m < 2) { count(s, p, m ? why : '', seen); seen = true } }
    // Opened, and nothing is cut from it yet. It is there as long as nobody asks for something in it.
    if (!s.parts.length && !(feel || tags || set || keys || q.hit || q.loose || near || field || under || who || rest?.length || (by && !head)) && !n) { out.push([s, parts]); count?.(s, null, '') } else if (parts.length) out.push([s, parts]) }
  return near ? out.sort((a, b) => Math.min(...a[1].map(p => near.get(p.key))) - Math.min(...b[1].map(p => near.get(p.key)))) : out;
}
export const choose = (lib, q, hits) => survey(lib, q, hits);

// The same thought somewhere else: cuts of other talks in the same categories, the rare ones counting most. For a song: songs that feel the same and are in the
// same categories. together says what is often played with it, and that counts too. The words of a title only add a little, because one word can mean anything.
// What is in no category yet is like what feels the same, and of that what people go back to comes first.
const SMALL = new Set('a an and are as at be but by can do does for from get has have he her his how i if in into is it its just me my no not of on one or our out she so that the their them then there they this to too up us was we what when who why will with you your'.split(' '));
const wordsOf = p => textOf2(p, () => [...new Set([...plain(`${p.title} ${p.more}`).split(' ').filter(w => w.length > 2 && !SMALL.has(w)), ...p.tags.map(t => '#' + t)])]), seen2 = new WeakMap(), textOf2 = (p, make) => { let w = seen2.get(p); if (!w) seen2.set(p, w = make()); return w };
const WORD = .03, FEW = 24, rare = lib => once(lib, 'rare', () => { const n = new Map(); for (const [p] of lib.part.values()) for (const w of wordsOf(p)) n.set(w, (n.get(w) ?? 0) + 1); return new Map([...n].map(([w, k]) => [w, Math.log(1 + lib.part.size/k)**2*(w[0] === '#' ? 1 : WORD)])) });
export function alike(lib, key, hits = NONE, { most = 40, together } = {}) {
  const [me, home] = lib.part.get(key) ?? []; if (!me) return []; const say = rare(lib), mine = new Set(wordsOf(me)), all = [...mine].reduce((n, w) => n + say.get(w), FEW), bare = !me.tags.length, with_ = together?.get(key), out = [];
  for (const [p, s] of lib.part.values()) { if (s === home || !p.song !== !me.song || (s.quiet && !home.quiet)) continue; let sum = 0, size = FEW; for (const w of wordsOf(p)) { const x = say.get(w); size += x; if (mine.has(w)) sum += x } const near = with_?.get(p.key) ?? 0, same = p.feel === me.feel; if (!sum && !near && !(bare && same)) continue; out.push([sum/Math.sqrt(all*size) + (same ? .12 : 0) + near*.8 + p.warm*.06, p, s]) }
  // Of one talk three at most, so that others have their say too.
  const n = new Map(), best = []; for (const [, p, s] of out.sort((a, b) => b[0] - a[0])) { const k = n.get(s) ?? 0; if (k > 2) continue; n.set(s, k + 1); best.push(p); if (best.length >= most) break } return best }

// In which order they come. Of one person the newest is first. Of many people and artists nobody comes twice in a row as long as there is somebody else, and it is
// the same order every time for the same things, unless seed says something new.
// heard: how fresh each one still is in your ear, from 1 for today down to 0. What you have just heard comes round again later than the rest.
// A set to explore can be far larger than what you have, and must not bury it: yours comes first, or in a feed (fresh) one new one after every four of yours.
const FOUR = 4, yours = x => x[0].sets.includes('mine');
export function ownFirst(list, fresh) {
  const own = list.filter(yours), rest = own.length && own.length < list.length ? list.filter(x => !yours(x)) : null; if (!rest) return list; if (!fresh) return [...own, ...rest];
  const out = []; let i = 0; own.forEach((x, n) => { out.push(x); if (n % FOUR === FOUR - 1 && i < rest.length) out.push(rest[i++]) }); return [...out, ...rest.slice(i)] }
export function arrange(list, q = {}, seed, heard = NONE, fresh) {
  const by = list.map((x, i) => [x, i]), days = (a, b) => (b[0][0].day || '').localeCompare(a[0][0].day || '') || a[1] - b[1]; if (q.src || q.keys || q.like) return list;
  // What is called that comes before what only has it somewhere in it, and more of it before less.
  if (q.q) { const want = plain(q.q).split(' ').filter(Boolean), called = new Map(list.map(([s]) => [s, want.every(w => plain(`${s.title} ${s.who ?? ''} ${s.by}`).includes(w))])); return by.sort((a, b) => called.get(b[0][0]) - called.get(a[0][0]) || b[0][1].length - a[0][1].length || a[1] - b[1]).map(x => x[0]) }
  if (q.far || q.who || q.form || q.year || (q.kind === 'talks' && !seed)) return by.sort(q.far && q.kind !== 'talks' ? (a, b) => a[1] - b[1] : days).map(x => x[0]); if (q.by || q.set) return list; if (q.kind === 'music') return ownFirst(list, fresh);
  const of = new Map(); for (const x of list) push(of, x[0].who ?? x[0].by, x); return ownFirst([...of].flatMap(([w, xs]) => { const off = hash((seed ?? '') + w); return xs.map(x => [hash((seed ?? '') + x[0].id), x]).sort((a, b) => a[0] - b[0]).map(([, x], i) => [(i + off)/xs.length + (heard.get(x[0].id) ?? 0), x]) }).sort((a, b) => a[0] - b[0]).map(x => x[1]), fresh) }
// The way into a talk: what hit you in it, or else where people go back to most.
export const into = (parts, hits = NONE) => parts.find(struck(hits).lit) ?? parts.reduce((m, p) => p.warm > m.warm ? p : m, parts[0]);

// What the player reads. Without a choice it is your own set, or the world's while you have none.
// Up to MANY cuts come one by one. Of more, first every talk and every song comes once, by the way that leads into it, then each of them once again with another
// cut, and so on until there is nothing left. What stands beside one in its talk comes with row. from and n: a part of the long list, more says where the next begins.
const MANY = 60, LOT = 90, KEYS = 150;
const rounds = (chosen, hits) => { const on = struck(hits), all = chosen.map(([, parts]) => { const top = into(parts, hits), rank = p => on.lit(p) ? 9 : p.warm + hash(p.key)*.6; return [top, ...parts.filter(p => p !== top).map(p => [rank(p), p]).sort((a, b) => b[0] - a[0]).map(x => x[1])] }), out = []; for (let i = 0, some = all; some.length; i++) { for (const parts of some) out.push(parts[i]); some = some.filter(parts => parts.length > i + 1) } return out };
// Music comes in between as clips of its own: after every second line a song that feels like the words before it, the ones that hit you and the ones people go back
// to first. Every place comes once, and what is left of the songs comes after the last line. Without any talks it is the songs alone.
const TWO = 2;
function woven(lines, tunes, hits, day) {
  const songs = rounds(tunes, hits); if (!lines.length || !songs.length) return lines.length ? lines : songs; const by = new Map(), used = new Set(), at = new Map(), out = []; for (const p of songs) for (const f of new Set([p.feel, ...p.tags.filter(t => FEELS.includes(t))])) push(by, f, p);
  const next = f => { const all = by.get(f) ?? []; let i = at.get(f) ?? 0; while (i < all.length && used.has(all[i])) i++; at.set(f, i); return all[i] };
  lines.forEach((p, i) => { out.push(p); if (i % TWO !== TWO - 1) return; const s = [p.feel, ...CLOSE[p.feel] ?? [], ...FEELS].map(next).find(Boolean); if (s) { used.add(s); out.push(s) } }); return [...out, ...songs.filter(p => !used.has(p))] }
// at: the one somebody wants to begin with. In a long feed it comes first, wherever it would stand.
export function feed(x, q, standing, { seed, from = 0, n = LOT, hab, at } = {}) {
  const lib = asLibrary(x, standing), { all } = lib, { hits } = standing, on = struck(hits), plain = !Object.keys(q).length, mine = x => x.set === 'mine', home = all.voices.some(mine) || Object.values(all.songs).some(mine) ? 'mine' : 'world';
  if (q.run) return along(lib, q, standing);
  const day = plain ? seed ?? 'flow' : undefined; let chosen = arrange(plain ? choose(lib, { kind: 'talks', set: home }, hits) : choose(lib, q, hits), q, day, hab?.heard, true).filter(([, parts]) => parts.length); if (plain) chosen = mixed(chosen, hab, x => into(x[1], hits));
  // What hit you in somebody else's set is yours from then on.
  if (plain) { const own = new Set(chosen.map(x => x[0])); for (const k of on.voices.keys()) { const [p, s] = lib.part.get(k) ?? []; if (p && p.set !== home && !own.has(s)) { own.add(s); chosen.push([s, s.parts.filter(on.lit)]) } } }
  const tunes = plain ? arrange(choose(lib, { kind: 'music', set: home }, hits), { kind: 'music' }, day).filter(([, parts]) => parts.length) : [], light = [...chosen, ...tunes].reduce((n, [, p]) => n + p.length, 0) > MANY && !(q.src || q.keys);
  let long = plain ? woven(rounds(chosen, hits), tunes, hits, day) : light ? rounds(chosen, hits) : []; const first = at && long.find(p => p.key === at || p.song === at); if (first) long = [first, ...long.filter(p => p !== first)]; const order = (light ? long.slice(from, from + n) : plain ? long : chosen.flatMap(x => x[1])).map(p => p.key), tops = new Set(chosen.map(([, parts]) => into(parts, hits).key)), out = {}, voices = [];
  const add = k => { const s = all.songs[k]; if (!s || out[k]) return; out[k] = { ...s, only: [] }; if (s.film) add(s.film.song) };
  // What you played yourself in Keys needs its song and the voices in it.
  const loose = []; if (plain && !from) for (const t of standing.takes ?? []) { add(t.song); for (const w of t.words ?? []) if (lib.voice.has(w.v) && !order.includes(w.v)) loose.push(w.v) }
  if (!from) { let left = KEYS; for (const s of Object.values(all.songs)) if (s.set === home && s.lands.length && s.key[0] !== '+' && left-- > 0) add(s.key) }      // to play with in Keys
  for (const k of [...order, ...new Set(loose)]) if (lib.voice.has(k)) voices.push(lib.voice.get(k)); else alone(lib, k, out);
  return { ...packed(lib, voices.map(v => tops.has(v.key) ? { ...v, top: true } : v), out), order, ...(light ? { light } : {}), ...(light && from + n < long.length ? { more: from + n } : {}) };
}
// A song stands by itself at every second it lands on.
function alone(lib, k, out) { const p = lib.part.get(k)?.[0], s = p?.song && lib.all.songs[p.song]; if (!s || out[k]) return; const i = k.slice(p.song.length + 1) - 1; out[k] = { key: k, src: s.src, by: s.by, title: s.title, lands: [], only: [[...s.lands, ...s.only][i]], yours: s.yours, feels: s.feels, groups: [s.groups[i]], set: s.set, credit: s.credit } }
// Everything somebody needs to play these. Every one of them is a clip of its own, and nothing lies under a voice.
function packed({ all, part }, voices, out) {
  const media = {}; for (const id of [...voices.flatMap(v => v.cuts.map(c => c.src)), ...Object.values(out).flatMap(s => [s.src, s.bed])]) if (id && all.media[id]) media[id] = all.media[id]; return { songs: out, voices: voices.map(({ on, see, show, ...v }) => ({ ...v, from: part.get(v.key)?.[1].title ?? '', on: [] })), media } }

// ---------- one after the other ----------
// What stands beside a cut: the others of its talk or song, and what comes after it of the same kind. With a choice it stays in it.
export function row(lib, of, q, hits = NONE) {
  const { all, part } = lib, name = part.has(of) ? of : all.songs[of] ? `${of}~${all.songs[of].lands.length + 1}` : of, [here, found] = part.get(name) ?? []; if (!found) return null;
  const chosen = Object.keys(q).length ? arrange(choose(lib, q, hits), q).filter(x => x[1].length) : null, own = chosen?.find(x => x[0] === found)?.[1], base = here.set !== found.parts[0]?.set && found.twins?.includes(here) ? found.twins.filter(p => p.song === here.song) : found.parts, parts = chosen ? base.filter(p => p === here || own?.includes(p)) : base, same = p => p.feel === here.feel;
  const kin = chosen ? chosen : lib.sources.filter(s => s === found || (s.kind === found.kind && !s.quiet && s.parts.some(same) && (found.sets.includes('mine') || s.sets.some(x => found.sets.includes(x))))).map(s => [s, s.parts.filter(same)]), i = kin.findIndex(x => x[0] === found), near = d => { const x = kin[(Math.max(0, i) + d + kin.length) % kin.length]; return !x || x[0] === found ? null : x[1].at(d < 0 ? -1 : 0).key };
  const next = near(1), prev = near(-1), out = {}, voices = []; for (const k of [...parts.map(p => p.key), next, prev]) if (k) lib.voice.has(k) ? voices.push(lib.voice.get(k)) : alone(lib, k, out);
  return { of: name, src: found.id, kind: found.kind, title: found.title, by: found.by, who: found.who ?? found.by, dur: found.dur, day: found.day, curve: found.curve, kept: lib.runs.filter(r => r.set === 'mine' && r.steps.some(s => allOf(s).includes(name))).map(r => r.title), parts: parts.map(({ key, from, a, b, title, feel, who, tags }) => ({ key, from, a, b, title, feel, who, tags })), next, prev, ...packed(lib, voices, out) };
}

// ---------- from one feeling to another ----------
// On the way from one to another you come past the ones that lie between them on the field.
const between = (from, to, n) => Array.from({ length: n }, (_, i) => { const t = Math.min(1, Math.max(0, (i - .5)/(n - 2))), x = WHERE[from].map((a, k) => a + (WHERE[to][k] - a)*t); return Object.entries(WHERE).map(([f, w]) => [Math.hypot(w[0] - x[0], w[1] - x[1]), f]).sort((a, b) => a[0] - b[0])[0][1] });
// A sequence nobody has written down: seven lines from talks that lead from one feeling to another, and at the end a song by itself. What hit you goes first, then what
// people go back to. No talk comes twice, and one line should have something to do with the one before. n is another one of the same kind.
export const WAY = /^([a-z]+)>([a-z]+)(?:~(\d{1,4}))?$/;
export function compose(lib, name, q = {}, hits = NONE) {
  const m = String(name).match(WAY); if (!m || !WHERE[m[1]] || !WHERE[m[2]]) return null; const on = struck(hits), all = choose(lib, { ...q, run: undefined, kind: undefined }, hits), lines = [], songs = []; for (const [s, parts] of all) for (const p of parts) (p.song ? songs : lines).push([p, s]);
  const used = new Set(), out = []; let last = null; const luck = p => hash(`${m[3] ?? ''} ${name} ${p.key}`), like = (p, s) => (on.lit(p) ? .7 : 0) + p.warm*.6 + luck(p)*1.3 + (last ? (p.tags.some(t => last.tags.includes(t)) ? .35 : 0) + (p.who === last.who ? -.4 : 0) : 0) - (p.long > 70 ? 2 : 0) - used.has(s.id)*9;
  const take = (from, feel) => { let best = null, top = -5; for (const [p, s] of from) if (p.feel === feel) { const x = like(p, s); if (x > top) { top = x; best = [p, s] } } if (best) { used.add(best[1].id); out.push(best[0]); last = best[0] } };
  for (const f of between(m[1], m[2], 7)) take(lines, f); if (songs.length) take(songs, m[2]); return out.length > 1 ? { key: name, title: `From ${m[1]} to ${m[2]}`, from: m[1], to: m[2], parts: out, made: true } : null;
}
export const run = (lib, q, hits) => lib.runs.find(r => r.key === q.run) ?? compose(lib, q.run, only({ ...q, run: '' }), hits);
// A sequence as the player reads it: every step once, in its order.
function along(lib, q, { hits }) {
  // The others that can play in a step come along, so that one of them plays as soon as somebody picks it.
  const r = run(lib, q, hits), out = {}, voices = []; if (!r) return { songs: {}, voices: [], media: {}, order: [] }; const order = [...new Set(r.parts.map(p => p.key))]; for (const k of new Set([...order, ...(r.steps ?? []).flatMap(allOf)])) lib.voice.has(k) ? voices.push(lib.voice.get(k)) : alone(lib, k, out);
  return { ...packed(lib, voices, out), order, run: { key: r.key, title: r.title, feels: r.parts.map(p => p.feel), made: !!r.made, mine: r.set === 'mine', goes: !!(r.goes || r.made) } };
}

// ---------- pictures, names, groups ----------
// Which second of which video shows what an edit is about. The names are the ones the player asks for.
export function scene(lib, name) {
  const { all } = lib; let m;
  if (m = name.match(/^([ve])-(.+)$/)) {
    let v = lib.voice.get(m[2]); if (!v) return null; const c = hitOf(v); if (m[1] === 'v') return [c.src, c.a + 1]; [v] = dress(all, [v]); if (!v.on.length) return [c.src, c.a + 1];
    const s = all.songs[v.on[0].song], show = v.show ?? s.film; return show ? [all.songs[show.song].src, show.a + 3] : [s.src, s.lands[v.on[0].land].a + 3];
  }
  if (m = name.match(/^(.+)~(\d+)-only$/)) { const s = all.songs[m[1]], l = s && [...s.lands, ...s.only][m[2] - 1]; return l ? [s.src, l.a + 3] : null }
  if (m = name.match(/^(.+)-(\d+|only)$/)) { const s = all.songs[m[1]], l = s && (m[2] === 'only' ? s.only[0] ?? s.lands[0] : s.lands[m[2] - 1]); return l ? [s.src, l.a + 3] : null }
  return null;
}
// The same with what hit you in it, as Claude and the tests read it.
export function shelf(x, standing = {}, known) {
  const lib = Array.isArray(x) ? library(x, standing, known) : x, on = struck(standing.hits ?? NONE), hit = (s, p) => on.lit(p) || !!p.song && !!s.twins?.some(t => on.lit(t) && Math.abs(t.a - p.a) < 5);
  return { sets: lib.all.sets, feels: FEELS, runs: lib.runs, sources: lib.sources.map(s => ({ ...s, parts: s.parts.map(p => ({ ...p, hit: hit(s, p) })) })) };
}
// What somebody asks Claude about: one hit, one place in a song, or all of a talk. In the words both of them know it by.
export function about({ key, src }, lib) {
  const [p, s] = key ? lib.part.get(key) ?? [] : [null, lib.sources.find(s => s.id === src) ?? lib.far.find(s => s.id === src)]; if (!s) return src ? { src } : null;
  return { src: s.id, key: p?.key, title: p?.title || s.title, who: p?.who || s.who || s.by, at: p ? Math.floor(p.a) : undefined }; }
// Every category with how much is in it: the ones you used last, then the large ones, your own before those of others, and the feelings at the end, since they stand in view everywhere.
export function groups(sources, standing) {
  const all = new Map(), last = t => { const i = standing.lately?.indexOf(t) ?? -1; return i < 0 ? 1e9 : i };
  const count = (s, p, t) => { if (s.quiet && s.feels.includes(t)) return; let g = all.get(t); if (!g) all.set(t, g = { name: t, n: 0, yours: false, feeling: FEELS.includes(t) }); g.n++; g.yours ||= p.set === 'mine' || !!standing.tags?.get(p.key)?.get(t) };
  for (const s of sources) for (const p of s.parts) { count(s, p, p.feel); for (const t of p.tags) if (t !== p.feel) count(s, p, t) }
  return [...all.values()].sort((a, b) => last(a.name) - last(b.name) || a.feeling - b.feeling || b.n + 15*b.yours - a.n - 15*a.yours || a.name.localeCompare(b.name));
}
// Who talks in here, and how often, and how much of them waits.
export function people(lib) {
  const all = new Map(), one = w => all.get(w) ?? all.set(w, { name: w, n: 0, talks: 0, far: 0 }).get(w); for (const s of lib.sources) if (s.kind === 'talk') { for (const w of s.people) one(w).talks++; for (const p of s.parts) if (named(p.who)) one(p.who).n++ } for (const s of lib.far) if (s.kind === 'talk') for (const w of s.people) if (all.has(w)) all.get(w).far++;
  return [...all.values()].sort((a, b) => b.n - a.n || b.talks - a.talks || a.name.localeCompare(b.name)) }
