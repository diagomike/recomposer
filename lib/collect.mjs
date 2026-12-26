// Collections: what somebody keeps together, to go back and forth in it. Saving a cut is one press. Where it belongs is a second one, or never said. A cut can be
// in as many collections as fit, and it stays where it came from.
import { here, partsOf } from './here.mjs';
import { line, slug } from './keep.mjs';
import { tag } from './set.mjs';
import { changeRuns } from './store.mjs';
import { Trouble } from './net.mjs';

const MANY = 200, LONG = 500, over = o => o?.song ? { on: { song: String(o.song), land: Math.max(0, +o.land || 0) } } : {};
// What is given comes as keys, in the order they shall play. A song without a number is every place it lands on.
const steps = keys => { const lib = here(), out = [], lost = []; for (const x of keys ?? []) { const { key, on } = typeof x === 'string' ? { key: x } : x, all = partsOf(lib, String(key)); if (!all.length) lost.push(key); for (const p of all) out.push({ key: p.key, ...over(on) }) } if (lost.length) throw new Trouble(`Not in the library: ${lost.slice(0, 8).join(', ')}.`); return out };
const find = (runs, key) => { const r = runs.find(r => r.key === key); if (!r) throw new Trouble('This collection is not there any more.'); return r }, told = r => ({ key: r.key, title: r.title || r.key, n: r.steps.length, goes: !!r.goes }), first = (runs, r) => { runs.splice(runs.indexOf(r), 1); runs.unshift(r) };
const DO = {
  make(runs, { title, keys, tags, goes }) { const name = line(title).slice(0, 80); if (!name) throw new Trouble('Give the collection a name.'); if (runs.length >= MANY) throw new Trouble(`There are ${MANY} collections. Take one out first.`); const own = steps(keys), old = runs.find(r => (r.title || r.key).toLowerCase() === name.toLowerCase()); if (old) return DO.put(runs, { key: old.key, keys });
    const r = { key: slug(name, new Set(runs.map(r => r.key))), title: name, steps: own.slice(0, LONG) }, t = [...new Set((tags ?? []).map(tag).filter(Boolean))]; if (t.length) r.tags = t; if (goes) r.goes = true; runs.unshift(r); return told(r) },
  put(runs, { key, keys, at }) { const r = find(runs, key), more = steps(keys).filter(s => !r.steps.some(x => x.key === s.key)); if (r.steps.length + more.length > LONG) throw new Trouble(`A collection holds ${LONG} cuts.`); r.steps.splice(at ?? r.steps.length, 0, ...more); first(runs, r); return { ...told(r), changed: more.map(s => s.key) } },
  // Once more into the one that got something last
  again(runs, { keys }) { return runs.length ? DO.put(runs, { key: runs[0].key, keys }) : { none: true } },
  take(runs, { key, keys }) { const r = find(runs, key), gone = new Set((keys ?? []).map(String)), was = r.steps; r.steps = was.filter(s => !gone.has(s.key)); return { ...told(r), changed: was.filter(s => gone.has(s.key)).map(s => s.key), back: { key, steps: was } } },
  // Where a cut stands in it: from one place to another
  move(runs, { key, from, to }) { const r = find(runs, key), [s] = r.steps.splice(+from, 1); if (s) r.steps.splice(Math.max(0, Math.min(r.steps.length, +to)), 0, s); return told(r) },
  // Everything it has, as Claude or somebody puts it in order anew
  set(runs, { key, keys }) { const r = find(runs, key); r.steps = steps(keys).filter((s, i, all) => all.findIndex(x => x.key === s.key) === i).slice(0, LONG); return told(r) },
  // Over which song a line comes in here
  over(runs, { key, of, on }) { const s = find(runs, key).steps.find(s => s.key === of); if (s) { delete s.on; Object.assign(s, over(on)) } return told(find(runs, key)) },
  name(runs, { key, title }) { const r = find(runs, key), name = line(title).slice(0, 80); if (!name) throw new Trouble('Give the collection a name.'); r.title = name; return told(r) },
  goes(runs, { key, on }) { const r = find(runs, key); if (on) r.goes = true; else delete r.goes; return told(r) },
  away(runs, { key }) { const r = find(runs, key), i = runs.indexOf(r); runs.splice(i, 1); return { ...told(r), back: { run: r, at: i } } },
  back(runs, { run, at, key, steps }) { if (key && Array.isArray(steps)) { const r = find(runs, key); r.steps = steps.filter(s => s?.key).slice(0, LONG).map(s => ({ key: String(s.key), ...over(s.on) })); return told(r) } if (!run?.key || !Array.isArray(run.steps)) throw new Trouble('There is nothing to bring back.'); if (!runs.some(r => r.key === run.key)) runs.splice(Math.max(0, +at || 0), 0, run); return told(find(runs, run.key)) },
};
export function collect(x) { if (!Object.hasOwn(DO, x?.do)) throw new Trouble('That cannot be done with a collection.'); return changeRuns(runs => DO[x.do](runs, x)) }
// A song got another landing, or lost one. What stands in a collection by its number goes along. to: where each one went, -1 for gone.
export function follow(key, to) { const own = new RegExp(`^${key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}~(\\d+)$`), at = s => { const m = s.match(own); return m ? to[m[1] - 1] ?? m[1] - 1 : null }; changeRuns(runs => { for (const r of runs) { r.steps = r.steps.flatMap(s => { const n = at(s.key), l = s.on?.song === key ? { on: { song: key, land: Math.max(0, to[s.on.land] ?? s.on.land) } } : {}; return n === null ? [{ ...s, ...l }] : n < 0 ? [] : [{ ...s, key: `${key}~${n + 1}` }] }) } }) }
