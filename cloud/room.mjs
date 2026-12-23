// The folder of one person, out of the database. It is there for the length of one request: read, worked on, and what changed is saved.
import { kept, within } from '../lib/folder.mjs';
import { Trouble } from '../lib/net.mjs';

const MARKS = 'marks.jsonl', FILE = 1.5e6, ALL = 4e6, MANY = 60, SAVES = 3000, THICK = 400000, AGE = 1e6, seen = new Map(), long = t => [...t].length;

class Room {
  constructor(person, files) { this.person = person; this.files = files; this.changed = new Set(); this.rows = []; this.n = 0 }
  read(name) { return this.files.get(name)?.body ?? null }
  write(name, body) { if (!kept(name)) return; const f = this.files.get(name) ?? { version: 0 }; if (f.body === body) return; this.files.set(name, { ...f, body, n: ++this.n }); this.changed.add(name) }
  add(name, row) { const f = this.files.get(name) ?? { version: 0, body: '' }; this.files.set(name, { ...f, body: f.body + row + '\n', n: ++this.n }); this.rows.push(row) }
  drop() {}
  sets() { return [...this.files.keys()].flatMap(n => n.match(/^sets\/(.+)\.txt$/)?.[1] ?? []).sort() }
  key(name) { return `${this.person}/${name}` }
  stamp(name) { const f = this.files.get(name); return f ? `${f.version} ${f.n ?? ''}` : null }
  alone(f) { return f() }
}
export const nobody = () => new Room('', new Map());

export function rooms(db) {
  const day = () => new Date().toISOString().slice(0, 10), at = () => new Date().toISOString().slice(0, 19);
  // What somebody has already is not sent again, only its version. Of the marks, which only get longer, they get what came since: have says which version
  // of a file they have, and how long it is.
  async function files(person, have = new Map()) {
    const known = `|${[...have].map(([n, [v]]) => `${n} ${v}`).join('|')}|`, [v, n] = have.get(MARKS)?.[1] > 0 ? have.get(MARKS) : [-AGE, 0], age = Math.floor(v/AGE);
    return (await db(`SELECT name, version, at, (name = '${MARKS}' AND version/${AGE} = ? AND length(body) >= ?) AS tail, CASE WHEN instr(?, '|' || name || ' ' || version || '|') THEN NULL WHEN name = '${MARKS}' AND version/${AGE} = ? AND length(body) >= ? THEN substr(body, ? + 1) ELSE body END AS body FROM files WHERE person = ? ORDER BY name`, age, n, known, age, n, n, person)).rows.map(({ tail, ...f }) => tail && f.body !== null ? { ...f, tail: true } : f) }
  async function open(person) {
    const old = seen.get(person), got = await files(person, new Map([...old ?? []].map(([n, f]) => [n, [f.version, n === MARKS ? long(f.body) : 0]]))), now = new Map(got.map(f => [f.name, { version: f.version, body: f.tail ? old.get(f.name).body + f.body : f.body ?? old.get(f.name).body }])); seen.delete(person); seen.set(person, now); if (seen.size > 40) seen.delete(seen.keys().next().value); return new Room(person, new Map(now)) }
  // Only over the version it was made from. Nobody loses anything that way: whoever comes second is told, and looks again.
  async function save(person, name, body, version) {
    if (!kept(name)) throw new Trouble('That does not belong in here.'); if (body.length > FILE) throw new Trouble('This file is too large to keep.'); const d = day(), t = at();
    if (!version) { const { n, all } = (await db('SELECT count(*) AS n, coalesce(sum(length(body)), 0) AS "all" FROM files WHERE person = ?', person)).rows[0]; if (n >= MANY || all + body.length > ALL) throw new Trouble('Your account is full. Take something out first.'); return (await db('INSERT INTO files (person, name, version, body, at, day, saves) VALUES (?, ?, 1, ?, ?, ?, 1) ON CONFLICT DO NOTHING', person, name, body, t, d)).n ? 1 : 0 }
    const { n } = await db('UPDATE files SET older = CASE WHEN day = ? THEN older ELSE body END, saves = CASE WHEN day = ? THEN saves + 1 ELSE 1 END, day = ?, at = ?, body = ?, version = version + 1 WHERE person = ? AND name = ? AND version = ? AND (day <> ? OR saves < ?)', d, d, d, t, body, person, name, version, d, SAVES); if (n) return version + 1;
    if ((await db('SELECT version FROM files WHERE person = ? AND name = ?', person, name)).rows[0]?.version === version) throw new Trouble('That was a lot for one day. It goes on tomorrow.'); return 0 }
  // A mark goes to the end, whatever else happens to the file at the same time. Gives the version that has it.
  async function note(person, rows) {
    const body = rows.map(r => r + '\n').join(''), d = day(); if (body.length > 20000) throw new Trouble('That is too long.'); const [now] = (await db('INSERT INTO files (person, name, version, body, at, day, saves) VALUES (?, ?, 1, ?, ?, ?, 1) ON CONFLICT (person, name) DO UPDATE SET older = CASE WHEN day = excluded.day THEN older ELSE body END, saves = CASE WHEN day = excluded.day THEN saves + 1 ELSE 1 END, day = excluded.day, at = excluded.at, body = body || excluded.body, version = version + 1 WHERE length(body) < ? AND (day <> excluded.day OR saves < ?) RETURNING version, length(body) AS size', person, MARKS, body, at(), d, FILE, SAVES)).rows;
    if (!now) throw new Trouble('That was a lot for one day. It goes on tomorrow.'); if (now.size > THICK) await thin(person); return now.version }
  // Hundreds of times "stayed with this one for eight seconds" become one row for each cut. The version makes a leap, so everybody knows that the file did not only get longer.
  async function thin(person) {
    const f = (await db('SELECT version, body FROM files WHERE person = ? AND name = ?', person, MARKS)).rows[0], stays = new Map(), rest = []; for (const r of f.body.split('\n').filter(Boolean)) { let m; try { m = JSON.parse(r) } catch { continue } if (m.do !== 'stay' || !m.what) { rest.push(r); continue } const old = stays.get(m.what); stays.set(m.what, { do: 'stay', what: m.what, secs: (old?.secs ?? 0) + (m.secs || 0), at: m.at > (old?.at ?? '') ? m.at : old.at }) }
    const body = [...rest, ...[...stays.values()].map(m => JSON.stringify(m))].map(r => r + '\n').join(''); if (body.length < f.body.length*.8) await db('UPDATE files SET body = ?, version = ? WHERE person = ? AND name = ? AND version = ?', body, (Math.floor(f.version/AGE) + 1)*AGE, person, MARKS, f.version) }
  return { files, save, note,
    versions: async person => (await db('SELECT name, version FROM files WHERE person = ? ORDER BY name', person)).rows.map(f => `${f.name} ${f.version}`).join('|'),
    // Does something in somebody's folder. When another device saved in between, it is done again on what is there now: nothing went out before it was saved.
    async in(person, work) {
      for (let i = 0; i < 4; i++) { const room = await open(person), out = await within(room, work); let ok = true; for (const name of room.changed) if (!await save(person, name, room.read(name), room.files.get(name).version)) { ok = false; break } if (!ok) continue; if (room.rows.length) await note(person, room.rows); return out } throw new Trouble('Two places saved at the same moment. Try it once more.') } };
}
