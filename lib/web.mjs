// The app in the browser. It answers this computer only.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { film, fromHit, progress, reels, turnEdit } from './edit.mjs';
import { files, reveal, shot } from './film.mjs';
import { places, landings } from './hits.mjs';
import { address, opened, PORTS } from './home.mjs';
import { drop, keepHit, keepSong, nudge, restore, singerless } from './keep.mjs';
import { feed, gather, groups, pair, scene, shelf } from './library.mjs';
import { clear, join, line, name as called, next, when, work } from './line.mjs';
import { curve, tag } from './set.mjs';
import { APP, guest, HOME, kindOf, known, look, mark, marks, picture, sets, standing, watch } from './store.mjs';
import { past } from './past.mjs';
import { still } from './picture.mjs';
import { found, list, listId, search, videoId, Trouble } from './youtube.mjs';

const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg' };
const PLAYS = { '.webm': 'video/webm', '.mkv': 'video/x-matroska', '.mov': 'video/mp4', '.m4a': 'audio/mp4', '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.ogg': 'audio/ogg', '.flac': 'audio/flac' };
const send = (res, code, body, type = 'application/json', cache = 'no-store') => { if (!Buffer.isBuffer(body) && typeof body !== 'string') body = JSON.stringify(body); res.writeHead(code, { 'Content-Type': /^(text|application)/.test(type) ? type + '; charset=utf-8' : type, 'Content-Length': Buffer.byteLength(body), 'Cache-Control': cache, 'Referrer-Policy': 'strict-origin-when-cross-origin', 'X-Content-Type-Options': 'nosniff' }); res.end(body) };
const local = req => /^(127\.0\.0\.1|localhost)(:\d+)?$/.test(req.headers.host ?? '') && (!req.headers.origin || new URL(req.headers.origin).host === req.headers.host);

// The player is served exactly as it was built. What is new around it goes in before and after, as files of its own.
const flow = () => fs.readFileSync(path.join(APP, 'player/index.html'), 'utf8').replace('<script src="/mixer.js">', '<link rel="stylesheet" href="/flow/more.css">\n<script src="/flow/before.js"></script>\n<script src="/mixer.js">').replace('<script src="/app.js"></script>', '<script src="/app.js"></script>\n<script src="/library/hill.js"></script>\n<script src="/flow/after.js"></script>');
const FILES = { '/style.css': 'player', '/app.js': 'player', '/mixer.js': 'player', '/score.js': 'player', '/keys.js': 'player' };
function page(p) { if (p === '/') return [flow(), 'text/html']; if (p === '/library' || /^\/video\/[\w-]{11}$/.test(p)) return [fs.readFileSync(path.join(APP, 'library/index.html')), 'text/html']; if (p === '/edits') return [fs.readFileSync(path.join(APP, 'edits/index.html')), 'text/html']; const dir = FILES[p] ?? p.match(/^\/(flow|library|edits)\/[\w-]+\.\w+$/)?.[1]; if (!dir) return null; try { return [fs.readFileSync(path.join(APP, dir, path.basename(p))), TYPES[path.extname(p)] ?? 'text/plain'] } catch { return null } }

const everything = (st = standing()) => pair(gather(sets(), st.tags), st.hits);
// A song that plays by itself in your own set goes by its own name, everywhere else a place in it has a number.
const exactly = (of, all, sources) => sources.some(s => s.parts.some(p => p.key === of)) ? of : (s => s ? `${of}~${s.lands.length + 1}` : of)(all.songs[of]);
// One song or one talk with all that is lit in it, for going sideways, and what comes after it of the same kind.
function row(of, q) {
  const st = standing(), all = everything(st), shelves = shelf(sets(), st, known).sources, name = exactly(of, all, shelves), found = shelves.find(s => s.parts.some(p => p.key === name)); if (!found) return null;
  // In a category sideways stays in it: its hits in here, and then in the next talk or song.
  const only = q.feel && tag(q.feel), feel = only || found.parts.find(p => p.key === name).feel, same = p => p.feel === feel || (only && p.tags.includes(feel)), here = only ? { ...found, parts: found.parts.filter(p => p.key === name || same(p)) } : found, kin = shelves.map(s => s === found ? here : s).filter(s => s === here || (s.kind === here.kind && s.parts.some(same) && (here.sets.includes('mine') || s.sets.some(x => here.sets.includes(x))))), i = kin.indexOf(here), near = d => { const s = kin[(i + d + kin.length) % kin.length]; return s === here ? null : (s.parts.filter(same).at(d < 0 ? -1 : 0) ?? s.parts[0]).key };
  const next = near(1), prev = near(-1), keys = [...here.parts.map(p => p.key), next, prev].filter(Boolean), talks = keys.filter(k => all.voices.some(v => v.key === k)), tunes = keys.filter(k => k.includes('~')).map(k => k.split('~')[0]);
  const got = feed(sets(), { keys: [...talks, ...tunes].join(',') || '-' }, st); return { of: name, src: here.src ?? here.id, kind: here.kind, title: here.title, by: here.by, who: here.who ?? here.by, dur: here.dur, curve: here.curve, parts: here.parts.map(p => ({ key: p.key, a: p.a, b: p.b, title: p.title, feel: p.feel })), next, prev, ...got };
}
// Everything the page about one video shows.
async function video(id, kind) {
  const v = await look(id, { kind }), k = kindOf(v), st = standing(), s = shelf(sets(), st, known).sources.find(x => x.id === id), own = gather(sets().filter(x => x.name === 'mine'), st.tags), song = Object.values(own.songs).find(x => x.src === id && x.key[0] !== '+');
  return { id, kind: k, title: v.title, by: v.by, dur: v.dur, views: v.views, embeds: v.embeds !== false, curve: curve(v.heat), places: places(v, k === 'song' ? 4 : 10), chapters: v.chapters ?? [], words: k === 'talk' ? v.words : undefined, sung: k === 'song' && v.sung ? { starts: v.sung.starts, again: v.sung.again } : undefined, guess: k === 'song' ? landings(v, v.sung, 3) : undefined, parts: s?.parts ?? [], song,
    voices: everything().voices.filter(x => x.cuts.some(c => c.src === id)), songs: Object.values(everything().songs).filter(x => x.lands.length && x.key[0] !== '+').map(x => ({ key: x.key, title: x.title, by: x.by, feels: x.feels, set: x.set })), who: s?.who || v.by, added: st.added.has(id), tags: groups(shelf(sets(), st, known).sources, st).filter(g => !g.feeling).map(g => g.name), credit: Object.values(everything().songs).find(x => x.src === id && x.credit)?.credit };
}
// The categories there are, and the ones this cut is in. Its feeling is the first of them and stays.
function tags(of) { const st = standing(), { sources } = shelf(sets(), st, known), key = of && exactly(of, everything(st), sources), p = key && sources.flatMap(s => s.parts).find(p => p.key === key); return { all: groups(sources, st), of: p?.key, feel: p?.feel, in: p ? [p.feel, ...p.tags] : [] } }
function sort(of, name, on) {
  const t = tag(name), now = tags(of); if (!t) throw new Trouble('Give the category a name.'); if (!now.of) throw new Trouble('This one is not in your library, so it cannot be in a category.'); if (!on && t === now.feel) throw new Trouble('That is how it feels. You can change it in the library.');
  if (now.in.includes(t) !== !!on) mark({ do: on ? 'tag' : 'untag', what: now.of, tag: t }); return tags(now.of);
}
// Words said anywhere in the talks you have looked at.
function said(q) {
  const plain = t => t.toLowerCase().replace(/’/g, "'").replace(/[^\p{L}\p{N}']+/gu, ' ').trim(), want = plain(q), out = []; if (want.length < 3) return out;
  for (const s of shelf(sets(), standing(), known).sources) { const lines = s.kind === 'talk' ? known(s.id)?.words?.lines ?? [] : []; for (let i = 0; i < lines.length && out.length < 40; i++) { const one = plain(lines[i].t), two = one + ' ' + plain(lines[i + 1]?.t ?? ''), k = two.indexOf(want); if (k >= 0 && k < one.length) out.push({ id: s.id, who: s.who || s.by, title: s.title, at: lines[i].a, text: lines[i].t }) } }
  return out;
}

// What stands in line, in the words the page needs.
function queue() { const l = line(); return { songs: l.wait.filter(x => x.do === 'song').length, talks: l.wait.filter(x => x.do !== 'song').length, next: l.wait.length ? called(next(l)) : '', all: l.wait.map(called), until: when(l), bad: l.bad.map(b => ({ name: called(b), why: b.why })) } }

const GET = {
  '/api/hello': () => ({ app: 'recomposer', version: JSON.parse(fs.readFileSync(path.join(APP, 'package.json'), 'utf8')).version, home: HOME }),
  '/api/edits': q => { const { at, ...rest } = q, f = feed(sets(), rest, standing()); return { ...f, mine: marks(), lanes: !!Object.keys(rest).length, at } },
  '/api/row': q => row(q.of, q) ?? {},
  '/api/shelf': () => { const st = standing(); const s = shelf(sets(), st, known); return { ...s, groups: groups(s.sources, st), past: past(s.sources, line().wait.map(called)), asks: st.asks, stays: Object.fromEntries(st.stays), line: queue() } },
  '/api/reel': () => reels(),
  '/api/film': q => progress(q.key) ?? {},
  '/api/tags': q => tags(q.of),
  '/api/said': q => said(q.q ?? ''),
  '/api/find': async q => { const l = listId(q.q ?? ''), id = videoId(q.q ?? ''); return l && !id ? list(l, 200) : search(q.q ?? '', 12) },
  '/api/singerless': async q => { const v = await look(q.id, { kind: 'song' }); return singerless(q.by || v.by, q.title || v.title, v.dur) },
};
const POST = {
  '/api/mine': v => mark(v) ?? {},
  '/api/add': async v => { const id = await found(v.link); const got = await look(id, { kind: v.kind, fresh: v.fresh }); mark({ do: 'add', what: id, kind: kindOf(got) }); const t = String(v.link).match(/[?&#](?:t|start)=(?:(\d+)h)?(?:(\d+)m)?(\d+)?s?/); return { id, kind: kindOf(got), at: t ? (+t[1] || 0)*3600 + (+t[2] || 0)*60 + (+t[3] || 0) : 0 } },
  '/api/keep': v => v.song ? keepSong(v.song) : keepHit(v.hit ?? {}),
  '/api/tag': v => sort(String(v.of ?? ''), v.tag, v.on !== false),
  '/api/drop': v => drop(String(v.key)),
  '/api/restore': v => restore(v),
  '/api/nudge': v => nudge(String(v.key), +v.n || 0, Math.max(-5, Math.min(5, +v.by || 0))),
  '/api/line': v => v.do === 'stop' ? { out: clear('wait') } : v.do === 'seen' ? { out: clear('bad') } : (join((v.things ?? []).filter(x => ['song', 'look'].includes(x?.do) && x.link)), queue()),
  '/api/turn': v => turnEdit(String(v.key), v),
  '/api/fromhit': v => fromHit(String(v.key), v.on),
  '/api/film': async v => { void film(String(v.key)).catch(() => {}); return {} },
  '/api/reveal': v => { const f = progress(String(v.key))?.made?.file; if (!f || !fs.existsSync(f)) throw new Trouble('That file is not there any more. Make it once more.'); reveal(f); return {} },
  '/api/bye': () => { if (!process.argv.includes('--until-idle')) throw new Trouble('Started by hand, so stop it by hand.'); setTimeout(() => process.exit(), 50) },
  '/api/ask': v => ask(String(v.text ?? '').trim().slice(0, 2000), v.src),
};
// What you want Claude to do. It is kept until Claude has done it, and the link opens Claude with the words already there.
function ask(text, src) {
  if (!text) throw new Trouble('Write down what you are looking for.'); const v = src && known(src), id = Date.now().toString(36); mark({ do: 'ask', id, text, ...(src ? { src } : {}) });
  const words = `Recomposer: ${text}${v ? `\n\nThis is about ${v.title} by ${v.by}, https://youtu.be/${src}` : ''}\n\nUse the Recomposer skill and its tools. Save what you find, then tell me in one line.`, seen = guest.get(); return { id, text: words, link: `claude://${/claude-ai/.test(seen) ? 'claude.ai/new' : /agent|cowork/.test(seen) ? 'cowork/new' : 'code/new'}?q=${encodeURIComponent(words)}` };
}

const open = new Set(); let used = Date.now(); export const idle = () => open.size || line().wait.length ? 0 : Date.now() - used;
async function answer(req, res) {
  const u = new URL(req.url, 'http://x'), p = decodeURIComponent(u.pathname), q = Object.fromEntries([...u.searchParams].filter(([, v]) => v)); used = Date.now();
  if (!local(req)) return send(res, 403, {});
  try {
    if (req.method === 'POST') {
      if (!/^application\/json/.test(req.headers['content-type'] ?? '')) return send(res, 403, {}); let body = ''; for await (const x of req) { body += x; if (body.length > 300000) return send(res, 413, {}) }
      return POST[p] ? send(res, 200, await POST[p](JSON.parse(body)) ?? {}) : send(res, 404, {});
    }
    if (GET[p]) return send(res, 200, await GET[p](q));
    if (p === '/api/changes') { res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store', Connection: 'keep-alive' }); res.write('\n'); open.add(res); req.on('close', () => { open.delete(res); used = Date.now() }); return }
    let m;
    if (m = p.match(/^\/api\/video\/([\w-]{11})$/)) return send(res, 200, await video(m[1], q.kind));
    if (m = p.match(/^\/frames\/at-(@[\w-]{1,40})-(\d+)\.jpg$/)) { const f = files().get(m[1]); return f && fs.existsSync(f.file) ? send(res, 200, await shot(f.file, +m[2]), 'image/jpeg', 'max-age=3600') : send(res, 404, {}) }
    if (m = p.match(/^\/frames\/([\w+~/-]+)\.jpg$/)) return await frame(res, m[1]);
    if (m = p.match(/^\/media\/(@[\w-]{1,40})$/)) return part(req, res, files().get(m[1])?.file);
    const got = page(p); if (got?.[1] === 'text/html' && req.headers.host.startsWith('127.')) { res.writeHead(302, { Location: address(req.socket.localPort) + req.url, 'Cache-Control': 'no-store' }); return res.end() }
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
  const all = everything(), at = scene(all, name) ?? (name.match(/^at-([\w-]{11})-(\d+)$/) ?? []).slice(1), [id, second] = at; if (!id) return send(res, 404, {});
  const v = all.videos[id]?.previews ? all.videos[id] : known(id), third = Math.max(1, Math.min(3, Math.round(second/((v?.dur ?? 200)/4)))), plain = `https://i.ytimg.com/vi/${id}/hq${third}.jpg`;
  try { if (!v?.previews) throw 0; return send(res, 200, await still(v.previews, +second, all.media[id]?.bars ?? v.bars), 'image/svg+xml', 'max-age=86400') } catch { res.writeHead(302, { Location: plain, 'Cache-Control': 'max-age=300' }); res.end() }
}

export async function serve(ports = PORTS) {
  const server = http.createServer((req, res) => void answer(req, res)); server.keepAliveTimeout = 30000;
  for (const port of ports) { const e = await new Promise(ok => { server.once('error', ok); server.listen(port, '127.0.0.1', () => { server.off('error', ok); ok(null) }) }); if (!e) break; if (!/EACCES|EADDRINUSE/.test(e.code) || port === ports.at(-1)) throw new Trouble(`Port ${port} is taken on this computer. Set RECOMPOSER_PORT to a free one and start again.`) }
  opened(server.address().port); work();
  watch(what => { for (const r of open) r.write(`data: ${JSON.stringify(what)}\n\n`) }); const beat = setInterval(() => { for (const r of open) r.write(':\n\n') }, 25000); beat.unref(); return server;
}
