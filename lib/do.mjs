// Everything that can be done with a library, each thing once. A page reaches it as /api/<name>, and Claude's tools call the very same functions (test/hands.test.mjs
// makes sure of that). So whatever Claude does somebody can do by hand, both go through the same checks, and what one of them made the other can change.
import { about as known_ } from './about.mjs';
import { collect } from './collect.mjs';
import { addFile, fromHit, keepEdit, turnEdit } from './edit.mjs';
import { hosted } from './folder.mjs';
import { here, partsOf } from './here.mjs';
import { dropAll, drop, keepHit, keepSong, nudge, part, restore, trim } from './keep.mjs';
import { about, only } from './library.mjs';
import { back as unclear, clear, coming, finish, join, line, name as called, next, opened, pause, when } from './line.mjs';
import { opened as history, remember, takeout } from './past.mjs';
import { address, nameOf } from './places.mjs';
import { readCut } from './set.mjs';
import { category, heading } from './sort.mjs';
import { guest, kindOf, known, look, mark, standing } from './store.mjs';
import { found, Trouble, videoId } from './youtube.mjs';

// A part of the library, as an address says it
export const back = a => only(Object.fromEntries(new URLSearchParams(String(a ?? '').slice(0, 1500))));
// What stands in line, in the words the page needs.
const title = x => { const id = videoId(x.link ?? ''); return x.title ?? x.name ?? (id && (known(id) ?? here().far.find(s => s.id === id))?.title) ?? called(x) };
export function queue() { const l = line(), all = coming(l); return { songs: all.filter(x => x.do === 'song').length, talks: all.filter(x => x.do !== 'song').length, cuts: all.reduce((n, x) => n + (x.hits?.length ?? 0), 0), paused: !!l.paused, next: all.length ? title(next({ ...l, wait: all })) : '', all: all.map(called), until: when(l), bad: l.bad.map(b => ({ do: b.do, name: called(b), why: b.why, link: b.link })) } }
const MANY = 200, own = () => { if (hosted()) throw new Trouble('This works in the app on your computer.') };

export const DO = {
  // ---------- cuts ----------
  // One cut of a talk (hit) or one song with the places it lands on (song), new or changed. On the website a line is marked by ear. The words are on their
  // computer, so it is asked to fit the line to them. part: a few seconds of either, just as they went round in the player.
  keep: async v => { if (v.part) { const { kept, ...did } = await part(v.part); if (kept) finish(kept); return did } const k = v.song ? await keepSong(v.song) : await keepHit(v.hit ?? {}); if (!v.hit?.like) finish(k); return k },
  // One (key), or many at once (keys). What it gives back goes into restore.
  drop: v => { if (!Array.isArray(v.keys)) return drop(String(v.key)); if (v.keys.length > MANY) throw new Trouble(`That is ${v.keys.length} at once. Take out ${MANY} at a time.`); return dropAll(v.keys.map(String)) },
  restore: v => restore(v),
  // The beginning and the end of one, moved by ear in the player
  trim: v => trim(v),
  nudge: v => nudge(String(v.key), +v.n || 0, Math.max(-5, Math.min(5, +v.by || 0))),
  // ---------- what belongs together ----------
  category: v => category(v),
  heading: v => heading(v),
  collect: v => collect(v),
  // ---------- edits ----------
  edit: v => keepEdit(v),
  turn: v => turnEdit(String(v.key), v),
  fromhit: v => fromHit(String(v.key), v.on),
  file: v => { own(); return addFile(v) },
  // ---------- what comes in ----------
  add: async v => { const id = await found(v.link); const got = await look(id, { kind: v.kind, fresh: v.fresh }); mark({ do: 'add', what: id, kind: kindOf(got) }); opened(v.link); const t = String(v.link).match(/[?&#](?:t|start)=(?:(\d+)h)?(?:(\d+)m)?(\d+)?s?/); return { id, kind: kindOf(got), cut: readCut(v.link)?.pieces, at: t ? (+t[1] || 0)*3600 + (+t[2] || 0)*60 + (+t[3] || 0) : 0 } },
  // What is put in line comes in by itself. pause keeps all of it and leaves YouTube alone until go. stop takes it out, and back puts that in again. seen takes out what did not work.
  line: v => {
    if (v.do === 'stop' || v.do === 'seen') return { out: clear(v.do === 'stop' ? 'wait' : 'bad') };
    if (v.do === 'back') unclear(v.things); else if (v.do !== 'pause' && v.do !== 'go') join((v.things ?? []).filter(x => ['song', 'look'].includes(x?.do) && x.link)); pause(v.do === 'pause'); return queue() },
  about: v => known_(v),
  past: v => { if (v.file) { own(); return { ...history(v.file), text: takeout(v.file) } } const p = remember(v); return { songs: p.songs.length, talks: p.talks.length } },
  // ---------- what somebody did, and what they want from Claude ----------
  mine: v => mark(['go', 'pin', 'unpin'].includes(v?.do) ? { do: v.do, what: address(back(v.what)) } : v) ?? {},
  ask: v => ask(v.waiting ? '' : String(v.text ?? '').trim().slice(0, 2000), v),
  // A wish is done, or taken back. said and keys are what came of it.
  asked: ({ id, said, keys, by }) => { if (!standing().asks.some(a => a.id === id)) throw new Trouble('There is no open request with this id.'); const lib = here(), real = [...new Set((keys ?? []).flatMap(k => partsOf(lib, String(k)).map(p => p.key)))], text = String(said ?? '').trim().slice(0, 300); return mark({ do: 'asked', id, ...(by ? { by } : {}), ...(text ? { said: text } : {}), ...(real.length ? { keys: real.slice(0, 40) } : {}) }) },
};
// What you want Claude to do, in general, about a talk or about one cut. It is kept until Claude has done it, and the link opens Claude with the words
// already there. waiting: no new wish, only the ones that are open already.
// place: the part of the library it is about, as an address says it. Claude looks at that part then, and at nothing else.
function ask(text, { src, key, waiting, place }) {
  if (!text && !waiting) throw new Trouble('Write down what you are looking for.'); const it = !waiting && (src || key) ? about({ key, src }, here()) : null, part = !waiting && !it ? address(back(place)) : '', v = it?.title ? it : src && known(src), id = Date.now().toString(36); if (!waiting) mark({ do: 'ask', id, text, ...(it?.src ? { src: it.src } : {}), ...(it?.key ? { key: it.key } : {}), ...(part ? { place: part } : {}) });
  const words = `Recomposer: ${waiting ? 'Do what I asked for there.' : text}${v ? `\n\nThis is about ${it?.key ? `[${it.key}] ` : ''}“${v.title}” by ${v.who ?? v.by}, https://youtu.be/${it?.src ?? src}${it?.at ? `?t=${it.at}` : ''}` : part ? `\n\nThis is about one part of my library, ${nameOf(here(), back(part))}. Look at that part only: library with place "${part}".` : ''}\n\nUse ${hosted() ? 'the Recomposer connector' : 'the Recomposer skill and its tools'}. Save what you find, call done, then tell me in one line.`, seen = guest.get(); return { id, text: words, link: hosted() ? `https://claude.ai/new?q=${encodeURIComponent(words)}` : `claude://${/claude-ai/.test(seen) ? 'claude.ai/new' : /agent|cowork/.test(seen) ? 'cowork/new' : 'code/new'}?q=${encodeURIComponent(words)}` };
}
