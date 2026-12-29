// Collections: what somebody keeps together, to go back and forth in it. A collection is one line of steps, and a step is one cut that plays as a clip of its own,
// out of a talk or a song. Where several could stand in one place, the step has all of them in their order (all), and key is the one that plays. A cut stands in a
// collection once, it can be in as many of them as fit, and it stays where it came from.
import { here, partsOf } from './here.mjs';
import { line, slug } from './keep.mjs';
import { run, struck } from './library.mjs';
import { allOf, step, tag } from './set.mjs';
import { changeRuns, mark, sets, standing } from './store.mjs';
import { Trouble } from './net.mjs';

const MANY = 200, LONG = 500, MOST = 40, title_ = t => { const name = line(t).slice(0, 80); if (!name) throw new Trouble('Give the collection a name.'); return name }, keysOf = runs => new Set(runs.map(r => r.key));
// What is given comes as keys, in the order they shall play. A song without a number is every place it lands on. Several with | between them are one step to
// choose in, and the first of them plays.
const steps = given => {
  const lib = here(), lost = [], of = k => { const all = partsOf(lib, String(k).trim()).map(p => p.key); if (!all.length) lost.push(String(k).trim()); return all };
  const out = (given ?? []).flatMap(x => { const several = x?.all ?? (/\|/.test(x) ? String(x).split('|').filter(k => k.trim()) : null); if (!several) return of(x?.key ?? x).map(key => ({ key })); const all = [...new Set(several.flatMap(of))]; return all.length ? [step(all, x.key)] : [] });
  if (lost.length) throw new Trouble(`Not in the library: ${lost.slice(0, 8).join(', ')}.`); return out };
// The same steps without some of the cuts. When the one that plays goes, the one after it takes its place.
const without = (all, gone) => all.flatMap(s => { const old = allOf(s), left = old.filter(k => !gone.has(k)), n = old.slice(0, old.indexOf(s.key)).filter(k => !gone.has(k)).length; return left.length === old.length ? [s] : left.length ? [step(left, gone.has(s.key) ? left[Math.min(n, left.length - 1)] : s.key)] : [] });
// Every cut once, where it stands first
export const once = all => { const had = new Set(); return all.flatMap(s => { const left = allOf(s).filter(k => !had.has(k)); for (const k of left) had.add(k); return left.length === allOf(s).length ? [s] : left.length ? [step(left, s.key)] : [] }) };
// One that comes with the app, or was made up on the spot, is theirs from the first thing they change in it.
function find(runs, key) {
  const r = runs.find(r => r.key === key); if (r) return r; const from = run(here(), { run: String(key ?? '') }, standing().hits); if (!from || from.set === 'mine') throw new Trouble('This collection is not there any more.'); room(runs);
  const own = { key: slug(from.title, keysOf(runs)), title: from.title, steps: from.steps ? from.steps.map(s => step(allOf(s), s.key)) : from.parts.map(p => ({ key: p.key })), ...(from.goes || from.made ? { goes: true } : {}) }; runs.unshift(own); return own }
const room = runs => { if (runs.length >= MANY) throw new Trouble(`There are ${MANY} collections. Take one out first.`) }, first = (runs, r) => { runs.splice(runs.indexOf(r), 1); runs.unshift(r) };
// A page counts the steps it sees. One whose cuts are all gone from the library stands in the file and nowhere else.
const seen = r => { const { part } = here(); return r.steps.filter(s => allOf(s).some(k => part.has(k))) }, spot = (r, n) => { const all = seen(r); return n >= all.length ? r.steps.length : n < 1 ? 0 : r.steps.indexOf(all[n - 1]) + 1 }, where = (r, of) => { const s = r.steps.find(s => allOf(s).includes(of)); if (!s) throw new Trouble('This step is not there any more.'); return s };
const told = r => ({ key: r.key, title: r.title || r.key, n: seen(r).length, goes: !!r.goes });
// Every change says what it changed, and how to take it back.
const now = (r, all, changed) => { const was = r.steps; if (all.length > LONG) throw new Trouble(`A collection holds ${LONG} cuts.`); if (all.some(s => allOf(s).length > MOST)) throw new Trouble(`${MOST} to choose from are enough for one step.`); r.steps = all; return { ...told(r), changed, back: { key: r.key, steps: was } } };
const clean = s => { const all = [...new Set(allOf(s).map(String).filter(k => /^\+?[\w/~-]+$/.test(k)))]; return all.length ? [step(all, s.key)] : [] };

const DO = {
  make(runs, { title, keys, tags, goes }) {
    const name = title_(title), own = once(steps(keys)), old = runs.find(r => (r.title || r.key).toLowerCase() === name.toLowerCase()); if (old) return DO.put(runs, { key: old.key, keys }); room(runs);
    const r = { key: slug(name, keysOf(runs)), title: name, steps: own.slice(0, LONG) }, t = [...new Set((tags ?? []).map(tag).filter(Boolean))]; if (t.length) r.tags = t; if (goes) r.goes = true; runs.unshift(r); return told(r) },
  // Behind the others, or right after one of them (after). What is in there already moves to that place, and without one it stays where it is.
  put(runs, { key, keys, after }) {
    const r = find(runs, key), all = r.steps, given = once(steps(keys)), old = after && where(r, after), more = !old ? without(given, new Set(all.flatMap(allOf))) : without(given, new Set(allOf(old))), fresh = new Set(more.flatMap(allOf)), n = old ? all.indexOf(old) + 1 : all.length;
    const did = now(r, [...without(all.slice(0, n), fresh), ...more, ...without(all.slice(n), fresh)], [...fresh]); first(runs, r); return did },
  // Once more into the one that got something last
  again(runs, { keys }) { return runs.length ? DO.put(runs, { key: runs[0].key, keys }) : { none: true } },
  take(runs, { key, keys }) { const r = find(runs, key), lib = here(), gone = new Set((keys ?? []).flatMap(k => [String(k), ...partsOf(lib, String(k)).map(p => p.key)])); return now(r, without(r.steps, gone), r.steps.flatMap(allOf).filter(k => gone.has(k))) },
  // ---------- one step with several to choose from ----------
  // Others that could play where this one stands (of). The one that plays goes on playing.
  or(runs, { key, of, keys }) { const r = find(runs, key), s = where(r, of), more = once(steps(keys)).flatMap(allOf).filter(k => !allOf(s).includes(k)), fresh = new Set(more); return now(r, r.steps.flatMap(x => x === s ? [step([...allOf(s), ...more], s.key)] : without([x], fresh)), more) },
  // Which of them plays
  pick(runs, { key, of, to }) { const r = find(runs, key), s = where(r, of); if (!allOf(s).includes(to)) throw new Trouble('This one is not there to choose any more.'); return now(r, r.steps.map(x => x === s ? step(allOf(s), to) : x), [to]) },
  // Another cut in the place of one
  swap(runs, { key, of, to }) { const r = find(runs, key), s = where(r, of), k = steps([to])[0].key, fresh = new Set([k]); return now(r, r.steps.flatMap(x => x === s ? [step([...new Set(allOf(s).map(y => y === of ? k : y))], s.key === of ? k : s.key)] : without([x], fresh)), k === of ? [] : [k]) },
  // ---------- the line ----------
  // From one place to another
  move(runs, { key, from, to }) { const r = find(runs, key), s = seen(r)[+from]; if (!s) return told(r); const was = r.steps; r.steps = was.filter(x => x !== s); const n = spot(r, +to), all = r.steps.toSpliced(n, 0, s); r.steps = was; return now(r, all, [s.key]) },
  // Everything it has, as Claude or somebody puts it in order anew
  set(runs, { key, keys }) { const r = find(runs, key), all = once(steps(keys)).slice(0, LONG); return now(r, all, all.map(s => s.key)) },
  name(runs, { key, title }) { const r = find(runs, key); r.title = title_(title); return told(r) },
  goes(runs, { key, on }) { const r = find(runs, key); if (on) r.goes = true; else delete r.goes; return told(r) },
  away(runs, { key }) { const r = runs.find(r => r.key === key), i = runs.indexOf(r); if (!r) throw new Trouble(here().runs.some(r => r.key === key) ? 'This one comes with the app, and stays.' : 'This collection is not there any more.'); runs.splice(i, 1); return { ...told(r), back: { run: r, at: i } } },
  // What another change gave back goes in here, and all is as it was.
  back(runs, { run: old, at, key, steps }) {
    if (key && Array.isArray(steps)) { const r = find(runs, key); return now(r, once(steps.flatMap(clean)), []) } if (!/^[\w-]+$/.test(old?.key ?? '') || !Array.isArray(old.steps)) throw new Trouble('There is nothing to bring back.');
    if (!runs.some(r => r.key === old.key)) { const t = (Array.isArray(old.tags) ? old.tags : []).map(tag).filter(Boolean); runs.splice(Math.max(0, +at || 0), 0, { key: old.key, title: line(old.title).slice(0, 80) || old.key, steps: once(old.steps.flatMap(clean)).slice(0, LONG), ...(t.length ? { tags: t } : {}), ...(old.goes ? { goes: true } : {}) }) } return told(find(runs, old.key)) },
};
export function collect(x) { if (!Object.hasOwn(DO, x?.do)) throw new Trouble('That cannot be done with a collection.'); return changeRuns(runs => DO[x.do](runs, x)) }
// Another cut in the place of one, wherever it stands in their collections
export const instead = (from, to) => { if (sets().some(s => s.name === 'mine' && s.runs?.some(r => r.steps.some(s => allOf(s).includes(from))))) changeRuns(runs => { for (const r of runs) r.steps = r.steps.map(s => allOf(s).includes(from) ? { ...s, ...step([...new Set(allOf(s).map(k => k === from ? to : k))], s.key === from ? to : s.key) } : s) }) };
// A song got another landing, or lost one. What stands in a collection by its number goes along. to: where each one went, -1 for gone.
export function follow(key, to) {
  const own = new RegExp(`^${key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}~(\\d+)$`), went = k => { const m = k.match(own), n = m && (to[m[1] - 1] ?? m[1] - 1); return !m ? k : n < 0 ? null : `${key}~${n + 1}` };
  changeRuns(runs => { for (const r of runs) r.steps = r.steps.flatMap(s => { const all = [...new Set(allOf(s).map(went).filter(Boolean))]; return all.length ? [{ ...step(all, went(s.key)), ...(s.on ? { on: s.on.song === key ? { song: key, land: Math.max(0, to[s.on.land] ?? s.on.land) } : s.on } : {}) }] : [] }) }) }

// ---------- what used to play over each other ----------
// A line from a talk used to come in over a song. Now each of them is a clip of its own, and the song comes after the words. So where somebody had chosen the songs
// for a line, or the two hit them together, that becomes a collection: the words, then the song, with the other songs that lay under it as what can play there
// instead. The one that played last has the dot, and it goes on by itself, as it always did. A mark says that it is done, on every device of theirs, so nothing
// they take away comes back. The lines keep what was chosen for them: an edit made from one still opens up with it.
export function unfold() {
  const st = standing(); if (st.unfolded) return []; const lib = here(), own = new Set(sets().filter(s => !s.ships).map(s => s.name)), song = o => `${o.song}~${o.land + 1}`, { voices: hit } = struck(st.hits), made = [];
  for (const v of lib.all.voices) { const said = own.has(v.set) ? v.on : [], hits = hit.get(v.key) ?? [], all = [...new Set([...said, ...hits].map(song))].filter(k => lib.part.has(k)); if (all.length) made.push({ title: v.title || v.who, steps: [{ key: v.key }, step(all, song(said[st.picks.get(v.key)?.pick] ?? hits[0] ?? said[0]))] }) }
  if (!made.length && !lib.runs.some(r => r.set === 'mine' && r.steps.some(s => s.on))) return [];
  const out = changeRuns(runs => {
    for (const r of runs) if (r.steps.some(s => s.on)) r.steps = once(r.steps.flatMap(({ on, ...s }) => on ? [s, { key: song(on) }] : [s]));
    return made.filter(m => !runs.some(r => r.steps.length === 2 && r.steps[0].key === m.steps[0].key)).slice(0, MANY - runs.length).map(m => { const title = line(m.title).slice(0, 80), r = { key: slug(title, keysOf(runs)), title, steps: m.steps, goes: true }; runs.push(r); return r.key }) });
  mark({ do: 'unfold' }); return out }
