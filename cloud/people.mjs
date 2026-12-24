// Who is there. People sign in with Google, their computers and Claudes with keys the person gave them on this site.
import crypto from 'node:crypto';
import { Trouble } from '../lib/net.mjs';

const b64 = x => Buffer.from(x).toString('base64url'), fresh = (n = 32) => crypto.randomBytes(n).toString('base64url'), print = t => crypto.createHash('sha256').update(t).digest('base64url'), now = () => Math.floor(Date.now()/1000), today = () => new Date().toISOString().slice(0, 10);
const HOUR = 3600, MONTH = 30*24*HOUR;

export function people(db, env, site) {
  // What the site hands out is signed, so that nobody can write one themselves. The key for that comes from Google's secret, so there is one secret less to keep.
  const root = env.SESSION_SECRET || env.GOOGLE_CLIENT_SECRET, key = root && crypto.hkdfSync('sha256', root, site, 'recomposer signs this', 32), mac = t => crypto.createHmac('sha256', Buffer.from(key)).update(t).digest('base64url');
  const sign = (kind, x) => { const t = b64(JSON.stringify(x)); return `${t}.${mac(`${kind} ${t}`)}` }, open = (kind, s) => { const [t, m] = String(s ?? '').split('.'); if (!key || !t || !m) return null; const right = Buffer.from(mac(`${kind} ${t}`)), got = Buffer.from(m); if (right.length !== got.length || !crypto.timingSafeEqual(right, got)) return null; try { const x = JSON.parse(Buffer.from(t, 'base64url')); return x.u && x.u < now() ? null : x } catch { return null } };
  const safe = site.startsWith('https:'), name = n => (safe ? '__Host-' : '') + n, cookie = (n, value, secs) => `${name(n)}=${value}; Path=/; Max-Age=${secs}; HttpOnly; SameSite=Lax${safe ? '; Secure' : ''}`;
  const cookies = req => Object.fromEntries((req.headers.get('cookie') ?? '').split(/;\s*/).map(c => { const i = c.indexOf('='); return [c.slice(0, i), c.slice(i + 1)] })), crumb = (req, n) => cookies(req)[name(n)];
  const GOOGLE = { ask: env.GOOGLE_ASK || 'https://accounts.google.com/o/oauth2/v2/auth', token: env.GOOGLE_TOKEN || 'https://oauth2.googleapis.com/token' }, back = `${site}/enter/back`;
  const missing = [...['GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET'].filter(k => !env[k]), ...(env.TURSO_DATABASE_URL || env.RECOMPOSER_DB ? [] : ['TURSO_DATABASE_URL'])];
  // Only a page of this site to go back to
  const inside = to => /^\/(?![\\/])[^\s\\]*$/.test(to ?? '') ? to : '/';

  const me = {
    ready: !missing.length,
    // ---------- with Google ----------
    enter(to) {
      if (!me.ready) throw new Trouble(`Signing in is not set up on this site yet. What is missing: ${missing.join(', ')}.`); const x = { s: fresh(16), n: fresh(16), v: fresh(), to: inside(to), u: now() + 900 };
      const q = new URLSearchParams({ client_id: env.GOOGLE_CLIENT_ID, redirect_uri: back, response_type: 'code', scope: 'openid email', state: x.s, nonce: x.n, code_challenge: print(x.v), code_challenge_method: 'S256', prompt: 'select_account' }); return { to: `${GOOGLE.ask}?${q}`, cookie: cookie('enter', sign('enter', x), 900) } },
    async entered(req, q) {
      const x = open('enter', crumb(req, 'enter')), gone = cookie('enter', '', 0); if (q.get('error')) return { to: '/', cookies: [gone] }; if (!x || !q.get('code') || q.get('state') !== x.s) throw new Trouble('Signing in took too long, or it began in another window. Try it once more.');
      const r = await fetch(GOOGLE.token, { method: 'POST', body: new URLSearchParams({ code: q.get('code'), client_id: env.GOOGLE_CLIENT_ID, client_secret: env.GOOGLE_CLIENT_SECRET, redirect_uri: back, grant_type: 'authorization_code', code_verifier: x.v }), signal: AbortSignal.timeout(9000) }), t = await r.json().catch(() => ({}));
      if (!r.ok) { console.error('Google said', r.status, t.error, t.error_description); throw new Trouble('Google did not let that through. Try it once more.') }
      // It comes straight from Google over HTTPS, in answer to our secret, so what is left to check is that it is for this site and for this very sign-in.
      const id = JSON.parse(Buffer.from(String(t.id_token).split('.')[1] ?? '', 'base64url') || '{}'); if (!['https://accounts.google.com', 'accounts.google.com', ...(env.GOOGLE_ASK ? [new URL(env.GOOGLE_ASK).origin] : [])].includes(id.iss) || id.aud !== env.GOOGLE_CLIENT_ID || !(id.exp > now()) || id.nonce !== x.n || !id.sub) throw new Trouble('That sign-in was not meant for this site.');
      const find = async () => (await db('SELECT id, door FROM people WHERE google = ?', id.sub)).rows[0]; let p = await find(); if (!p) { await db('INSERT INTO people (id, google, since) VALUES (?, ?, ?) ON CONFLICT DO NOTHING', fresh(12), id.sub, today()); p = await find() }
      return { to: x.to, cookies: [gone, me.stay(p.id, p.door, id.email ?? '')] } },
    // The address stands only in the cookie, so that the page can say who is signed in. door counts up when somebody signs out everywhere.
    stay: (p, d, e) => cookie('me', sign('me', { p, d, e, u: now() + 6*MONTH }), 6*MONTH), leave: () => cookie('me', '', 0),
    // claude: 1 when it comes in here itself, 0 when only the app on a computer of theirs does, null when nothing is connected.
    async who(req) { const x = open('me', crumb(req, 'me')); if (!x) return null; const p = (await db("SELECT id, since, (SELECT max(app = 'Claude') FROM keys WHERE person = people.id AND code IS NULL) AS claude FROM people WHERE id = ? AND door = ?", x.p, x.d)).rows[0]; return p ? { id: p.id, email: x.e, since: p.since, claude: p.claude, again: x.u < now() + 5*MONTH ? me.stay(x.p, x.d, x.e) : null } : null },
    everywhere: id => db('UPDATE people SET door = door + 1 WHERE id = ?', id),
    async forget(id) { await db('DELETE FROM files WHERE person = ?', id); await db('DELETE FROM keys WHERE person = ?', id); await db('DELETE FROM people WHERE id = ?', id) },
    // A form of ours, sent from a page of ours by the person who is signed in
    seal: (id, what) => mac(`seal ${id} ${what}`).slice(0, 32),

    // ---------- keys for computers and for Claude (OAuth 2.1 with PKCE, as the Model Context Protocol asks for it) ----------
    papers: { issuer: site, authorization_endpoint: `${site}/connect`, token_endpoint: `${site}/token`, registration_endpoint: `${site}/register`, response_types_supported: ['code'], response_modes_supported: ['query'], grant_types_supported: ['authorization_code', 'refresh_token'], code_challenge_methods_supported: ['S256'], token_endpoint_auth_methods_supported: ['none'], scopes_supported: ['library'], authorization_response_iss_parameter_supported: true },
    // Who may ask: Claude, and programs on the person's own computer. The name of an app is what it says itself, so the page also shows where the answer goes.
    register(x) {
      const all = Array.isArray(x?.redirect_uris) ? x.redirect_uris.map(String) : [], fine = u => { try { const { protocol, hostname, username, hash } = new URL(u); return !username && !hash && (loop(u) || (protocol === 'https:' && /^claude\.(ai|com)$/.test(hostname))) } catch { return false } }; if (!all.length || all.length > 5 || !all.every(fine)) return null;
      const app = String(x.client_name ?? '').replace(/[^\p{L}\p{N} .,()'-]/gu, '').trim().slice(0, 60) || 'An app', id = sign('app', { a: app, r: all }); return id.length > 1500 ? null : { client_id: id, client_name: app, redirect_uris: all, grant_types: ['authorization_code', 'refresh_token'], response_types: ['code'], token_endpoint_auth_method: 'none', scope: 'library' } },
    // What an app asks for, checked. Only when this is right may anything be sent back to its address.
    asks(q) {
      const app = open('app', q.get('client_id')), to = q.get('redirect_uri') ?? app?.r[0], same = u => u === to || (loop(u) && loop(to) && bare(u) === bare(to)); if (!app || !app.r.some(same)) throw new Trouble('This app is not known here. Let it connect once more from the beginning.');
      const no = q.get('response_type') !== 'code' ? 'unsupported_response_type' : !/^[\w-]{43}$/.test(q.get('code_challenge') ?? '') || q.get('code_challenge_method') !== 'S256' ? 'invalid_request' : null; return { app: app.a, to, no, host: new URL(to).hostname, own: loop(to), client: q.get('client_id'), challenge: q.get('code_challenge'), state: q.get('state') } },
    answer(a, more) { const u = new URL(a.to); for (const [k, v] of Object.entries({ ...more, state: a.state, iss: site })) if (v != null) u.searchParams.set(k, v); return u.href },
    // An answer that goes to claude.ai goes to Claude, whatever name came with the question.
    async allow(id, a) { const code = fresh(); await db('INSERT INTO keys (id, person, app, client, since, last, code, challenge, back, ends) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)', fresh(9), id, a.own ? a.app.replace(/^claude$/i, 'Claude on a computer') : 'Claude', print(a.client), today(), today(), print(code), a.challenge, a.to, now() + 300); return code },
    async token(f) {
      const no = (error, error_description) => ({ status: 400, body: { error, ...(error_description ? { error_description } : {}) } }), hand = (k, refresh) => ({ status: 200, body: { access_token: sign('key', { k: k.id, p: k.person, u: now() + HOUR }), token_type: 'Bearer', expires_in: HOUR, refresh_token: refresh, scope: 'library' } }), next = fresh();
      if (f.get('grant_type') === 'authorization_code') {
        const code = print(f.get('code') ?? ''), k = (await db('SELECT id, person, client, challenge, back, ends FROM keys WHERE code = ?', code)).rows[0]; if (!k || k.ends < now() || k.client !== print(f.get('client_id') ?? '') || (f.has('redirect_uri') && f.get('redirect_uri') !== k.back) || print(f.get('code_verifier') ?? '') !== k.challenge) return no('invalid_grant');
        return (await db('UPDATE keys SET code = NULL, challenge = NULL, back = NULL, ends = NULL, refresh = ?, turned = ? WHERE id = ? AND code = ?', print(next), now(), k.id, code)).n ? hand(k, next) : no('invalid_grant') }
      if (f.get('grant_type') === 'refresh_token') {
        // Every key is used once. For a minute the last one still works, since two programs of the same person can ask at the same moment. After that somebody else has it, and both are shut out.
        const old = print(f.get('refresh_token') ?? ''), k = (await db('SELECT id, person, client, refresh, turned FROM keys WHERE refresh = ? OR before = ?', old, old)).rows[0]; if (!k || (f.has('client_id') && k.client !== print(f.get('client_id')))) return no('invalid_grant');
        if (k.refresh !== old && k.turned < now() - 60) { await db('DELETE FROM keys WHERE id = ?', k.id); return no('invalid_grant') } await db('UPDATE keys SET before = ?, refresh = ?, turned = ?, last = ? WHERE id = ?', old, print(next), now(), today(), k.id); return hand(k, next) }
      return no('unsupported_grant_type') },
    async holder(req) { const x = open('key', (req.headers.get('authorization') ?? '').match(/^Bearer\s+(\S+)$/i)?.[1]); if (!x) return null; const k = (await db('SELECT id, person, app FROM keys WHERE id = ? AND person = ?', x.k, x.p)).rows[0]; return k ? { id: k.person, key: k.id, app: k.app } : null },
    keys: async id => (await db('SELECT id, app, since, last FROM keys WHERE person = ? AND code IS NULL ORDER BY since DESC, id', id)).rows, take: (id, key) => db('DELETE FROM keys WHERE person = ? AND id = ?', id, key),
    tidy: () => db('DELETE FROM keys WHERE code IS NOT NULL AND ends < ?', now() - HOUR),
  }; return me;
}
// A program on the person's own computer listens on whatever port is free, so the port may differ from the one it named.
const loop = u => { try { const { protocol, hostname } = new URL(u); return protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(hostname) } catch { return false } }, bare = u => { const x = new URL(u); return x.hostname + x.pathname + x.search };
