// The database of the website. It is SQLite: at Turso over plain HTTPS, or on your own computer while you work on it. Both take the same words.
//   people   who there is: a number Google knows them by. No name and no address.
//   files    their folder, one row for each file, with its version. older is how it was when they stopped on the day before.
//   keys     the computers and the Claudes that may reach the folder. Only the prints of keys are here, so nobody can use what they read in this table.
const TABLES = [
  'CREATE TABLE IF NOT EXISTS people (id TEXT PRIMARY KEY, google TEXT NOT NULL UNIQUE, since TEXT NOT NULL, door INTEGER NOT NULL DEFAULT 1)',
  'CREATE TABLE IF NOT EXISTS files (person TEXT NOT NULL, name TEXT NOT NULL, version INTEGER NOT NULL, body TEXT NOT NULL, at TEXT NOT NULL, day TEXT NOT NULL, saves INTEGER NOT NULL, older TEXT, PRIMARY KEY (person, name))',
  'CREATE TABLE IF NOT EXISTS keys (id TEXT PRIMARY KEY, person TEXT NOT NULL, app TEXT NOT NULL, client TEXT NOT NULL, since TEXT NOT NULL, last TEXT NOT NULL, code TEXT UNIQUE, challenge TEXT, back TEXT, ends INTEGER, refresh TEXT UNIQUE, before TEXT, turned INTEGER)',
  'CREATE INDEX IF NOT EXISTS keys_person ON keys (person)', 'CREATE INDEX IF NOT EXISTS keys_before ON keys (before)',
];
const into = v => v == null ? { type: 'null' } : typeof v === 'number' ? Number.isInteger(v) ? { type: 'integer', value: String(v) } : { type: 'float', value: v } : { type: 'text', value: String(v) }, out = v => v.type === 'integer' ? Number(v.value) : v.type === 'null' ? null : v.value;

// One statement, one answer: { rows, n }, n being how many rows it changed.
function turso(url, token) {
  const at = url.replace(/^(libsql|turso|wss):/, 'https:').replace(/\/+$/, '') + '/v2/pipeline';
  return async (sql, ...args) => {
    for (const pause of [150, 600, 0]) {
      let r; try { r = await fetch(at, { method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ requests: [{ type: 'execute', stmt: { sql, args: args.map(into) } }, { type: 'close' }] }), signal: AbortSignal.timeout(9000) }) } catch (e) { if (!pause || !/^select/i.test(sql)) throw new Error(`The database did not answer: ${e.message}`) }      // a change is not sent twice, nobody knows whether the first one came through
      if (r?.ok) { const [one] = (await r.json()).results; if (one.type === 'error') throw new Error(one.error.message); const { cols, rows, affected_row_count: n } = one.response.result; return { rows: rows.map(x => Object.fromEntries(x.map((v, i) => [cols[i].name, out(v)]))), n } }
      if (r && (r.status < 500 || !pause)) throw new Error(`The database answered with ${r.status}.`); await new Promise(ok => setTimeout(ok, pause)); } };
}
async function local(file) { const { DatabaseSync } = await import('node:sqlite'), d = new DatabaseSync(file); return async (sql, ...args) => { const s = d.prepare(sql); if (/^select|\breturning\b/i.test(sql)) { const rows = s.all(...args).map(x => ({ ...x })); return { rows, n: rows.length } } return { rows: [], n: Number(s.run(...args).changes) } } }

// Without a database nobody can sign in. Keeping their things in memory would look right and lose them the same night.
export async function database({ TURSO_DATABASE_URL: url, TURSO_AUTH_TOKEN: token, RECOMPOSER_DB: file }) {
  const run = url ? turso(url, token) : file ? await local(file) : async () => { throw new Error('No database is connected.') }; let made;
  // The tables are made when one is missing for the first time, so nobody has to set anything up.
  return async (sql, ...args) => { try { return await run(sql, ...args) } catch (e) { if (!/no such table/i.test(e.message)) throw e; await (made ??= (async () => { for (const t of TABLES) await run(t) })()); return run(sql, ...args) } };
}
