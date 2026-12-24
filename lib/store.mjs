// What a person has: their set, what hit them, and what YouTube said about the videos they looked at.
import fs from 'node:fs';
import path from 'node:path';
import { folder, hosted } from './folder.mjs';
import { APP, HOME } from './home.mjs';
import { sung } from './sung.mjs';
import { Offline, Rest } from './net.mjs';
import { bars } from './picture.mjs';
import { heat, read, write } from './set.mjs';
import { spoken, titled, video, Trouble } from './youtube.mjs';

export { APP, HOME };
const at = (...x) => path.join(HOME, ...x);

// ---------- sets ----------
// A file is read again only when it has changed.
const seen = new Map(), once = (key, t, make) => { const old = seen.get(key); if (old?.t === t) return old.it; if (seen.size > 60) seen.delete(seen.keys().next().value); const it = make(); seen.set(key, { t, it }); return it };
const load = (file, name) => { const t = folder().stamp(file); return t && once(folder().key(file), t, () => read(folder().read(file), name)) };
// The ones that come with the app are the same for everybody.
const world = () => { const dir = path.join(APP, 'sets'); return fs.readdirSync(dir).filter(f => /^[\w-]+\.txt$/.test(f)).sort().map(f => { const s = fs.statSync(path.join(dir, f)); return [f.slice(0, -4), path.join(dir, f), `${s.mtimeMs} ${s.size}`] }) };
// Yours first, then sets other people gave you, then the ones that come with the app.
export function sets() {
  const own = load('mine.txt', 'mine'), out = own ? [own] : [], names = new Set(['mine']);
  for (const name of folder().sets()) if (!names.has(name)) { names.add(name); const s = load(`sets/${name}.txt`, name); if (s) out.push(s) }
  for (const [name, f, t] of world()) if (!names.has(name)) out.push(once(f, t, () => Object.assign(read(fs.readFileSync(f, 'utf8'), name), { ships: true }))); return out;
}
// Something worked out from all of it. It is worked out again only after a set or a mark has changed. Whoever gets it only looks at it.
export const steady = (what, make) => once(folder().key(what), ['mine.txt', 'marks.jsonl', ...folder().sets().map(n => `sets/${n}.txt`)].map(f => folder().stamp(f)).concat(world().map(x => x[2])).join('|'), make);
const EMPTY = '# Your own set. Recomposer writes it, and you can too. The rows are explained in sets/README.md.\n';
// Change a set of yours: the first one, or one you gave a name. The version before the change stays beside it.
export const change = (how, name = 'mine', title = name) => folder().alone(() => {
  const f = name === 'mine' ? 'mine.txt' : `sets/${name}.txt`, old = folder().read(f);
  if (old === null && name !== 'mine' && world().some(([n]) => n === name)) throw new Trouble(`The set called ${name} comes with the app. Save into one of your own.`);
  const set = read(old ?? (name === 'mine' ? EMPTY : `set ${title}\n`), name), given = how(set); if (set.bad.length) throw new Trouble(`${path.basename(f)} has a row that cannot be read, so nothing was changed. ${set.bad[0]}`);
  if (old !== null) folder().write(f.replace(/\.txt$/, '.before.txt'), old); folder().write(f, write(set)); return given;
});
// Which Claude was here last, so that the app opens that one again.
export const guest = { get: () => { try { return JSON.parse(folder().read('claude.json')).name } catch { return '' } }, set: name => folder().write('claude.json', JSON.stringify({ name })) };

// ---------- what you did ----------
// ask is something they want from Claude, asked is Claude's answer to it, read that they saw it. want is something the website cannot fetch by itself:
// the app on a computer of theirs does, and says got, or why not.
const KINDS = new Set(['hit', 'unhit', 'song', 'stay', 'take', 'untake', 'mix', 'add', 'unadd', 'ask', 'asked', 'read', 'tag', 'untag', 'want', 'got']);
// In the order they were made, wherever that was: what a phone and a computer marked apart from each other can stand in the file the other way round.
export const marks = () => (folder().read('marks.jsonl') ?? '').split('\n').filter(x => x.trim()).flatMap(x => { try { return [JSON.parse(x)] } catch { return [] } }).sort((a, b) => (a.at ?? '') < (b.at ?? '') ? -1 : (a.at ?? '') > (b.at ?? '') ? 1 : 0);
// What may stand in a row of the file, also when a newer Recomposer wrote it
export const marked = row => { try { return row.length < 3000 && /^[a-z]{2,12}$/.test(JSON.parse(row).do) } catch { return false } };
export function mark(v) { if (!KINDS.has(v?.do)) return null; const row = { ...v, at: new Date().toISOString().slice(0, 19) }; folder().alone(() => folder().add('marks.jsonl', JSON.stringify(row))); return row }
// Marks that take each other back, worked out: what is still true.
export function standing(all = marks()) {
  const hits = new Map(), added = new Map(), asks = new Map(), answers = new Map(), stays = new Map(), tags = new Map(), wants = new Map(), lost = new Map(), lately = [];
  for (const m of all) {
    if (m.do === 'hit') hits.set(m.what, m); else if (m.do === 'unhit') hits.delete(m.what); else if (m.do === 'add') added.set(m.what, m.kind ?? null); else if (m.do === 'unadd') added.delete(m.what);
    else if (m.do === 'ask') asks.set(m.id, m); else if (m.do === 'asked') { const a = asks.get(m.id); asks.delete(m.id); if (a && m.said) answers.set(m.id, { ...a, said: m.said, keys: m.keys ?? [], done: m.at }) } else if (m.do === 'read') answers.delete(m.id); else if (m.do === 'stay') stays.set(m.what, (stays.get(m.what) ?? 0) + m.secs);
    else if (m.do === 'want' || m.do === 'got') { const k = `${m.what} ${m.snug ?? ''}`; wants.delete(k); lost.delete(k); if (m.do === 'want') wants.set(k, m); else if (m.why) lost.set(k, m) }
    else if ((m.do === 'tag' || m.do === 'untag') && m.tag) { if (!tags.has(m.what)) tags.set(m.what, new Map()); tags.get(m.what).set(m.tag, m.do === 'tag'); if (m.do === 'tag') lately.unshift(m.tag) }
  }
  return { hits, added, asks: [...asks.values()], answers: [...answers.values()].slice(-6), stays, tags, wants: [...wants.values()], lost: [...lost.values()], lately: [...new Set(lately)] };      // tags: cut > category > put in or taken out
}

// ---------- videos ----------
// What YouTube said about a video, with the words of a talk, stays on the computer that asked. A set carries the rest of it: title, length, graph, level.
const busy = new Map(), file = id => `videos/${id}.json`;
const inSets = id => { for (const s of sets()) { const v = s.videos[id], m = s.media[id] ?? {}; if (v?.title) return { heat: [], ...v, kind: Object.values(s.songs).some(x => x.src === id) ? 'song' : 'talk', loud: m.lkfs, bars: m.bars, notice: m.notice } } return null };
export function known(id) { if (hosted()) return inSets(id); const t = folder().stamp(file(id)); return t && once(folder().key(file(id)), t, () => JSON.parse(folder().read(file(id)))) }
export const kindOf = v => v.kind ?? (v.music && v.dur < 900 ? 'song' : 'talk');
// Everything about one video, asked for once. A song is kept with the times of its lines and never their words. The website does not look into YouTube:
// about a video that is in no set it learns the title and who made it, and length is what the player on the page says.
export function look(id, { kind, fresh, length, graph, name } = {}) {
  const old = known(id); if (hosted()) return Promise.resolve(old ?? titled(id)).then(v => { const dur = v.dur || Math.round(+length) || 0; return { ...v, dur, heat: v.heat?.length ? v.heat : /^[0-9a-z]{20,200}$/.test(graph ?? '') ? heat(graph, dur) : [], kind: kind ?? kindOf(v) } });
  const since = Date.now() - Date.parse(old?.got), late = old && kindOf(old) === 'song' && old.sung === undefined;      // whoever knows when its lines are sung could not be asked: soon again. No graph yet: some days later
  if (old && !fresh && (!kind || kindOf(old) === kind) && (late ? since < 6e5 : old.heat?.length || since < 3*864e5)) return Promise.resolve(old);
  if (!busy.has(id)) busy.set(id, (async () => {
    const v = await video(id, kind); if (kind) v.kind = kind; const song = kindOf(v) === 'song';
    const [black, words] = await Promise.all([bars(id).catch(() => null), song ? sung(v, name) : spoken(v)]);
    v.bars = black ?? [0, 0]; if (song) v.sung = words; else v.words = words; delete v.tracks; folder().write(file(id), JSON.stringify(v)); return v;
  })().catch(e => { if (old && (!kind || kindOf(old) === kind) && (e instanceof Rest || e instanceof Offline)) return old; throw e }).finally(() => busy.delete(id)));      // what was known stays good while nobody can be asked
  return busy.get(id);
}
// A film or a song on this computer is kept beside them, in the same form.
export function facts(id, v) { folder().write(file(id), JSON.stringify(v)); return v }
export const picture = name => { for (const f of [at('pictures', `${name}.jpg`)]) { try { return fs.readFileSync(f) } catch { /* not made by hand */ } } return null };

// Something changed on disk, by you, by Claude or by another window.
export function watch(tell) {
  const state = () => ['mine.txt', 'marks.jsonl', 'sets', 'line.json', 'history.json'].map(f => folder().stamp(f)); let was = state();
  const t = setInterval(() => { const now = state(), what = now.flatMap((x, i) => x === was[i] ? [] : [['set', 'marks', 'set', 'line', 'history'][i]]); was = now; if (what.length) tell([...new Set(what)]) }, 700); t.unref(); return () => clearInterval(t);
}
