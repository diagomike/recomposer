// The website. A person signs in with Google and has their folder here: the library and the player they know from their computer, on whatever they have in
// their hand. Their computer and their Claude reach the same folder with a key. It never looks into YouTube: that is done on the person's own computer.
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { GET, page, pictured, POST, video } from '../lib/answers.mjs';
import { kept, within } from '../lib/folder.mjs';
import { here } from '../lib/here.mjs';
import { APP, online } from '../lib/home.mjs';
import { struck } from '../lib/library.mjs';
import { Trouble } from '../lib/net.mjs';
import { known, marked, standing } from '../lib/store.mjs';
import { zip } from '../lib/zip.mjs';
import { database } from './db.mjs';
import { answers } from './mcp.mjs';
import { people } from './people.mjs';
import { nobody, rooms } from './room.mjs';

const file = f => fs.readFileSync(path.join(APP, f), 'utf8'), esc = t => String(t ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), fill = (html, x) => html.replace(/\{\{(\w+)\}\}/g, (_, k) => esc(x[k]));
const RULES = own => `default-src 'none'; script-src 'self' https://www.youtube.com; style-src 'self' 'unsafe-inline'; img-src 'self' data: https://i.ytimg.com; connect-src 'self'; worker-src 'self' blob:; frame-src 'self' https://www.youtube.com https://www.youtube-nocookie.com; manifest-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors ${own ? "'self'" : "'none'"}`;
const reply = (status, body, headers = {}) => new Response(body, { status, headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'strict-origin-when-cross-origin', ...headers } });
const json = (x, status = 200, headers) => reply(status, JSON.stringify(x ?? {}), { 'Content-Type': 'application/json; charset=utf-8', ...headers }), html = (t, { status = 200, own = false } = {}) => reply(status, t, { 'Content-Type': 'text/html; charset=utf-8', 'Content-Security-Policy': RULES(own) }), go = (to, cookies = []) => { const r = reply(302, null, { Location: to }); for (const c of cookies) r.headers.append('Set-Cookie', c); return r };
const text = async (req, most) => { if (+req.headers.get('content-length') > most) throw new Trouble('That is too much at once.'); const t = await req.text(); if (t.length > most) throw new Trouble('That is too much at once.'); return t };
// A page that is new must not meet scripts from before it in somebody's phone. So each address of one carries a print of what is in the file, and with that a phone can keep the file for good.
const prints = new Map(), print = f => { if (!prints.has(f)) { const got = page(f); prints.set(f, got ? createHash('sha256').update(got[0]).digest('base64url').slice(0, 10) : '') } return prints.get(f) };
const stamped = t => t.replace(/(<(?:script|link)\b[^>]*?\b(?:src|href)=")(\/[\w/.-]+\.(?:js|css))"/g, (all, a, f) => print(f) ? `${a}${f}?v=${print(f)}"` : all);
// What a page needs to know about where it is: it is the website, nobody asks YouTube from here, and Claude is in here itself, on a computer of theirs, or not yet.
const onSite = (t, who, wide) => stamped(t).replace('<html lang="en">', `<html lang="en" data-site="${who ? 'in' : 'out'}"${who ? ` data-claude="${who.claude ? 'here' : who.claude === null ? 'no' : 'away'}"` : ''}${wide ? ' data-wide' : ''}>`);

export async function website(env) {
  const db = await database(env), all = rooms(db), house = env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${env.VERCEL_PROJECT_PRODUCTION_URL}` : env.RECOMPOSER_SITE; let doors = new Map();
  const door = site => { if (!doors.has(site)) doors.set(site, people(db, env, site)); return doors.get(site) };
  // Flow and Edits run several YouTube players at once, and hear some that are not in view. YouTube wants one at a time, in view, on a page for everybody. So
  // the site plays with the page in cuts/, and these two open only for the accounts that whoever runs the site names in RECOMPOSER_FLOW.
  const rooms_ = (env.RECOMPOSER_FLOW ?? '').toLowerCase().split(/[\s,]+/).filter(Boolean), wide = who => !!who && (rooms_.includes('all') || rooms_.includes(who.email?.toLowerCase()));
  // The part of the site that needs nobody
  const open = {
    '/privacy': () => html(file('site/privacy.html')),
    '/play': (req, u, who) => html(onSite(file('cuts/index.html'), who, wide(who)), { own: true }),
  };

  return async req => {
    const u = new URL(req.url), p = decodeURIComponent(u.pathname), post = req.method === 'POST', site = house?.replace(/\/+$/, '') ?? u.origin, me = door(site); if (!post && !['GET', 'HEAD'].includes(req.method)) return reply(405, null);
    try {
      // ---------- papers and keys, for programs ----------
      if (/^\/\.well-known\/oauth-authorization-server(\/mcp)?$/.test(p)) return json(me.papers);
      if (/^\/\.well-known\/oauth-protected-resource(\/mcp)?$/.test(p)) return json({ resource: `${site}/mcp`, authorization_servers: [site], bearer_methods_supported: ['header'], scopes_supported: ['library'], resource_name: 'Recomposer' });
      if (p === '/register' && post) { const r = me.ready && me.register(JSON.parse(await text(req, 5000))); return r ? json(r, 201) : json({ error: 'invalid_redirect_uri', error_description: 'Recomposer connects Claude and programs on your own computer.' }, 400) }
      if (p === '/token' && post) { const r = await me.token(new URLSearchParams(await text(req, 5000))); return json(r.body, r.status) }
      const bearer = req.headers.has('authorization'), key = bearer ? await me.holder(req) : null, shut = () => json({ error: 'invalid_token' }, 401, { 'WWW-Authenticate': `Bearer resource_metadata="${site}/.well-known/oauth-protected-resource/mcp", scope="library"` });
      if (p === '/mcp') { if (!key) return shut(); if (!post) return reply(405, null, { Allow: 'POST' }); const r = await answers(JSON.parse(await text(req, 400000)), f => all.in(key.id, f), { site, app: key.app }); return r ? json(r) : reply(202, null) }
      // The app on a computer of theirs brings what is new there and takes what is new here.
      if (p === '/api/files' && bearer) {
        if (!key) return shut(); if (!post) { const got = (await all.files(key.id, new Map((u.searchParams.get('have') ?? '').split('|').filter(Boolean).map(x => { const [name, version, long] = x.split(' '); return [name, [+version || 0, +long || 0]] })))).filter(f => f.body !== null); return got.some(f => f.name.startsWith('talks/')) ? json({ error: 'Your library has grown, and Recomposer on this computer is too old for it. Update it, and everything comes in.' }, 422) : json({ files: got }) }      // from before every talk had a file of its own
        const { have, files, ...one } = JSON.parse(await text(req, 3.5e6)); if (Array.isArray(have)) return json(await all.some(key.id, new Map(have.map(([name, version, long]) => [String(name), [+version || 0, +long || 0]])))); const right = f => typeof f?.body === 'string' && kept(f.name) && f.name !== 'marks.jsonl' && (f.version ?? 0) >= 0;
        if (Array.isArray(files)) return files.length && files.length <= 100 && files.every(right) ? json({ versions: await all.saves(key.id, files.map(f => ({ ...f, version: f.version ?? 0 }))) }) : json({ error: 'That does not belong in here.' }, 422);
        if (!right(one)) return json({ error: 'That does not belong in here.' }, 422); const now = await all.save(key.id, one.name, one.body, one.version ?? 0); return now ? json({ version: now }) : json({ error: 'It has changed here in between.' }, 409) }
      // Marks go behind the ones that are there, as they are, so they never stand in each other's way.
      if (p === '/api/marks' && bearer && post) { if (!key) return shut(); const rows = String(JSON.parse(await text(req, 60000)).rows ?? '').split('\n').filter(Boolean); if (!rows.length || !rows.every(marked)) return json({ error: 'These are not marks.' }, 422); return json({ version: await all.note(key.id, rows) }) }
      if (p === '/api/leave' && bearer && post) { if (!key) return shut(); await me.take(key.id, key.key); return json({}) }
      if (bearer) return shut();

      // ---------- signing in ----------
      if (p === '/enter') { const r = me.enter(u.searchParams.get('to') ?? '/'); return go(r.to, [r.cookie]) }
      if (p === '/enter/back') { const r = await me.entered(req, u.searchParams); return go(r.to, r.cookies) }
      const who = await me.who(req), out = async () => { const r = await inside(); if (who?.again && r.status === 200) r.headers.append('Set-Cookie', who.again); return r };
      // What a page does for the person who is signed in comes from a page of this site, or it does not count.
      const ours = () => /^application\/json/.test(req.headers.get('content-type') ?? '') && (req.headers.get('origin') ?? '') === u.origin.replace(/^http:(?=.*vercel)/, 'https:');
      const inside = async () => {
        if (p === '/connect') {
          const q = post ? new URLSearchParams(JSON.parse(await text(req, 6000)).query) : u.searchParams, a = me.asks(q); if (a.no) return go(me.answer(a, { error: a.no }));
          if (!post) return html(fill(file('site/connect.html'), { app: a.app, where: a.own ? 'a program on this computer' : a.host, brings: a.own ? 'What is saved on this computer goes into your account, and from then on both stay the same.' : 'Your account stays the same everywhere.', email: who?.email, state: who ? 'in' : 'out', enter: `/enter?to=${encodeURIComponent(p + u.search)}`, site: u.host }));
          if (!who || !ours()) return json({ error: 'Sign in first.' }, 401); await me.tidy(); return json({ to: me.answer(a, { code: await me.allow(who.id, a) }) }) }
        if (post) {
          if (!ours()) return json({}, 403); const v = JSON.parse(await text(req, 300000) || '{}');
          if (!who) return json({ error: 'Sign in to keep it.', enter: true }, 401);
          if (p === '/api/leave') return json({}, 200, { 'Set-Cookie': me.leave() }); if (p === '/api/everywhere') { await me.everywhere(who.id); return json({}, 200, { 'Set-Cookie': me.leave() }) } if (p === '/api/forget') { await me.forget(who.id); return json({}, 200, { 'Set-Cookie': me.leave() }) } if (p === '/api/take') { await me.take(who.id, String(v.id)); return json({}) }
          if (!POST[p]) return json({}, 404); const r = await all.in(who.id, () => POST[p](v)); return json(p === '/api/ask' ? { ...r, claude: who.claude } : r) }
        const about = async () => { const files = await all.files(who.id); return { in: true, email: who.email, since: who.since, keys: await me.keys(who.id), ...await all.in(who.id, () => mine(files)) } }; if (p === '/api/me') return json(who ? await about() : { in: false });
        if (p === '/api/version') return json({ v: who ? await all.versions(who.id) : '' });
        if (p === '/api/all') { if (!who) return go('/enter?to=/account'); const files = await all.files(who.id); return reply(200, zip(files.map(f => [f.name, Buffer.from(f.body)])), { 'Content-Type': 'application/zip', 'Content-Disposition': 'attachment; filename="Recomposer.zip"' }) }
        if (p === '/api/hello') return json({ app: 'recomposer', site: true }); if (p === '/api/changes') return reply(204, null);
        const ask = f => who ? all.in(who.id, f) : within(nobody(), f), q = Object.fromEntries([...u.searchParams].filter(([, v]) => v)); let m;
        const typed = p.match(/^(\/\w[\w/-]*?)\/+$/); if (typed) return go(typed[1] + u.search);      // a page typed by hand often gets a slash at its end
        if (GET[p]) return json(await ask(() => GET[p](q))); if (m = p.match(/^\/api\/video\/([\w-]{11})$/)) return json(await ask(() => video(m[1], q.kind, q.length)));
        if (m = p.match(/^\/frames\/([\w+~/-]+)\.jpg$/)) { const at = await ask(() => { const [id, second] = pictured(m[1]); return id && [id, Math.max(1, Math.min(3, Math.round(second/((known(id)?.dur || 200)/4))))] }); return at ? reply(302, null, { Location: `https://i.ytimg.com/vi/${at[0]}/hq${at[1]}.jpg`, 'Cache-Control': 'private, max-age=3600' }) : reply(404, null) }
        if (open[p]) return open[p](req, u, who);
        if (p === '/' && (!who || u.searchParams.has('cut'))) return html(online(onSite(file('site/index.html'), who), site)); if (p === '/' && wide(who) && !/Mobi|Android|iPhone|iPad/.test(req.headers.get('user-agent') ?? '')) return go('/flow' + u.search); if (p === '/') return open['/play'](req, u, who);
        if (p === '/account' || p === '/library' || p.startsWith('/video/')) { if (!who) return go(`/enter?to=${encodeURIComponent(p + u.search)}`); if (p === '/account') { const now = JSON.stringify(await about()).replace(/</g, '\\u003c'); return html(file('site/account.html').replace('id="me">null', () => `id="me">${now}`)) } }
        if ((p === '/flow' || p === '/edits') && !wide(who)) return go(who ? '/' : `/enter?to=${encodeURIComponent(p + u.search)}`);
        const got = p === '/' ? null : page(p === '/flow' ? '/' : p); return got ? /html/.test(got[1]) ? html(onSite(String(got[0]), who, wide(who)), { own: true }) : reply(200, got[0], { 'Content-Type': `${got[1]}; charset=utf-8`, 'Cache-Control': q.v && q.v === print(p) ? 'public, max-age=31536000, immutable' : 'public, max-age=300' }) : html(file('site/lost.html'), { status: 404 }) }; return await out();
    } catch (e) {
      const known = e instanceof Trouble || e instanceof SyntaxError || e instanceof URIError; if (!known) console.error(e); const say = e instanceof Trouble ? e.message : known ? 'That cannot be read.' : 'Something went wrong here. Try it once more.', status = e instanceof Trouble ? 422 : known ? 400 : 500;
      return post || p.startsWith('/api/') ? json({ error: say }, status) : html(fill(file('site/trouble.html'), { say }), { status }) } };
}
const mine = files => { const lib = here(), on = struck(standing().hits), lent = new Set(lib.all.sets.filter(x => x.ships).map(x => x.name)), all = [...lib.part.values()].map(x => x[0]), own = all.filter(p => !lent.has(p.set)).map(p => p.song ? 'song' : 'talk'), past = files.find(f => f.name === 'history.json'), h = past && JSON.parse(past.body); return { songs: own.filter(k => k === 'song').length, hits: own.filter(k => k === 'talk').length, struck: all.filter(on.lit).length, past: h ? { songs: h.songs?.length ?? 0, talks: h.talks?.length ?? 0, at: h.at } : null, saved: files.map(f => f.at).sort().at(-1) ?? null } };
