// The website on your own computer, to work on it. Without Google's keys it brings a Google of its own that lets everybody in as who they say they are:
//   node cloud/local.mjs                 http://localhost:28796, everything forgotten when it stops
//   node cloud/local.mjs site.db         kept in a file
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { APP } from '../lib/home.mjs';
import { website } from './serve.mjs';

const TYPES = { '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript', '.md': 'text/markdown', '.txt': 'text/plain', '.png': 'image/png', '.json': 'application/json', '.mcpb': 'application/zip', '.webmanifest': 'application/manifest+json' };
const listen = (s, port) => new Promise((ok, no) => { s.once('error', no); s.listen(port, 'localhost', () => ok(s.address().port)) }), body = async req => { const all = []; for await (const x of req) all.push(x); return Buffer.concat(all) };

// Asks for an address instead of a password. For this computer only.
export async function google(port = 0) {
  const codes = new Map(), s = http.createServer(async (req, res) => {
    const u = new URL(req.url, 'http://localhost'), q = u.searchParams;
    if (u.pathname === '/ask') { const as = q.get('as'); if (!as) { res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); return res.end(`<meta name="viewport" content="width=device-width"><title>Not Google</title><form style="font:18px system-ui;margin:20vh auto;width:300px">${[...q].map(([k, v]) => `<input type="hidden" name="${k}" value="${v.replace(/"/g, '&quot;')}">`).join('')}<p>This is not Google. It stands in for it while you work on the site.</p><input name="as" value="somebody@example.com" style="font:inherit;width:100%"><p><button style="font:inherit">Go in</button></form>`) }
      const code = String(Math.random()).slice(2); codes.set(code, { as, nonce: q.get('nonce'), challenge: q.get('code_challenge'), to: q.get('redirect_uri') }); res.writeHead(302, { Location: `${q.get('redirect_uri')}?${new URLSearchParams({ code, state: q.get('state') })}` }); return res.end() }
    const f = new URLSearchParams(String(await body(req))), c = codes.get(f.get('code')); codes.delete(f.get('code')); const right = c && f.get('redirect_uri') === c.to && Buffer.from(await crypto.subtle.digest('SHA-256', Buffer.from(f.get('code_verifier') ?? ''))).toString('base64url') === c.challenge && f.get('client_secret'); res.writeHead(right ? 200 : 400, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(right ? { id_token: `x.${Buffer.from(JSON.stringify({ iss: `http://localhost:${s.address().port}`, aud: f.get('client_id'), sub: 'person ' + c.as, email: c.as, nonce: c.nonce, exp: Date.now()/1000 + 600 })).toString('base64url')}.x` } : { error: 'invalid_grant' })) }); await listen(s, port); return s }

// Hands a request from Node to the site the way Vercel does. Files that need nobody come from build/site, as they do there.
export async function local({ port = 28796, env = {}, files = path.join(APP, 'build/site') } = {}) {
  const site = await website(env), s = http.createServer(async (req, res) => {
    const p = decodeURIComponent(new URL(req.url, 'http://x').pathname), f = path.join(files, path.normalize(p)); if (p !== '/' && f.startsWith(files) && fs.existsSync(f) && fs.statSync(f).isFile()) { res.writeHead(200, { 'Content-Type': `${TYPES[path.extname(f)] ?? 'application/octet-stream'}; charset=utf-8`, 'Cache-Control': 'no-cache' }); return res.end(fs.readFileSync(f)) }
    const r = await site(new Request(`http://${req.headers.host}${req.url}`, { method: req.method, headers: Object.entries(req.headers).flatMap(([k, v]) => [].concat(v).map(x => [k, x])), ...(['GET', 'HEAD'].includes(req.method) ? {} : { body: await body(req) }) }));
    res.writeHead(r.status, { ...Object.fromEntries([...r.headers].filter(([k]) => k !== 'set-cookie')), ...(r.headers.getSetCookie().length ? { 'Set-Cookie': r.headers.getSetCookie() } : {}) }); res.end(Buffer.from(await r.arrayBuffer())) }); await listen(s, port); return s }
export const pretend = g => ({ RECOMPOSER_DB: ':memory:', GOOGLE_CLIENT_ID: 'here', GOOGLE_CLIENT_SECRET: 'only on this computer', GOOGLE_ASK: `http://localhost:${g.address().port}/ask`, GOOGLE_TOKEN: `http://localhost:${g.address().port}/token` });
if (process.argv[1] && path.resolve(process.argv[1]) === path.join(APP, 'cloud', 'local.mjs')) { const real = process.env.GOOGLE_CLIENT_ID, g = real ? null : await google(), s = await local({ port: +process.env.PORT || 28796, env: { ...process.env, ...(g ? pretend(g) : {}), RECOMPOSER_DB: process.argv[2] ?? ':memory:' } }); console.log(`The website is at http://localhost:${s.address().port}`) }
