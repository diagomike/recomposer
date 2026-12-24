// What the pages ask for, and what they are given. The app on your computer and the website answer with the same: only the folder behind it is another one.
import fs from 'node:fs';
import path from 'node:path';
import { folder, hosted } from './folder.mjs';
import { places, landings } from './hits.mjs';
import { drop, keepHit, keepSong, nudge, restore, singerless } from './keep.mjs';
import { about, feed, gather, groups, pair, scene, shelf } from './library.mjs';
import { clear, coming, finish, join, line, name as called, next, opened, when } from './line.mjs';
import { fromHit, reels, turnEdit } from './edit.mjs';
import { curve, readCut, tag } from './set.mjs';
import { APP, guest, kindOf, known, look, mark, marks, sets, standing, steady } from './store.mjs';
import { past } from './past.mjs';
import { shared } from './share.mjs';
import { found, list, listId, search, videoId, Trouble } from './youtube.mjs';

const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg' };

// The player is served exactly as it was built. What is new around it goes in before and after, as files of its own.
const flow = () => fs.readFileSync(path.join(APP, 'player/index.html'), 'utf8').replace('<title>Moments</title>', '<title>Recomposer</title>').replace('<script src="/mixer.js">', '<link rel="stylesheet" href="/flow/more.css">\n<script src="/library/again.js"></script>\n<script src="/flow/before.js"></script>\n<script src="/mixer.js">').replace('<script src="/app.js"></script>', '<script src="/app.js"></script>\n<script src="/library/hill.js"></script>\n<script src="/library/row.js"></script>\n<script src="/flow/exact.js"></script>\n<script src="/flow/after.js"></script>');
const FILES = { '/style.css': 'player', '/app.js': 'player', '/mixer.js': 'player', '/score.js': 'player', '/keys.js': 'player' };
export function page(p) { if (p === '/') return [flow(), 'text/html']; if (p === '/library' || /^\/video\/[\w-]{11}$/.test(p)) return [fs.readFileSync(path.join(APP, 'library/index.html')), 'text/html']; if (p === '/edits') return [fs.readFileSync(path.join(APP, 'edits/index.html')), 'text/html']; const dir = FILES[p] ?? p.match(/^\/(flow|library|cuts|edits)\/[\w-]+\.\w+$/)?.[1]; if (!dir) return null; try { return [fs.readFileSync(path.join(APP, dir, path.basename(p))), TYPES[path.extname(p)] ?? 'text/plain'] } catch { return null } }

export const everything = (st = standing()) => pair(gather(sets(), st.tags), st.hits);
// A song that plays by itself in your own set goes by its own name, everywhere else a place in it has a number.
const exactly = (of, all, sources) => sources.some(s => s.parts.some(p => p.key === of)) ? of : (s => s ? `${of}~${s.lands.length + 1}` : of)(all.songs[of]);
// One song or one talk with all that is lit in it, for going sideways, and what comes after it of the same kind.
function row(of, q) {
  const st = standing(), all = everything(st), shelves = shelf(sets(), st, known).sources, name = exactly(of, all, shelves), found = shelves.find(s => s.parts.some(p => p.key === name)); if (!found) return null;
  // In a category sideways stays in it: its hits in here, and then in the next talk or song.
  const only = q.feel && tag(q.feel), feel = only || found.parts.find(p => p.key === name).feel, same = p => p.feel === feel || (only && p.tags.includes(feel)), here = only ? { ...found, parts: found.parts.filter(p => p.key === name || same(p)) } : found, kin = shelves.map(s => s === found ? here : s).filter(s => s === here || (s.kind === here.kind && s.parts.some(same) && (here.sets.includes('mine') || s.sets.some(x => here.sets.includes(x))))), i = kin.indexOf(here), near = d => { const s = kin[(i + d + kin.length) % kin.length]; return s === here ? null : (s.parts.filter(same).at(d < 0 ? -1 : 0) ?? s.parts[0]).key };
  const next = near(1), prev = near(-1), keys = [...here.parts.map(p => p.key), next, prev].filter(Boolean), talks = keys.filter(k => all.voices.some(v => v.key === k)), tunes = keys.filter(k => k.includes('~')).map(k => k.split('~')[0]);
  const got = feed(sets(), { keys: [...talks, ...tunes].join(',') || '-' }, st); return { of: name, src: here.src ?? here.id, kind: here.kind, title: here.title, by: here.by, who: here.who ?? here.by, dur: here.dur, curve: here.curve, parts: here.parts.map(p => ({ key: p.key, from: p.from, a: p.a, b: p.b, title: p.title, feel: p.feel, who: p.who, tags: p.tags })), next, prev, ...got };
}
// Everything the page about one video shows.
export async function video(id, kind, length) {
  const v = await look(id, { kind, length }), k = kindOf(v), st = standing(), s = shelf(sets(), st, known).sources.find(x => x.id === id), own = gather(sets().filter(x => x.name === 'mine'), st.tags), song = Object.values(own.songs).find(x => x.src === id && x.key[0] !== '+'), like = !song && Object.values(everything().songs).find(x => x.src === id && x.key[0] !== '+');
  return { id, kind: k, title: v.title, by: v.by, dur: v.dur, views: v.views, embeds: v.embeds !== false, curve: curve(v.heat), places: places(v, k === 'song' ? 4 : 10), chapters: v.chapters ?? [], words: k === 'talk' ? v.words : undefined, sung: k === 'song' && v.sung ? { starts: v.sung.starts, again: v.sung.again } : undefined, guess: k === 'song' ? landings(v, v.sung, 3) : undefined, parts: s?.parts ?? [], song, like: like ? { feels: like.feels, lands: like.lands.map(({ a, b }) => ({ a, b })), only: like.only.map(({ a, b }) => ({ a, b })) } : undefined,
    voices: everything().voices.filter(x => x.cuts.some(c => c.src === id)), songs: Object.values(everything().songs).filter(x => x.lands.length && x.key[0] !== '+').map(x => ({ key: x.key, title: x.title, by: x.by, feels: x.feels, set: x.set, free: !!x.credit })), who: s?.who || v.by, added: st.added.has(id), tags: groups(shelf(sets(), st, known).sources, st).filter(g => !g.feeling).map(g => g.name), credit: Object.values(everything().songs).find(x => x.src === id && x.credit)?.credit };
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
function queue() { const l = line(), all = coming(l); return { songs: all.filter(x => x.do === 'song').length, talks: all.filter(x => x.do !== 'song').length, next: all.length ? called(next({ ...l, wait: all })) : '', all: all.map(called), until: when(l), bad: l.bad.map(b => ({ name: called(b), why: b.why, link: b.link })) } }

export const GET = {
  '/api/edits': q => { const { at, ...rest } = q, f = feed(sets(), rest, standing()); return { ...f, mine: marks(), lanes: !!Object.keys(rest).length, at } },
  '/api/row': q => row(q.of, q) ?? {},
  '/api/shelf': () => { const st = standing(); const s = shelf(sets(), st, known); return { ...s, groups: groups(s.sources, st), past: past(s.sources, coming(line()).map(called)), asks: st.asks.map(a => ({ ...a, about: about(a, s.sources) })), answers: st.answers.map(a => ({ ...a, keys: a.keys.filter(k => s.sources.some(x => x.parts.some(p => p.key === k))), about: about(a, s.sources) })), stays: Object.fromEntries(st.stays), line: queue() } },
  '/api/reel': () => reels(),
  '/api/tags': q => tags(q.of),
  '/api/said': q => said(q.q ?? ''),
  '/api/share': q => shared(q.of ?? ''),
  '/api/cut': q => readCut('?' + new URLSearchParams(q)) ?? {},
  '/api/find': async q => { const l = listId(q.q ?? ''), id = videoId(q.q ?? ''); return l && !id ? list(l, 200) : search(q.q ?? '', 12) },
  '/api/singerless': async q => { const v = await look(q.id, { kind: 'song' }); return singerless(q.by || v.by, q.title || v.title, v.dur) },
};
export const POST = {
  '/api/mine': v => mark(v) ?? {},
  '/api/add': async v => { const id = await found(v.link); const got = await look(id, { kind: v.kind, fresh: v.fresh }); mark({ do: 'add', what: id, kind: kindOf(got) }); opened(v.link); const t = String(v.link).match(/[?&#](?:t|start)=(?:(\d+)h)?(?:(\d+)m)?(\d+)?s?/); return { id, kind: kindOf(got), cut: readCut(v.link)?.pieces, at: t ? (+t[1] || 0)*3600 + (+t[2] || 0)*60 + (+t[3] || 0) : 0 } },
  // On the website a line is marked by ear. The words are on their computer, so it is asked to fit the line to them.
  '/api/keep': async v => { const k = v.song ? await keepSong(v.song) : await keepHit(v.hit ?? {}); if (!v.hit?.like) finish(k); return k },
  '/api/turn': v => turnEdit(String(v.key), v),
  '/api/fromhit': v => fromHit(String(v.key), v.on),
  '/api/tag': v => sort(String(v.of ?? ''), v.tag, v.on !== false),
  '/api/drop': v => drop(String(v.key)),
  '/api/restore': v => restore(v),
  '/api/nudge': v => nudge(String(v.key), +v.n || 0, Math.max(-5, Math.min(5, +v.by || 0))),
  '/api/line': v => v.do === 'stop' ? { out: clear('wait') } : v.do === 'seen' ? { out: clear('bad') } : (join((v.things ?? []).filter(x => ['song', 'look'].includes(x?.do) && x.link)), queue()),
  '/api/ask': v => ask(v.waiting ? '' : String(v.text ?? '').trim().slice(0, 2000), v),
};
// What you want Claude to do, in general, about a talk or about one cut. It is kept until Claude has done it, and the link opens Claude with the words
// already there. waiting: no new wish, only the ones that are open already.
function ask(text, { src, key, waiting }) {
  if (!text && !waiting) throw new Trouble('Write down what you are looking for.'); const it = !waiting && (src || key) ? about({ key, src }, shelf(sets(), standing(), known).sources) : null, v = it?.title ? it : src && known(src), id = Date.now().toString(36); if (!waiting) mark({ do: 'ask', id, text, ...(it?.src ? { src: it.src } : {}), ...(it?.key ? { key: it.key } : {}) });
  const words = `Recomposer: ${waiting ? 'Do what I asked for there.' : text}${v ? `\n\nThis is about ${it?.key ? `[${it.key}] ` : ''}“${v.title}” by ${v.who ?? v.by}, https://youtu.be/${it?.src ?? src}${it?.at ? `?t=${it.at}` : ''}` : ''}\n\nUse ${hosted() ? 'the Recomposer connector' : 'the Recomposer skill and its tools'}. Save what you find, call done, then tell me in one line.`, seen = guest.get(); return { id, text: words, link: hosted() ? `https://claude.ai/new?q=${encodeURIComponent(words)}` : `claude://${/claude-ai/.test(seen) ? 'claude.ai/new' : /agent|cowork/.test(seen) ? 'cowork/new' : 'code/new'}?q=${encodeURIComponent(words)}` };
}

// Which video and which second a picture is of. The names are the ones the player and the library ask for.
// Which second of which video a picture shows, and what is known about that video. The wall asks for hundreds of them at once.
export function pictured(name) { const all = steady('pictures', everything), [id, second] = scene(all, name) ?? (name.match(/^at-([\w-]{11})-(\d+)$/) ?? []).slice(1); return [id, second, all.videos[id], all.media[id]] }
