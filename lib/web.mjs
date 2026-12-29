// The app in the browser. It answers this computer only, and with --wifi also whoever is in the same network and asks for its address there.
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { connect, connected, enter, host, off, site, sync, waiting } from './account.mjs';
import { GET as ASKED, page, pictured, POST as DONE, video } from './answers.mjs';
import { film, progress } from './edit.mjs';
import { files, reveal, shot } from './film.mjs';
import { address, here, opened, PORTS } from './home.mjs';
import { line, meet, work } from './line.mjs';
import { unfold } from './collect.mjs';
import { APP, apart, HOME, known, picture, watch } from './store.mjs';
import { still } from './picture.mjs';
import { keepFilm, shared, showFilm } from './share.mjs';
import { Trouble } from './youtube.mjs';

const PLAYS = { '.webm': 'video/webm', '.mkv': 'video/x-matroska', '.mov': 'video/mp4', '.m4a': 'audio/mp4', '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.ogg': 'audio/ogg', '.flac': 'audio/flac' };
const send = (res, code, body, type = 'application/json', cache = 'no-store') => { if (!Buffer.isBuffer(body) && typeof body !== 'string') body = JSON.stringify(body); res.writeHead(code, { 'Content-Type': /^(text|application)/.test(type) ? type + '; charset=utf-8' : type, 'Content-Length': Buffer.byteLength(body), 'Cache-Control': cache, 'Referrer-Policy': 'strict-origin-when-cross-origin', 'X-Content-Type-Options': 'nosniff' }); res.end(body) };
const WIFI = process.argv.includes('--wifi'), nets = () => Object.values(os.networkInterfaces()).flat().filter(n => n.family === 'IPv4' && !n.internal).map(n => n.address), NAME = os.hostname().toLowerCase().replace(/\.local$/, '') + '.local', home = req => /^(127\.0\.0\.1|localhost)(:\d+)?$/.test(req.headers.host ?? '');
// What acts on this computer or on the account is for whoever sits in front of it.
const HERE_ONLY = new Set(['/api/reveal', '/api/bye', '/api/connect', '/api/disconnect', '/api/file', '/connected']);
const local = req => (home(req) || (WIFI && [NAME, ...nets()].includes((req.headers.host ?? '').toLowerCase().replace(/:\d+$/, '')))) && (!req.headers.origin || new URL(req.headers.origin).host === req.headers.host);

// The account on the website. said is what happened when somebody came back from there, told once. wrong is why it does not go on right now.
const its = { said: '', wrong: '', port: 0, soon: 0 }, account = () => { const now = connected(), at = now?.site ?? site(), said = its.said; its.said = ''; return at ? { site: at, name: host(at), in: !!now, since: now?.since, at: now?.at, waits: waiting(), wrong: its.wrong, said } : {} };
// Connected, this app keeps the two the same: a moment after something changed here, every 45 seconds while somebody uses it, every five minutes when nobody does.
export async function same() { if (its.busy) return; its.soon = 0; its.last = Date.now(); if (!connected()) return; its.busy = true; try { const r = await sync(); its.wrong = r?.stuck.length ? `One row cannot be read, so the rest waits: ${r.stuck[0]}` : ''; meet() } catch (e) { its.wrong = e instanceof Trouble ? e.message : 'Something went wrong on the way to your account. Everything is saved here.'; if (!(e instanceof Trouble)) console.error(e) } finally { its.busy = false } }
const tend = () => { const now = Date.now(); if (here() && ((its.soon && now > its.soon) || now - (its.last ?? 0) > (open.size || now - used < 300000 ? 45000 : 300000))) void same() };

const GET = { ...ASKED, '/api/account': account, '/api/make': q => progress(q.key) ?? {}, '/api/hello': () => ({ app: 'recomposer', version: JSON.parse(fs.readFileSync(path.join(APP, 'package.json'), 'utf8')).version, home: HOME }) };
const POST = { ...DONE, '/api/film': v => showFilm(v.show), '/api/make': v => { void film(String(v.key)).catch(() => {}) },
  '/api/connect': async () => ({ to: await connect(`${address(its.port)}/connected`) }), '/api/disconnect': async () => { await off(); its.wrong = '' }, '/api/same': async () => { await same(); return account() },
  '/api/reveal': v => { const f = progress(String(v.key))?.made?.file; if (!f || !fs.existsSync(f)) throw new Trouble('That file is not there any more. Make it once more.'); reveal(f) },
  '/api/bye': () => { if (!process.argv.includes('--until-idle')) throw new Trouble('Started by hand, so stop it by hand.'); setTimeout(() => process.exit(), 50) } };

const open = new Set(); let used = Date.now(); export const idle = () => open.size || line().wait.length ? 0 : Date.now() - used;
async function answer(req, res) {
  const u = new URL(req.url, 'http://x'), p = decodeURIComponent(u.pathname), q = Object.fromEntries([...u.searchParams].filter(([, v]) => v)); used = Date.now();
  if (!local(req) || (!home(req) && HERE_ONLY.has(p))) return send(res, 403, {}); if (p === '/api/hello' && !home(req)) return send(res, 200, { app: 'recomposer' });
  try {
    if (req.method === 'POST') {
      // A video drawn in the page. A page from somewhere else cannot send this kind without being asked first, and it is refused above.
      if (p === '/api/film' && /^video\/mp4/.test(req.headers['content-type'] ?? '')) { const all = []; let size = 0; for await (const x of req) { all.push(x); size += x.length; if (size > 90e6) return send(res, 413, {}) } return send(res, 200, keepFilm((await shared(q.of ?? '')).title, q.shape, Buffer.concat(all))) }
      if (!/^application\/json/.test(req.headers['content-type'] ?? '')) return send(res, 403, {}); let body = ''; for await (const x of req) { body += x; if (body.length > 300000) return send(res, 413, {}) }
      return POST[p] ? send(res, 200, await POST[p](JSON.parse(body)) ?? {}) : send(res, 404, {});
    }
    // Typed by hand, a page often gets a slash at its end
    const typed = p.match(/^(\/\w[\w/-]*?)\/+$/); if (typed) { res.writeHead(302, { Location: typed[1] + u.search, 'Cache-Control': 'no-store' }); return res.end() }
    if (GET[p]) return send(res, 200, await GET[p](q));
    if (p === '/api/changes') { res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store', Connection: 'keep-alive' }); res.write('\n'); open.add(res); req.on('close', () => { open.delete(res); used = Date.now() }); return }
    // Back from the website, where they said yes or no
    if (p === '/connected') { try { if (await enter(q)) { its.wrong = ''; its.said = 'Connected. Both sides have everything now.'; meet() } } catch (e) { if (!(e instanceof Trouble)) throw e; its.said = e.message } res.writeHead(302, { Location: '/library', 'Cache-Control': 'no-store' }); return res.end() }
    let m;
    if (m = p.match(/^\/api\/video\/([\w-]{11})$/)) return send(res, 200, await video(m[1], q.kind, q.length, q.still));
    if (m = p.match(/^\/frames\/at-(@[\w-]{1,40})-(\d+)\.jpg$/)) { const f = files().get(m[1]); return f && fs.existsSync(f.file) ? send(res, 200, await shot(f.file, +m[2]), 'image/jpeg', 'max-age=3600') : send(res, 404, {}) }
    if (m = p.match(/^\/frames\/([\w+~/-]+)\.jpg$/)) return await frame(res, m[1]);
    if (m = p.match(/^\/media\/(@[\w-]{1,40})$/)) return part(req, res, files().get(m[1])?.file);
    const got = page(p === '/' && /Mobi|Android|iPhone|iPad/.test(req.headers['user-agent'] ?? '') ? '/cuts/index.html' : p); if (got?.[1] === 'text/html' && req.headers.host.startsWith('127.')) { res.writeHead(302, { Location: address(req.socket.localPort) + req.url, 'Cache-Control': 'no-store' }); return res.end() }
    if (got && WIFI && !home(req) && got[1] === 'text/html') got[0] = String(got[0]).replace('<html lang="en">', `<html lang="en" data-name="${NAME}"${connected() ? ` data-home="${connected().site}"` : ''}>`);
    return got ? send(res, 200, got[0], got[1]) : send(res, 404, {});
  } catch (e) { if (!(e instanceof Trouble)) console.error(e); if (!res.headersSent) send(res, e instanceof Trouble ? 422 : 500, { error: e instanceof Trouble ? e.message : 'Something went wrong here. Try it once more.' }) }
}
// A film on this computer, in the pieces the browser asks for. Only what was given to Recomposer by name can be asked for.
function part(req, res, file) {
  let size; try { size = fs.statSync(file).size } catch { return send(res, 404, {}) } const [, a, b] = (req.headers.range ?? '').match(/^bytes=(\d*)-(\d*)$/) ?? [], from = a ? +a : b ? Math.max(0, size - b) : 0, to = a && b ? Math.min(+b, size - 1) : size - 1; if (from > to) { res.writeHead(416, { 'Content-Range': `bytes */${size}` }); return res.end() }
  res.writeHead(a || b ? 206 : 200, { 'Content-Type': PLAYS[path.extname(file).toLowerCase()] ?? 'video/mp4', 'Content-Length': to - from + 1, 'Accept-Ranges': 'bytes', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', ...(a || b ? { 'Content-Range': `bytes ${from}-${to}/${size}` } : {}) });
  const s = fs.createReadStream(file, { start: from, end: to }); s.on('error', () => res.destroy()); res.on('close', () => s.destroy()); s.pipe(res);
}
async function frame(res, name) {
  const own = /^[\w+-]+$/.test(name) && picture(name); if (own) return send(res, 200, own, 'image/jpeg', 'max-age=300');
  const [id, second, film, media] = pictured(name); if (!id) return send(res, 404, {});
  const v = film?.previews ? film : known(id), third = Math.max(1, Math.min(3, Math.round(second/((v?.dur ?? 200)/4)))), plain = `https://i.ytimg.com/vi/${id}/hq${third}.jpg`;
  try { if (!v?.previews) throw 0; return send(res, 200, await still(v.previews, +second, media?.bars ?? v.bars), 'image/svg+xml', 'max-age=86400') } catch { res.writeHead(302, { Location: plain, 'Cache-Control': 'max-age=300' }); res.end() }
}

export async function serve(ports = PORTS) {
  const server = http.createServer((req, res) => void answer(req, res)); server.keepAliveTimeout = 30000;
  for (const port of ports) { const e = await new Promise(ok => { server.once('error', ok); server.listen(port, WIFI ? '0.0.0.0' : '127.0.0.1', () => { server.off('error', ok); ok(null) }) }); if (!e) break; if (!/EACCES|EADDRINUSE/.test(e.code) || port === ports.at(-1)) throw new Trouble(`Port ${port} is taken on this computer. Set RECOMPOSER_PORT to a free one and start again.`) }
  try { apart(); unfold() } catch (e) { console.error(e.message) } opened(its.port = server.address().port); work(); setInterval(tend, 500).unref();
  watch(what => { if (connected() && waiting({ hurry: true })) its.soon = Date.now() + 1500; for (const r of open) r.write(`data: ${JSON.stringify(what)}\n\n`) }); const beat = setInterval(() => { for (const r of open) r.write(':\n\n') }, 25000); beat.unref(); return server;
}
