// What the pages ask for, and what they are given. The app on your computer and the website answer with the same: only the folder behind it is another one.
import fs from 'node:fs';
import path from 'node:path';
import { folder, hosted } from './folder.mjs';
import { places, landings } from './hits.mjs';
import { drop, keepHit, keepSong, nudge, restore, singerless } from './keep.mjs';
import { collect } from './collect.mjs';
import { exactly, here, using } from './here.mjs';
import { about, choose, dress, feed, groups, only, row, scene, shelf } from './library.mjs';
import { address, bar, collections, find, fits, home, list, more, nameOf, ways } from './places.mjs';
import { clear, coming, finish, join, line, name as called, next, opened, when } from './line.mjs';
import { fromHit, reels, turnEdit } from './edit.mjs';
import { curve, readCut, tag } from './set.mjs';
import { APP, guest, kindOf, known, look, mark, standing } from './store.mjs';
import { past } from './past.mjs';
import { shared } from './share.mjs';
import { found, list as playlist, listId, search, videoId, Trouble } from './youtube.mjs';

const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg' };

// The player is served exactly as it was built. What is new around it goes in before and after, as files of its own.
const flow = () => fs.readFileSync(path.join(APP, 'player/index.html'), 'utf8').replace('<title>Moments</title>', '<title>Recomposer</title>').replace('<script src="/mixer.js">', '<link rel="stylesheet" href="/library/ways.css">\n<link rel="stylesheet" href="/flow/more.css">\n<script src="/library/again.js"></script>\n<script src="/flow/before.js"></script>\n<script src="/mixer.js">').replace('<script src="/app.js"></script>', '<script src="/app.js"></script>\n<script src="/library/hill.js"></script>\n<script src="/library/row.js"></script>\n<script src="/library/ways.js"></script>\n<script src="/library/keep.js"></script>\n<script src="/flow/exact.js"></script>\n<script src="/flow/after.js"></script>');
const FILES = { '/style.css': 'player', '/app.js': 'player', '/mixer.js': 'player', '/score.js': 'player', '/keys.js': 'player' };
export function page(p) { if (p === '/') return [flow(), 'text/html']; if (p === '/library' || /^\/video\/[\w-]{11}$/.test(p)) return [fs.readFileSync(path.join(APP, 'library/index.html')), 'text/html']; if (p === '/edits') return [fs.readFileSync(path.join(APP, 'edits/index.html')), 'text/html']; const dir = FILES[p] ?? p.match(/^\/(flow|library|cuts|edits)\/[\w-]+\.\w+$/)?.[1]; if (!dir) return null; try { return [fs.readFileSync(path.join(APP, dir, path.basename(p))), TYPES[path.extname(p)] ?? 'text/plain'] } catch { return null } }

// Everything there is to choose a song from, for whoever lays one under a line: what feels like it first, or what is typed.
const tunes = (lib, { q, feel } = {}) => { const want = q && q.toLowerCase(), near = s => (feel && s.feels[0] === feel ? 2 : feel && s.feels.includes(feel) ? 1 : 0) + (s.set === 'mine' ? .5 : 0); return Object.values(lib.all.songs).filter(s => s.lands.length && s.key[0] !== '+' && !s.again && (!want || `${s.title} ${s.by}`.toLowerCase().includes(want))).sort((a, b) => near(b) - near(a)).slice(0, 80).map(s => ({ key: s.key, title: s.title, by: s.by, feels: s.feels, set: s.set, free: !!s.credit })) };
// Everything the page about one video shows.
export async function video(id, kind, length) {
  const v = await look(id, { kind, length }), k = kindOf(v), st = standing(), lib = here(), s = shelf({ ...lib, sources: lib.sources.filter(x => x.id === id) }, st).sources[0], all = Object.values(lib.all.songs).filter(x => x.src === id && x.key[0] !== '+'), song = all.find(x => x.set === 'mine'), like = !song && all[0], voices = dress(lib.all, lib.all.voices.filter(x => x.cuts.some(c => c.src === id)), st.hits), lies = new Set(voices.flatMap(x => x.on.map(o => o.song))), few = tunes(lib);
  return { id, kind: k, title: v.title, by: v.by, dur: v.dur, views: v.views, embeds: v.embeds !== false, curve: curve(v.heat), places: places(v, k === 'song' ? 4 : 10), chapters: v.chapters ?? [], words: k === 'talk' ? v.words : undefined, sung: k === 'song' && v.sung ? { starts: v.sung.starts, again: v.sung.again } : undefined, guess: k === 'song' ? landings(v, v.sung, 3) : undefined, parts: s?.parts ?? [], song, like: like ? { feels: like.feels, lands: like.lands.map(({ a, b }) => ({ a, b })), only: like.only.map(({ a, b }) => ({ a, b })) } : undefined,
    voices, songs: [...few, ...[...lies].filter(k => !few.some(x => x.key === k)).map(k => lib.all.songs[k]).map(x => ({ key: x.key, title: x.title, by: x.by, feels: x.feels, set: x.set, free: !!x.credit }))], who: s?.who || v.by, added: st.added.has(id), tags: groups(lib.sources, st).filter(g => !g.feeling).map(g => g.name), credit: all.find(x => x.credit)?.credit };
}
// The categories there are, and the ones this cut is in. Its feeling is the first of them and stays.
function tags(of) { const st = standing(), lib = here(), [p] = (of && lib.part.get(exactly(lib, of))) ?? []; return { all: groups(lib.sources, st), of: p?.key, feel: p?.feel, in: p ? [p.feel, ...p.tags] : [] } }
function sort(of, name, on) {
  const t = tag(name), now = tags(of); if (!t) throw new Trouble('Give the category a name.'); if (!now.of) throw new Trouble('This one is not in your library, so it cannot be in a category.'); if (!on && t === now.feel) throw new Trouble('That is how it feels. You can change it in the library.');
  if (now.in.includes(t) !== !!on) mark({ do: on ? 'tag' : 'untag', what: now.of, tag: t }); return tags(now.of);
}
// Words said anywhere in the talks you have looked at. There can be hundreds of hours of them, so it goes on for a moment, says what it found so far, and next is
// where it goes on.
const spoken = t => ` ${t.toLowerCase().replace(/’/g, "'").replace(/[^\p{L}\p{N}']+/gu, ' ').trim()} `, heard = new WeakMap(), linesOf = id => { const l = known(id)?.words?.lines; if (!l) return []; let x = heard.get(l); if (!x) heard.set(l, x = l.map(l => spoken(l.t))); return x.map((t, i) => [t, l[i]]) };
function said({ q = '', from = 0, ...place }) {
  const want = spoken(q).trimEnd(), rows = [], lib = here(), all = Object.keys(place).length ? choose(lib, place, standing().hits).map(x => x[0]) : lib.sources, start = Date.now(); if (want.length < 4) return { rows }; let i = +from || 0;
  for (; i < all.length && rows.length < 40 && Date.now() - start < 500; i++) { const s = all[i]; if (s.kind !== 'talk') continue; const lines = linesOf(s.id); for (let n = 0; n < lines.length && rows.length < 60; n++) { const [one, l] = lines[n], k = (one + (lines[n + 1]?.[0].slice(1) ?? '')).indexOf(want); if (k >= 0 && k < one.length - 1) rows.push({ id: s.id, who: s.who || s.by, title: s.title, at: l.a, text: l.t }) } }
  return { rows, ...(i < all.length ? { next: i } : {}) } }

// What stands in line, in the words the page needs.
function queue() { const l = line(), all = coming(l); return { songs: all.filter(x => x.do === 'song').length, talks: all.filter(x => x.do !== 'song').length, next: all.length ? called(next({ ...l, wait: all })) : '', all: all.map(called), until: when(l), bad: l.bad.map(b => ({ do: b.do, name: called(b), why: b.why, link: b.link })) } }

// What the player has to know of what somebody did: what is still true of it, and the last cut they stayed with.
const mine = st => [...st.hits.values(), ...st.picks.values(), ...(st.mix ? [st.mix] : []), ...st.takes, ...st.answers.flatMap(({ said, keys, done, ...a }) => [a, { do: 'asked', id: a.id, said, keys, at: done }]), ...st.asks, ...(st.last ? [st.last] : [])];
// Which part of a long list: from is where it begins, n how much of it
const part = ({ from, n }) => ({ from: Math.max(0, +from || 0), ...(+n ? { n: Math.max(1, Math.min(90, +n)) } : {}) }), today = () => new Date().toISOString().slice(0, 10);
// What waits for Claude, what it answered, and what comes in by itself
const desk = lib => { const st = standing(); return { asks: st.asks.map(a => ({ ...a, about: about(a, lib), ...(a.place ? { part: nameOf(lib, back(a.place)) } : {}) })), answers: st.answers.map(a => ({ ...a, keys: a.keys.filter(k => lib.part.has(k)), about: about(a, lib) })), line: queue() } };

export const GET = {
  '/api/edits': q => {
    const st = standing(), p = part(q), place = only(q), lib = here(), hab = using(), some = !!Object.keys(place).length, got = feed(lib, place, st, { ...p, seed: today(), hab, at: q.at }); if (p.from) return { ...got, mine: [], lanes: some };
    return { ...got, mine: mine(st), lanes: some, at: q.at, name: some ? nameOf(lib, place) : '', bar: bar(lib, st, hab), saved: st.hits.size } },
  '/api/row': q => row(here(), String(q.of ?? ''), only({ ...q, run: '' }), standing().hits) ?? {},
  // A place in the library, a piece at a time: where one can go on from it, and what is in it
  '/api/home': () => { const lib = here(); return { ...home(lib, standing(), using()), ...desk(lib) } },
  '/api/bar': () => bar(here(), standing(), using()),
  '/api/ways': q => ways(here(), only(q), standing(), { all: q.all }),
  '/api/list': q => list(here(), only(q), standing(), using(), { ...part(q), by: q.as, sort: q.sort, ...(+q.each ? { each: +q.each, seed: today() } : {}) }),
  '/api/places': q => find(here(), q.q ?? ''),
  '/api/collections': q => { const lib = here(), of = q.of && exactly(lib, q.of); return of ? { of, all: fits(lib, of, using()) } : { all: collections(lib) } },
  '/api/more': q => { const lib = here(), keys = more(lib, String(q.run ?? ''), standing(), using()).map(p => p.key).join(','); return keys ? list(lib, { keys }, standing(), using(), { by: 'none' }) : { rows: [] } },
  '/api/songs': q => tunes(here(), q),
  '/api/past': () => { const lib = here(), n = new Map(lib.sources.map(s => [s.id, s.parts.length])); return past(lib.sources, coming(line()).map(called)).map(x => n.get(x.id) ? { ...x, n: n.get(x.id) } : x) },
  // All of it at once, for whoever wants to count or read it.
  '/api/shelf': () => { const st = standing(), lib = here(), s = shelf(lib, st); return { sets: s.sets, feels: s.feels, sources: s.sources, groups: groups(s.sources, st), past: past(s.sources, coming(line()).map(called)), stays: Object.fromEntries(st.stays), ...desk(lib) } },
  '/api/reel': () => reels(),
  '/api/tags': q => tags(q.of),
  '/api/said': q => said({ ...only(q), q: q.q, from: q.from }),
  '/api/share': q => shared(q.of ?? ''),
  '/api/cut': q => readCut('?' + new URLSearchParams(q)) ?? {},
  '/api/find': async q => { const l = listId(q.q ?? ''), id = videoId(q.q ?? ''); return l && !id ? playlist(l, 200) : search(q.q ?? '', 12) },
  '/api/singerless': async q => { const v = await look(q.id, { kind: 'song' }); return singerless(q.by || v.by, q.title || v.title, v.dur) },
};
export const POST = {
  '/api/mine': v => mark(['go', 'pin', 'unpin'].includes(v?.do) ? { do: v.do, what: address(back(v.what)) } : v) ?? {},
  '/api/collect': v => collect(v),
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
// place: the part of the library it is about, as an address says it. Claude looks at that part then, and at nothing else.
const back = a => only(Object.fromEntries(new URLSearchParams(String(a ?? '').slice(0, 1500))));
function ask(text, { src, key, waiting, place }) {
  if (!text && !waiting) throw new Trouble('Write down what you are looking for.'); const it = !waiting && (src || key) ? about({ key, src }, here()) : null, part = !waiting && !it ? address(back(place)) : '', v = it?.title ? it : src && known(src), id = Date.now().toString(36); if (!waiting) mark({ do: 'ask', id, text, ...(it?.src ? { src: it.src } : {}), ...(it?.key ? { key: it.key } : {}), ...(part ? { place: part } : {}) });
  const words = `Recomposer: ${waiting ? 'Do what I asked for there.' : text}${v ? `\n\nThis is about ${it?.key ? `[${it.key}] ` : ''}“${v.title}” by ${v.who ?? v.by}, https://youtu.be/${it?.src ?? src}${it?.at ? `?t=${it.at}` : ''}` : part ? `\n\nThis is about one part of my library, ${nameOf(here(), back(part))}. Look at that part only: library with place "${part}".` : ''}\n\nUse ${hosted() ? 'the Recomposer connector' : 'the Recomposer skill and its tools'}. Save what you find, call done, then tell me in one line.`, seen = guest.get(); return { id, text: words, link: hosted() ? `https://claude.ai/new?q=${encodeURIComponent(words)}` : `claude://${/claude-ai/.test(seen) ? 'claude.ai/new' : /agent|cowork/.test(seen) ? 'cowork/new' : 'code/new'}?q=${encodeURIComponent(words)}` };
}

// Which video and which second a picture is of. The names are the ones the player and the library ask for.
// Which second of which video a picture shows, and what is known about that video. The wall asks for hundreds of them at once.
export function pictured(name) { const { all } = here(), [id, second] = scene(here(), name) ?? (name.match(/^at-([\w-]{11})-(\d+)$/) ?? []).slice(1); return [id, second, all.videos[id], all.media[id]] }
