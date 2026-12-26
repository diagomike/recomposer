// What a person has: their set, what hit them, and what YouTube said about the videos they looked at.
import fs from 'node:fs';
import path from 'node:path';
import { folder, hosted } from './folder.mjs';
import { APP, HOME } from './home.mjs';
import { sung } from './sung.mjs';
import { Offline, Rest } from './net.mjs';
import { bars } from './picture.mjs';
import { empty, heat, read, write } from './set.mjs';
import { spoken, titled, video, Trouble } from './youtube.mjs';

export { APP, HOME };
const at = (...x) => path.join(HOME, ...x);

// ---------- sets ----------
// A file is read again only when it has changed. What nobody has asked for the longest goes first when it gets too much: heft is about how large something is.
const seen = new Map(), FULL = 6e7, alike = (a, b) => a === b || (Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((x, i) => x === b[i])); let held = 0;
const once = (key, t, make, heft = 1e5) => {
  const old = seen.get(key); if (old) { seen.delete(key); if (alike(old.t, t)) { seen.set(key, old); return old.it } held -= old.heft }
  const it = make(); seen.set(key, { t, it, heft }); held += heft; for (const [k, x] of seen) { if (held <= (hosted() ? FULL/2 : FULL) || k === key) break; seen.delete(k); held -= x.heft } return it };
const load = (file, name, t = folder().stamp(file)) => { if (!t) return null; const text = folder().read(file); return text === null ? null : once(folder().key(file), t, () => read(text, name, file), text.length) };
// The ones that come with the app are the same for everybody.
const world = () => { const dir = path.join(APP, 'sets'); return fs.readdirSync(dir).filter(f => /^[\w-]+\.txt$/.test(f)).sort().map(f => { const s = fs.statSync(path.join(dir, f)); return [f.slice(0, -4), path.join(dir, f), `${s.mtimeMs} ${s.size}`] }) };
// Your own set is a file for every talk, talks/<video>.txt with the cuts from it, and mine.txt with everything else. So a change touches little, and no file gets
// too large, however many talks there are. collections.txt has what they keep together, and catalogue.txt what is known about videos, also about those nothing is
// cut from yet. Here all of it is one set again.
const talk = id => `talks/${id}.txt`, home = v => (v.cuts.find(c => c.hit) ?? v.cuts[0]).src;
function together(first, talks, known = {}, runs = []) {
  const set = { ...first, voices: [], runs: [...first.runs.filter(r => !runs.some(x => x.key === r.key)), ...runs], known: { ...known, ...first.known }, videos: { ...first.videos }, media: { ...first.media }, bad: [...first.bad] }, left = new Map(first.voices.map(v => [v.key, v])), lines = [];
  // From before every talk had a file of its own, or written there by hand. When a talk has the same cut, that one counts.
  for (const [id, s] of talks) { set.bad.push(...s.bad); Object.assign(set.videos, s.videos); Object.assign(set.media, s.media); for (const v of s.voices) { const old = left.get(v.key); if (old && home(old) === id) left.delete(v.key); lines.push([id, v]) } }
  const taken = new Set([...Object.keys(first.songs), ...first.edits.map(e => e.key), ...left.keys()]); set.voices.push(...left.values());
  // Two computers can give the same name to cuts of two talks. The second one is called a little differently, and everywhere the same.
  for (const [id, v] of lines) { let { key } = v; if (taken.has(key)) { key += id.replace(/[^a-z0-9]/gi, '').slice(0, 5).toLowerCase(); while (taken.has(key)) key += 'x' } taken.add(key); set.voices.push(key === v.key ? v : { ...v, key }) }
  return set }
const own = talks => { const [first, known, runs] = ['mine.txt', 'catalogue.txt', 'collections.txt'].map(f => load(f, 'mine')); if (!first && !talks.length && !known && !runs) return null; const set = together(first ?? empty(), talks.flatMap(([id, t]) => { const s = load(talk(id), 'mine', t); return s ? [[id, s]] : [] }), known?.known, runs?.runs); set.bad.push(...known?.bad ?? [], ...runs?.bad ?? []); return set };
// Yours first, then sets other people gave you, then the ones that come with the app. As long as nothing has changed, it is the very same list.
export function sets() {
  const f = folder(), talks = f.talks(), given = f.sets().filter(n => n !== 'mine'), ships = world(), stamp = n => f.stamp(n) ?? '';
  return once(f.key('= sets'), [stamp('mine.txt'), stamp('collections.txt'), stamp('catalogue.txt'), ...talks.flat(), ...given.flatMap(n => [n, stamp(`sets/${n}.txt`)]), ...ships.map(x => x[2])], () => {
    const mine = own(talks), out = mine ? [mine] : [], names = new Set(['mine']);
    for (const name of given) { names.add(name); const s = load(`sets/${name}.txt`, name); if (s) out.push(s) }
    for (const [name, file, t] of ships) if (!names.has(name)) out.push(once(file, t, () => Object.assign(read(fs.readFileSync(file, 'utf8'), name), { ships: true }))); return out }, 1e6);
}
// Something worked out from all of it. It is worked out again only after a set has changed, or what is in it because of a mark. Whoever gets it only looks at it.
export const steady = (what, make) => once(folder().key('= ' + what), [sets(), standing().sign], make, 3e6);
// The same for what moves with every mark
export const lately = make => once(folder().key('= use'), [sets(), standing().sign, folder().stamp('marks.jsonl') ?? ''], make, 5e5);
const EMPTY = '# Your own set. Recomposer writes it, and you can too. The rows are explained in sets/README.md.\n';
// Change a set of yours: the first one, or one you gave a name. The version before the change stays beside it.
// only: the videos whose cuts it can change, when that is known. The others are not opened then, and must not be touched.
export const change = (how, name = 'mine', title = name, only) => folder().alone(() => {
  if (name === 'mine') return changeOwn(how, only); const f = `sets/${name}.txt`, old = folder().read(f);
  if (old === null && world().some(([n]) => n === name)) throw new Trouble(`The set called ${name} comes with the app. Save into one of your own.`);
  const set = read(old ?? `set ${title}\n`, name), given = how(set); unread(set.bad); save(f, old, write(set)); return given;
});
const unread = bad => { if (bad.length) throw new Trouble(`${bad[0].split(' ')[0]} has a row that cannot be read, so nothing was changed. ${bad[0]}`) }, some = (all, ids) => Object.fromEntries(Object.entries(all).filter(([id]) => ids.has(id)));
const save = (f, old, body) => { if (body === old) return; if (old !== null) folder().write(f.replace(/\.txt$/, '.before.txt'), old); folder().write(f, body) };
// What still stands in mine.txt from before every talk had a file moves out with the first change to its talk, or all at once when nobody says which one it is.
function changeOwn(how, only) {
  const f = folder(), asked = only && new Set(only), old = f.read('mine.txt'), first = read(old ?? EMPTY), files = f.talks().map(x => x[0]), open = new Set(only ? only.filter(id => files.includes(id)) : files), body = new Map([...open].map(id => [id, f.read(talk(id))])), parts = new Map(files.map(id => [id, open.has(id) ? read(body.get(id), 'mine', talk(id)) : load(talk(id), 'mine')]));
  const still = new Set(files.filter(id => !open.has(id)).flatMap(id => parts.get(id).voices)), set = together(first, [...parts], load('catalogue.txt', 'mine')?.known), given = how(set); unread([...first.bad, ...[...open].flatMap(id => parts.get(id).bad)]);
  // Everything that was opened, and every talk that has got something it did not have.
  const early = new Set(asked ? first.voices.filter(v => !asked.has(home(v))) : []), stay = set.voices.filter(v => early.has(v)), lines = new Map(), uses = all => all.flatMap(v => v.cuts.map(c => c.src)), touched = new Set(open); for (const v of set.voices) { if (early.has(v)) continue; const id = home(v); lines.has(id) ? lines.get(id).push(v) : lines.set(id, [v]); if (!still.has(v)) touched.add(id) }
  for (const id of touched) { const voices = lines.get(id) ?? [], part = parts.get(id), ids = new Set([id, ...uses(voices)]); if (voices.length || part) save(talk(id), body.has(id) ? body.get(id) : f.read(talk(id)), write({ ...empty(), notes: part?.notes, facts: part?.facts, after: part?.after, voices, videos: some(set.videos, ids), media: some(set.media, ids) })) }
  // What is known about a video stands where it is used, and what nobody uses stays in here.
  const here = new Set([...Object.values(set.songs).flatMap(s => [s.src, s.bed]), ...uses(set.edits), ...uses(stay)]), said = new Set([...files, ...uses(set.voices)]), rest = all => some(all, new Set(Object.keys(all).filter(id => here.has(id) || !said.has(id))));
  save('mine.txt', old, write({ ...set, voices: stay, runs: first.runs, known: first.known, videos: rest(set.videos), media: rest(set.media) })); return given }
// What an older Recomposer kept in one file gets its file for every talk, once. There the voices over a song said by their order how it feels first, so that is written down.
export function apart() { if (load('mine.txt', 'mine')?.voices.length) change(set => { for (const s of Object.values(set.songs)) { const over = s.feels ? [] : [...new Set(set.voices.filter(v => v.on.some(o => o.song === s.key)).map(v => v.feel))]; if (over.length > 1) s.feels = over } }) }
const changeFile = (f, first, how) => folder().alone(() => { const old = folder().read(f), set = read(old ?? first, 'mine', f); unread(set.bad); const given = how(set); save(f, old, write(set)); return given });
// What is known about videos, cut or not: how changes the rows, id > what is known.
export const changeCatalogue = how => changeFile('catalogue.txt', '# What is known about videos: the ones something is cut from, and the ones that wait.\n', set => how(set.known));
// What somebody keeps together: how changes the list of their collections, the first one on top.
export const changeRuns = how => changeFile('collections.txt', '# What you keep together. Every collection plays from its first row to its last.\n', set => how(set.runs, set));
// Which Claude was here last, so that the app opens that one again.
export const guest = { get: () => { try { return JSON.parse(folder().read('claude.json')).name } catch { return '' } }, set: name => folder().write('claude.json', JSON.stringify({ name })) };

// ---------- what you did ----------
// ask is something they want from Claude, asked is Claude's answer to it, read that they saw it. want is something the website cannot fetch by itself:
// the app on a computer of theirs does, and says got, or why not. go is a place in the library somebody went to, pin one that shall always stand in view. unfold:
// what used to play over each other here has become collections (lib/collect.mjs).
const KINDS = new Set(['unfold', 'go', 'pin', 'unpin', 'hit', 'unhit', 'song', 'stay', 'take', 'untake', 'mix', 'add', 'unadd', 'ask', 'asked', 'read', 'tag', 'untag', 'want', 'got']);
// In the order they were made, wherever that was: what a phone and a computer marked apart from each other can stand in the file the other way round.
export const marks = () => (folder().read('marks.jsonl') ?? '').split('\n').filter(x => x.trim()).flatMap(x => { try { return [JSON.parse(x)] } catch { return [] } }).sort((a, b) => (a.at ?? '') < (b.at ?? '') ? -1 : (a.at ?? '') > (b.at ?? '') ? 1 : 0);
// What may stand in a row of the file, also when a newer Recomposer wrote it
export const marked = row => { try { return row.length < 3000 && /^[a-z]{2,12}$/.test(JSON.parse(row).do) } catch { return false } };
export function mark(v) { if (!KINDS.has(v?.do)) return null; const row = { ...v, at: new Date().toISOString().slice(0, 19) }; folder().alone(() => folder().add('marks.jsonl', JSON.stringify(row))); return row }
// Marks that take each other back, worked out: what is still true. Whoever gets it only looks at it.
export const standing = all => all ? stand(all) : once(folder().key('= marks'), folder().stamp('marks.jsonl') ?? '', () => stand(marks()), 1e6);
function stand(all) {
  const hits = new Map(), added = new Map(), asks = new Map(), answers = new Map(), stays = new Map(), tags = new Map(), wants = new Map(), lost = new Map(), takes = new Map(), picks = new Map(), pins = new Set(), lately = []; let mix = null, last = null, unfolded = false;
  for (const m of all) {
    if (m.do === 'hit') hits.set(m.what, m); else if (m.do === 'unhit') hits.delete(m.what); else if (m.do === 'add') added.set(m.what, m.kind ?? null); else if (m.do === 'unadd') added.delete(m.what);
    else if (m.do === 'ask') asks.set(m.id, m); else if (m.do === 'asked') { const a = asks.get(m.id); asks.delete(m.id); if (a && m.said) answers.set(m.id, { ...a, said: m.said, keys: m.keys ?? [], done: m.at }) } else if (m.do === 'read') answers.delete(m.id); else if (m.do === 'stay') { stays.set(m.what, (stays.get(m.what) ?? 0) + m.secs); last = m } else if (m.do === 'song') { picks.delete(m.voice); picks.set(m.voice, m) } else if (m.do === 'mix') mix = m; else if (m.do === 'unfold') unfolded = true; else if (m.do === 'pin') pins.add(m.what); else if (m.do === 'unpin') pins.delete(m.what);
    else if (m.do === 'want' || m.do === 'got') { const k = `${m.what} ${m.snug ?? ''}`; wants.delete(k); lost.delete(k); if (m.do === 'want') wants.set(k, m); else if (m.why) lost.set(k, m) }
    else if (m.do === 'take') takes.set(m.id, m); else if (m.do === 'untake') takes.delete(m.id);
    // Many cuts at once are one row: all instead of what
    else if ((m.do === 'tag' || m.do === 'untag') && m.tag) { for (const what of Array.isArray(m.all) ? m.all : [m.what]) { if (!tags.has(what)) tags.set(what, new Map()); tags.get(what).set(m.tag, m.do === 'tag') } if (m.do === 'tag') lately.unshift(m.tag) }
  }
  const late = [...new Set(lately)];      // tags: cut > category > put in or taken out. sign: what of all this changes the library, and nothing else
  return { hits, added, asks: [...asks.values()], answers: [...answers.values()].slice(-6), stays, tags, wants: [...wants.values()], lost: [...lost.values()], takes: [...takes.values()], picks, pins: [...pins], mix, last, unfolded, lately: late, sign: JSON.stringify([[...added], [...tags].map(([k, t]) => [k, [...t]]), late]) };
}

// ---------- videos ----------
// What YouTube said about a video, with the words of a talk, stays on the computer that asked. A set carries the rest of it: title, length, graph, level.
const busy = new Map(), file = id => `videos/${id}.json`;
const inSets = id => { for (const s of sets()) { const v = s.videos[id], m = s.media[id] ?? {}; if (v?.title) return { heat: [], ...v, kind: Object.values(s.songs).some(x => x.src === id) ? 'song' : 'talk', loud: m.lkfs, bars: m.bars, notice: m.notice } } return null };
export function known(id) { if (hosted()) return inSets(id); const t = folder().stamp(file(id)); if (!t) return t; const size = +t.split(' ').at(-1) || 1e5; return once(folder().key(file(id)), t, () => JSON.parse(folder().read(file(id))), size) }
export const kindOf = v => v.kind ?? (v.music && v.dur < 900 ? 'song' : 'talk');
// What there is to know about a talk without its words: enough to play it and to mark a line by ear.
export async function least(id, length) { const v = inSets(id) ?? sets().map(s => s.known[id]).find(Boolean) ?? await titled(id).catch(() => null), dur = v?.dur || Math.round(+length) || 0; return v && kindOf({ ...v, dur }) === 'talk' ? { heat: [], ...v, id, dur, kind: 'talk' } : null }
// Everything about one video, asked for once. A song is kept with the times of its lines and never their words. The website does not look into YouTube:
// about a video that is in no set it learns the title and who made it, and length is what the player on the page says. bare: the least will do while YouTube holds the
// words of a talk back, and for ten minutes nobody asks for them again.
const refused = new Map();
export function look(id, { kind, fresh, length, graph, name, bare } = {}) {
  const old = known(id); if (hosted()) return Promise.resolve(old ?? titled(id)).then(v => { const dur = v.dur || Math.round(+length) || 0; return { ...v, dur, heat: v.heat?.length ? v.heat : /^[0-9a-z]{20,200}$/.test(graph ?? '') ? heat(graph, dur) : [], kind: kind ?? kindOf(v) } });
  const since = Date.now() - Date.parse(old?.got), late = old && kindOf(old) === 'song' && old.sung === undefined;      // whoever knows when its lines are sung could not be asked: soon again. No graph yet: some days later
  if (old && !fresh && (!kind || kindOf(old) === kind) && (late ? since < 6e5 : old.heat?.length || since < 3*864e5)) return Promise.resolve(old);
  const spare = e => (kind === 'song' ? Promise.resolve(null) : least(id, length)).then(v => { if (v) return v; throw e }), no = refused.get(id); if (bare && !fresh && no && Date.now() - no.at < 6e5) return spare(no.why);
  if (!busy.has(id)) busy.set(id, (async () => {
    const v = await video(id, kind); if (kind) v.kind = kind; const song = kindOf(v) === 'song';
    const [black, words] = await Promise.all([bars(id).catch(() => null), song ? sung(v, name) : spoken(v)]);
    v.bars = black ?? [0, 0]; if (song) v.sung = words; else v.words = words; delete v.tracks; folder().write(file(id), JSON.stringify(v)); refused.delete(id); return v;
  })().catch(e => { if (old && (!kind || kindOf(old) === kind) && (e instanceof Rest || e instanceof Offline)) return old; throw e }).finally(() => busy.delete(id)));      // what was known stays good while nobody can be asked
  return bare ? busy.get(id).catch(e => { if (!(e instanceof Rest || e instanceof Offline)) throw e; refused.set(id, { at: Date.now(), why: e }); return spare(e) }) : busy.get(id);
}
// A film or a song on this computer is kept beside them, in the same form.
export function facts(id, v) { folder().write(file(id), JSON.stringify(v)); return v }
export const picture = name => { for (const f of [at('pictures', `${name}.jpg`)]) { try { return fs.readFileSync(f) } catch { /* not made by hand */ } } return null };

// Something changed on disk, by you, by Claude or by another window.
export function watch(tell) {
  const files = { 'mine.txt': 'set', 'marks.jsonl': 'marks', sets: 'set', talks: 'set', 'catalogue.txt': 'set', 'collections.txt': 'set', 'line.json': 'line', 'history.json': 'history' }, state = () => Object.keys(files).map(f => folder().stamp(f)); let was = state();
  const t = setInterval(() => { const now = state(), what = now.flatMap((x, i) => x === was[i] ? [] : [Object.values(files)[i]]); was = now; if (what.length) tell([...new Set(what)]) }, 700); t.unref(); return () => clearInterval(t);
}
