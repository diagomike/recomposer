// Categories, and the headings they stand under: what somebody sorts their library by. A person does it in the library, Claude with a tool, and both come
// through here. Which cuts are in a category stands in the marks, so nothing that was saved is written anew, and two devices never get in each other's way.
// Under which heading it stands is a row of your own set. That is why a category can be there before anything is in it.
import { here, partsOf } from './here.mjs';
import { line } from './keep.mjs';
import { FEELS, FREE } from './library.mjs';
import { Trouble } from './net.mjs';
import { address } from './places.mjs';
import { LOOSE, tag } from './set.mjs';
import { change, mark, sets, standing } from './store.mjs';

// A row of the marks holds many cuts, but not any number of them.
const LOT = 2000, MANY = 400, note = (keys, t, on, by) => {
  let some = [], size = 0; const out = () => { if (some.length) mark({ do: on ? 'tag' : 'untag', ...(some.length > 1 ? { all: some } : { what: some[0] }), tag: t, ...(by ? { by } : {}) }); some = []; size = 0 };
  for (const k of keys) { if (size + k.length > LOT) out(); some.push(k); size += k.length + 3 } out() };
const any = name => { const t = tag(name); if (!t) throw new Trouble('Give the category a name.'); return t };
// The seven feelings are there for everybody, and every cut has one of them. They are not made, renamed or taken away.
const own = name => { const t = any(name); if (FEELS.includes(t)) throw new Trouble(`${t[0].toUpperCase() + t.slice(1)} is one of the seven feelings. Every cut has one of them, and you change it in the cut.`); if (t === FREE) throw new Trouble('That category comes by itself with every song that names its maker.'); return t };
const inside = (lib, t) => [...lib.part.values()].flatMap(([p]) => p.tags.includes(t) ? [p.key] : []), known = (lib, t) => lib.own.has(t) || lib.theme.has(t) || inside(lib, t).length > 0;
// A heading that is there already is meant, however it is written.
const headings = lib => [...new Set([...lib.theme.values(), ...lib.heads])], same = (a, b) => a.toLowerCase() === b.toLowerCase(), head = (lib, name) => { const n = line(name).replace(/\s+/g, ' ').slice(0, 60); if (!n || n === LOOSE) return LOOSE; return headings(lib).find(h => same(h, n)) ?? n };
const rows = () => (sets().find(s => s.name === 'mine')?.themes ?? []).map(({ name, tags }) => ({ name, tags: [...tags] }));
const lay = (set, t, to) => { for (const x of set.themes) x.tags = x.tags.filter(y => y !== t); if (to == null) return; const row = set.themes.find(x => x.name === to); row ? row.tags.push(t) : set.themes.push({ name: to, tags: [t] }) };
const arrange = how => change(set => { how(set); set.themes = set.themes.filter(x => x.tags.length || x.name !== LOOSE) }, 'mine', 'mine', []);
// A place that stands in the bar goes along with the new name. was: from which address to which
const repin = (k, from, to) => standing().pins.flatMap(a => { const q = Object.fromEntries(new URLSearchParams(a)), all = k === 'tag' ? (q.tag ?? '').split(',') : [q[k]]; if (!all.includes(from)) return []; const b = address({ ...q, [k]: [...new Set(all.map(x => x === from ? to : x))].join() }); return [[a, b]] }), pin = all => { for (const [from, to] of all) { mark({ do: 'unpin', what: from }); mark({ do: 'pin', what: to }) } return all };
const told = t => { const lib = here(); return { name: t, n: inside(lib, t).length, under: lib.theme.get(t) ?? '' } };
const parts = (lib, keys) => { if (!Array.isArray(keys) || !keys.length) throw new Trouble('Say which cuts.'); const lost = [], out = new Map(); for (const k of keys) { const all = partsOf(lib, String(k)); if (!all.length) lost.push(String(k)); for (const p of all) out.set(p.key, p) } return [[...out.values()], lost] };

// Everything gives back, beside what it did, how it was before: back, for whoever wants that again.
const CATEGORY = {
  make({ name, under, keys, by }) { const t = own(name), lib = here(), had = known(lib, t), was = rows(); if (!had || under !== undefined) arrange(set => lay(set, t, head(lib, under ?? ''))); const got = keys?.length ? CATEGORY.put({ name: t, keys, by }) : {}; return { ...got, ...told(t), had, back: { rows: was, marks: got.back?.marks ?? [] } } },
  put({ name, keys, by }) { const t = any(name), lib = here(), [all, lost] = parts(lib, keys), some = all.filter(p => p.feel !== t && !p.tags.includes(t)).map(p => p.key); note(some, t, true, by); return { ...told(t), changed: some, lost, back: { marks: [{ tag: t, on: false, keys: some }] } } },
  take({ name, keys, by }) { const t = any(name), lib = here(), [all, lost] = parts(lib, keys), some = all.filter(p => p.tags.includes(t)).map(p => p.key); if (!some.length && all.some(p => p.feel === t)) throw new Trouble('That is how it feels. You can change it in the library.'); note(some, t, false, by); return { ...told(t), changed: some, lost, back: { marks: [{ tag: t, on: true, keys: some }] } } },
  // Another name. If there is a category called that already, the two become one.
  name({ name, to, by }) {
    const t = own(name), u = own(to), lib = here(); if (!known(lib, t)) throw new Trouble(`There is no category called ${t}.`); if (t === u) return told(t); const was = rows(), had = known(lib, u), keys = inside(lib, t), more = keys.filter(k => { const p = lib.part.get(k)[0]; return p.feel !== u && !p.tags.includes(u) }), at = lib.theme.get(t) ?? LOOSE;
    note(more, u, true, by); note(keys, t, false, by); arrange(set => { lay(set, t, null); if (!had) lay(set, u, at) }); return { ...told(u), had, back: { rows: was, pins: pin(repin('tag', t, u)), marks: [{ tag: t, on: true, keys }, { tag: u, on: false, keys: more }] } } },
  under({ name, under }) { const t = own(name), lib = here(), was = rows(); if (!known(lib, t)) throw new Trouble(`There is no category called ${t}.`); arrange(set => lay(set, t, head(lib, under))); return { ...told(t), back: { rows: was } } },
  // Only the category goes. The cuts that were in it stay where they are.
  away({ name, by }) { const t = own(name), lib = here(), was = rows(), keys = inside(lib, t); if (!known(lib, t)) throw new Trouble(`There is no category called ${t}.`); note(keys, t, false, by); arrange(set => lay(set, t, null)); return { name: t, n: 0, under: '', changed: keys, back: { rows: was, marks: [{ tag: t, on: true, keys }] } } },
};
const headed = (lib, name) => { const n = head(lib, name); if (n === LOOSE) throw new Trouble('Give the heading a name.'); return n }, there = (lib, name) => { const n = headed(lib, name); if (!headings(lib).includes(n)) throw new Trouble(`There is no heading called ${n}.`); return n };
const beneath = (lib, h) => [...new Set([...[...lib.theme].filter(x => x[1] === h).map(x => x[0]), ...rows().filter(x => x.name === h).flatMap(x => x.tags)])];
const HEADING = {
  make({ name }) { const lib = here(), h = headed(lib, name), had = headings(lib).includes(h), was = rows(); if (!had) arrange(set => set.themes.push({ name: h, tags: [] })); return { name: h, had, n: beneath(here(), h).length, back: { rows: was } } },
  name({ name, to }) { const lib = here(), h = there(lib, name), said = headed(lib, to), next = same(said, h) ? line(to).replace(/\s+/g, ' ').slice(0, 60) : said, was = rows(), tags = beneath(lib, h); arrange(set => { set.themes = set.themes.filter(x => x.name !== h); if (!set.themes.some(x => x.name === next)) set.themes.push({ name: next, tags: [] }); for (const t of tags) lay(set, t, next) }); return { name: next, n: tags.length, back: { rows: was, pins: pin(repin('theme', h, next)) } } },
  // Its categories stay, and stand under no heading then.
  away({ name }) { const lib = here(), h = there(lib, name), was = rows(), tags = beneath(lib, h); arrange(set => { set.themes = set.themes.filter(x => x.name !== h); for (const t of tags) lay(set, t, LOOSE) }); return { name: h, n: tags.length, back: { rows: was } } },
};
function back({ rows: was, marks, pins }) {
  const lib = here(); if (Array.isArray(was)) { const seen = new Set(), all = was.slice(0, MANY).flatMap(r => { const name = line(r?.name).slice(0, 60); if (!name || seen.has(name) || !Array.isArray(r.tags)) return []; seen.add(name); return [{ name, tags: [...new Set(r.tags.map(tag).filter(Boolean))] }] }); change(set => { set.themes = all }, 'mine', 'mine', []) }
  for (const m of (Array.isArray(marks) ? marks : []).slice(0, 4)) if (tag(m?.tag) && Array.isArray(m.keys)) note(m.keys.filter(k => lib.part.has(k)), tag(m.tag), !!m.on);
  if (Array.isArray(pins)) { const at = a => address(Object.fromEntries(new URLSearchParams(String(a).slice(0, 1500)))); pin(pins.slice(0, 20).flatMap(p => Array.isArray(p) && at(p[0]) && at(p[1]) ? [[at(p[1]), at(p[0])]] : [])) } return {} }
const doing = (all, what) => x => { if (x?.do === 'back') return back(x.back ?? {}); if (!Object.hasOwn(all, x?.do)) throw new Trouble(`That cannot be done with a ${what}.`); return all[x.do](x) };
export const category = doing(CATEGORY, 'category'), heading = doing(HEADING, 'heading');
