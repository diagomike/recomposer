// What a person has on this computer: their set, what hit them, and what YouTube said about the videos they looked at.
// Everything lives in one folder and nothing in it is ever sent anywhere.
import fs from 'node:fs';
import path from 'node:path';
import { APP, HOME } from './home.mjs';
import { sung } from './sung.mjs';
import { Offline, Rest } from './net.mjs';
import { bars } from './picture.mjs';
import { read, write } from './set.mjs';
import { spoken, video, Trouble } from './youtube.mjs';

export { APP, HOME };
const at = (...x) => path.join(HOME, ...x), make = f => fs.mkdirSync(path.dirname(f), { recursive: true });
const text = f => { try { return fs.readFileSync(f, 'utf8') } catch { return null } };
function put(f, body) { make(f); const next = `${f}.${process.pid}.new`; fs.writeFileSync(next, body); fs.renameSync(next, f) }     // whole or not at all

// ---------- sets ----------
// Two saves can share one tick of the clock, but every save is a new file.
const stamp = f => { const s = fs.statSync(f, { bigint: true }); return `${s.mtimeNs} ${s.ino} ${s.size}` };
const seen = new Map();
function load(f, name) { let t; try { t = stamp(f) } catch { return null } const old = seen.get(f); if (old?.t === t) return old.set; const set = read(fs.readFileSync(f, 'utf8'), name); seen.set(f, { t, set }); return set }
const texts = dir => { try { return fs.readdirSync(dir).filter(f => /^[\w-]+\.txt$/.test(f)).sort() } catch { return [] } };
// Yours first, then sets other people gave you, then the ones that come with the app.
export function sets() {
  const own = load(at('mine.txt'), 'mine'), out = own ? [own] : [], names = new Set(['mine']);
  for (const dir of [at('sets'), path.join(APP, 'sets')]) for (const f of texts(dir)) { const name = f.slice(0, -4); if (names.has(name)) continue; names.add(name); const s = load(path.join(dir, f), name); if (s) out.push(s) }
  return out;
}
const EMPTY = '# Your own set. Recomposer writes it, and you can too. The rows are explained in sets/README.md.\n';
// Change a set of yours: the first one, or one you gave a name. The version before the change stays beside it.
export function change(how, name = 'mine', title = name) {
  const f = name === 'mine' ? at('mine.txt') : at('sets', `${name}.txt`), old = text(f);
  if (old === null && name !== 'mine' && texts(path.join(APP, 'sets')).includes(`${name}.txt`)) throw new Trouble(`The set called ${name} comes with the app. Save into one of your own.`);
  const set = read(old ?? (name === 'mine' ? EMPTY : `set ${title}\n`), name), given = how(set); if (set.bad.length) throw new Trouble(`${path.basename(f)} has a row that cannot be read, so nothing was changed. ${set.bad[0]}`);
  if (old !== null) put(f.replace(/\.txt$/, '.before.txt'), old); put(f, write(set)); return given;
}
// Which Claude was here last, so that the app opens that one again.
export const guest = { get: () => { try { return JSON.parse(text(at('claude.json'))).name } catch { return '' } }, set: name => put(at('claude.json'), JSON.stringify({ name })) };

// ---------- what you did ----------
const KINDS = new Set(['hit', 'unhit', 'song', 'stay', 'take', 'untake', 'mix', 'add', 'unadd', 'ask', 'asked', 'tag', 'untag']);
export const marks = () => (text(at('marks.jsonl')) ?? '').split('\n').filter(x => x.trim()).flatMap(x => { try { return [JSON.parse(x)] } catch { return [] } });
export function mark(v) { if (!KINDS.has(v?.do)) return null; const row = { ...v, at: new Date().toISOString().slice(0, 19) }, f = at('marks.jsonl'); make(f); fs.appendFileSync(f, JSON.stringify(row) + '\n'); return row }
// Marks that take each other back, worked out: what is still true.
export function standing(all = marks()) {
  const hits = new Map(), added = new Map(), asks = new Map(), stays = new Map(), tags = new Map(), lately = [];
  for (const m of all) {
    if (m.do === 'hit') hits.set(m.what, m); else if (m.do === 'unhit') hits.delete(m.what); else if (m.do === 'add') added.set(m.what, m.kind ?? null); else if (m.do === 'unadd') added.delete(m.what);
    else if (m.do === 'ask') asks.set(m.id, m); else if (m.do === 'asked') asks.delete(m.id); else if (m.do === 'stay') stays.set(m.what, (stays.get(m.what) ?? 0) + m.secs);
    else if ((m.do === 'tag' || m.do === 'untag') && m.tag) { if (!tags.has(m.what)) tags.set(m.what, new Map()); tags.get(m.what).set(m.tag, m.do === 'tag'); if (m.do === 'tag') lately.unshift(m.tag) }
  }
  return { hits, added, asks: [...asks.values()], stays, tags, lately: [...new Set(lately)] };      // tags: cut > category > put in or taken out
}

// ---------- videos ----------
const busy = new Map(), file = id => at('videos', `${id}.json`), kept = new Map();
export function known(id) { const f = file(id); let t; try { t = stamp(f) } catch { return null } const old = kept.get(id); if (old?.t === t) return old.v; const v = JSON.parse(fs.readFileSync(f, 'utf8')); if (kept.size > 60) kept.delete(kept.keys().next().value); kept.set(id, { t, v }); return v }
export const kindOf = v => v.kind ?? (v.music && v.dur < 900 ? 'song' : 'talk');
// Everything about one video, asked for once. A song is kept with the times of its lines and never their words.
export function look(id, { kind, fresh } = {}) {
  const old = known(id); if (old && !fresh && (!kind || kindOf(old) === kind) && (old.heat?.length || Date.now() - Date.parse(old.got) < 3*864e5)) return Promise.resolve(old);     // no graph yet: ask again some days later
  if (!busy.has(id)) busy.set(id, (async () => {
    const v = await video(id, kind); if (kind) v.kind = kind; const song = kindOf(v) === 'song';
    const [black, words] = await Promise.all([bars(id).catch(() => null), song ? sung(v) : spoken(v)]);
    v.bars = black ?? [0, 0]; if (song) v.sung = words; else v.words = words; delete v.tracks; put(file(id), JSON.stringify(v)); return v;
  })().catch(e => { if (old && (!kind || kindOf(old) === kind) && (e instanceof Rest || e instanceof Offline)) return old; throw e }).finally(() => busy.delete(id)));      // what was known stays good while nobody can be asked
  return busy.get(id);
}
export const picture = name => { for (const f of [at('pictures', `${name}.jpg`)]) { try { return fs.readFileSync(f) } catch { /* not made by hand */ } } return null };

// Something changed on disk, by you, by Claude or by another window.
export function watch(tell) {
  const state = () => ['mine.txt', 'marks.jsonl', 'sets', 'line.json', 'history.json'].map(f => { try { return stamp(at(f)) } catch { return 0 } }); let was = state();
  const t = setInterval(() => { const now = state(), what = now.flatMap((x, i) => x === was[i] ? [] : [['set', 'marks', 'set', 'line', 'history'][i]]); was = now; if (what.length) tell([...new Set(what)]) }, 700); t.unref(); return () => clearInterval(t);
}
