// Putting something into your set, from the page or from Claude: the same checks either way.
import { hosted } from './folder.mjs';
import { exact, first, fit } from './words.mjs';
import { landings } from './hits.mjs';
import { LONG, SHORT, tag } from './set.mjs';
import { change, known, least, look, mark, sets, standing } from './store.mjs';
import { Rest } from './net.mjs';
import { embeds, found, plain, search, videoId, Trouble } from './youtube.mjs';
import { FEELS } from './library.mjs';
import { ahead, named } from './sung.mjs';
import { follow as along, instead } from './collect.mjs';
import { here } from './here.mjs';

export const taken = set => new Set([...set.voices.map(o => o.key), ...Object.keys(set.songs), ...set.edits.map(e => e.key)]);
// Which files of your own set a change can touch: the talks that something in it is cut from. A name that is there already says it.
const talksOf = f => [...new Set((sets().find(s => s.name === 'mine')?.voices ?? []).filter(f).map(v => (v.cuts.find(c => c.hit) ?? v.cuts[0]).src))], called_ = k => talksOf(v => v.key === k), over_ = k => talksOf(v => v.on.some(o => o.song === k));
export const slug = (text, taken) => { const base = (text.toLowerCase().normalize('NFKD').replace(/['’`\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim().split(' ').filter(w => !['the', 'a', 'an', 'of', 'to', 'is', 'it', 'and', 'i', 'you'].includes(w)).slice(0, 2).join('') || 'hit').slice(0, 18); let k = base; for (let n = 2; taken.has(k); n++) k = base + n; return k };
export const line = t => String(t ?? '').replace(/[\r\n|]+/g, ' ').trim(), feeling = f => { f = line(f).toLowerCase(); if (!f) return ''; if (!/^[a-z]{3,16}$/.test(f)) throw new Trouble(`A feeling is one word, like ${FEELS.join(', ')}.`); return f };
// Your first set, or one with a name of its own, like "To explore". What is in there is called to-explore/key.
export const into = t => { t = line(t); if (!t || /^(mine|yours)$/i.test(t)) return ['mine']; return [t.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'set-' + [...t].reduce((h, c) => (h*31 + c.codePointAt(0)) % 1e6, 7), t] };
export const whose = key => { const i = String(key ?? '').indexOf('/'); return i < 0 ? ['mine', key] : [key.slice(0, i), key.slice(i + 1)] }, full = (name, key) => name === 'mine' ? key : `${name}/${key}`;
// What the player and the library need to know about a video, written into the set so that it can be passed on.
export function note(set, v) { set.videos[v.id] = { id: v.id, dur: v.dur, heat: v.heat, by: line(v.by), title: line(v.title), previews: v.previews ?? undefined }; set.media[v.id] = { ...set.media[v.id], lkfs: v.loud ?? -16, bars: v.bars ?? [0, 0], ...(v.notice ? { notice: v.notice } : {}) } }

// The categories it is saved with are the ones it is in, whatever was put in or taken out before.
const settle = (key, tags) => { for (const [t, on] of standing().tags.get(key) ?? []) if (on !== tags.includes(t)) mark({ do: on ? 'untag' : 'tag', what: key, tag: t }) }, tidy = tags => [...new Set(tags.map(tag).filter(Boolean))];

const called = v => { const h = v.cuts?.find(c => c.hit); return h ? first(known(h.src)?.words?.lines ?? [], h.a, h.b) : '' };
// Lines from before that rule, when their computer is connected to an account
export const entitle = () => { if (sets().find(s => s.name === 'mine')?.voices.some(v => !v.title && called(v))) change(set => { for (const v of set.voices) v.title ||= called(v) || undefined }) };
// hit: { link, title, feel, who, pieces: [{ from, to, at, hit }] or [{ a, b, hit }], need, tags, set, key, like }
// ear: it was marked while YouTube held the words back, so nobody asks for them now. need is what somebody has to know first. like is a hit in another set that this one is taken from.
export async function keepHit(x) {
  const id = videoId(x.link ?? x.src ?? ''); if (!id) throw new Trouble('Which video is it from? Give its YouTube link.');
  const timed = !!x.pieces?.length && x.pieces.every(p => 'a' in p), v = (x.ear && timed && !known(id) && await least(id, x.length)) || await look(id, { kind: 'talk', length: x.length, graph: x.graph, bare: timed }), lines = v.words?.lines ?? [], cuts = (x.pieces ?? []).map(p => 'a' in p ? { src: id, a: +p.a, b: +p.b, hit: !!p.hit } : { src: id, ...exact(lines, p), hit: !!p.hit });
  if (cuts.filter(c => c.hit).length !== 1) throw new Trouble('One piece, and only one, has to be the hit.');
  for (const c of cuts) if (!(c.a >= 0 && c.a < c.b && c.b <= v.dur + 1)) throw new Trouble(`${c.a}-${c.b} is not inside the video.`);
  const hit = cuts.find(c => c.hit), long = cuts.reduce((n, c) => n + c.b - c.a, 0); if (hit.b - hit.a > LONG.hit) throw new Trouble(`The hit runs ${Math.round(hit.b - hit.a)} seconds. Keep it under ${LONG.hit}, best under 15, and let the rest build up to it.`); if (long > LONG.talk) throw new Trouble(`All together it runs ${Math.round(long)} seconds. Stay under ${LONG.talk}: leave out the detours, or make two of it.`);
  if (v.embeds === false) throw new Trouble('The owner of this video does not let it play outside YouTube.');
  const [name, title] = x.key ? whose(x.key) : into(x.set), was = x.key && whose(x.key)[1], [from, k] = whose(x.like), like = x.like && sets().find(s => s.name === from)?.voices.find(o => o.key === k);
  const kept = change(set => {
    const old = set.voices.findIndex(o => o.key === was), key = old < 0 ? slug(x.title || x.who || 'hit', taken(set)) : was;
    const base = old < 0 ? like ?? {} : set.voices[old], on = old < 0 ? [] : base.on, tags = x.tags ? tidy(x.tags) : base.tags, voice = { key, feel: feeling(x.feel) || base.feel || 'alive', who: line(x.who) || base.who || line(v.by), title: x.title === undefined ? base.title : line(x.title), need: x.need === undefined ? base.need : line(x.need), tags, cuts, on }; if (!voice.title || (old >= 0 && voice.title === called(base))) voice.title = called(voice); for (const k of ['see', 'show', 'crop', 'notes']) if (old >= 0 && base[k]) voice[k] = base[k]; for (const k of ['title', 'need', 'tags']) if (!voice[k]?.length) delete voice[k];
    if (old < 0) set.voices.push(voice); else set.voices[old] = voice; note(set, v); return { ...voice, key: full(name, key), seconds: Math.round(long) } }, name, title, [id, ...called_(was)]);
  if (x.tags) settle(kept.key, kept.tags ?? []); return kept;
}

const free = t => /instrumental|karaoke|without vocals?|no vocals?|backing track/i.test(t);
// How far a video is from the song without its singer, or null when it is another song. Many songs share a name, so the artist has to be in it, or at
// least nobody else. The artist's own goes first. Covers, other arrangements and versions that leave a part of the singing in go last.
const word = t => t.toLowerCase().normalize('NFKD').replace(/\p{M}/gu, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim(), changed = /cover|remix|slowed|reverb|sped|nightcore|8d|piano|guitar|lofi|type beat|tutorial|remake|remade|violin|cello|\bsax|flute|\bharp|music box|orchest|acoustic|\blive\b/i;
export function apart(v, by, title, dur) {
  const name = word(title).split(' ').slice(0, 3).join(' '), who = word(by).split(' ').filter(w => w.length > 1 && !['the', 'and', 'feat', 'ft', 'of'].includes(w)), all = word(`${v.title} ${v.by}`), known = all.split(' ').some(w => who.includes(w)) || all.replace(/ /g, '').includes(word(by).replace(/ /g, '')), [left, ...rest] = v.title.split(/\s*[-–—:|]\s+/);
  if (!free(v.title) || !word(v.title).includes(name) || !(v.dur > 60) || (!known && rest.length && !word(left).includes(name) && !free(left))) return null;
  return (changed.test(v.title) && !changed.test(title) ? 6 : 0) + (known ? 0 : 2.5) - (word(v.by ?? '').replace(/ /g, '').startsWith(word(by).replace(/ /g, '')) ? 1.5 : 0) + (/\b(male|female|his|her)\b.*\b(part|vocals?|version)\b/i.test(v.title) ? 5 : /\bhooks?\b|(with|w\/)\s*(the )?(backing |background )?vocals?|vocals backing/i.test(v.title) ? 1.5 : 0) + (/karaoke/i.test(v.title) ? 1.5 : 0) + Math.min(5, Math.abs(dur ? v.dur - dur : 0)/8) - Math.log10(1 + (v.views ?? 0))*.35;
}
export const singerless = async (by, title, dur) => (await search(`${by} ${title} instrumental`, 14)).map(v => ({ ...v, off: dur ? v.dur - dur : 0, rank: apart(v, by, title, dur) })).filter(v => v.rank !== null).sort((a, b) => a.rank - b.rank).slice(0, 5);
// Voices land on a cut of a song by its number, and what hit somebody is kept with that number too. When one is taken out or comes in between, all of that
// moves along. A cut that has no number yet is the one that was nearly there before. The answer: where each old one went, -1 for the ones that are gone.
function follow(song, lands, only) {
  const from = (now, old, first) => now.some(l => 'was' in l) ? now.map(l => l.was) : now.map((l, i) => { if (now.length === old.length) return first + i; const off = old.map(o => Math.abs(o.a - l.a)), k = off.indexOf(Math.min(...off)); return off[k] < 6 ? first + k : null });
  const n = song.lands.length, own = song.only ?? [], came = [...from(lands, song.lands, 0), ...only ? from(only, own, n) : own.map((_, i) => n + i)]; return [...song.lands, ...own].map((_, i) => came.indexOf(i));
}
function renumber(key, to) {
  const { hits, tags } = standing(), own = key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), gone = [], come = [];
  for (const [what, { from, to: till, when }] of hits) { const m = what.match(new RegExp(`^(.*) > ${own}(?:~(\\d+))? (\\d+)$`)); if (!m) continue; const i = +(m[2] ?? m[3]) - 1, j = to[i] ?? i; if (j === i) continue; gone.push({ do: 'unhit', what }); if (j >= 0) come.push({ do: 'hit', what: `${m[1]} > ${m[2] ? `${key}~${j + 1} ${m[3]}` : `${key} ${j + 1}`}`, from, to: till, when }) }
  for (const [i, j] of to.entries()) if (i !== j) for (const [tag, on] of tags.get(`${key}~${i + 1}`) ?? []) if (on) { gone.push({ do: 'untag', what: `${key}~${i + 1}`, tag }); if (j >= 0) come.push({ do: 'tag', what: `${key}~${j + 1}`, tag }) }
  for (const m of [...gone, ...come]) mark(m); along(key, to);
}
// song: { link (or its title with the artist), by, title, feels, tags, lands: [{ a, b }], bed, set, key }. Without lands it keeps the ones it has, and
// for a new song the graph and the words choose them.
export async function keepSong(x) {
  const id = await found(x.link ?? x.src ?? '');
  // Free music comes with the words its maker asks for. Nobody sings in it, so it lies under a voice as it is. Words you wrote yourself you can take away again,
  // and those that came with a song from another set stay with it.
  const from = sets().flatMap(s => Object.values(s.songs).filter(x => x.src === id && x.key[0] !== '+').map(x => [s.name, x])), had = from.map(x => x[1]), like = had[0], credit = String(x.credit ?? '').replace(/\s+/g, ' ').trim().slice(0, 700) || from.find(([set, s]) => s.credit && (x.credit === undefined || set !== 'mine'))?.[1].credit; if (credit && x.bed === undefined) x = { ...x, bed: '' };
  let v = await look(id, { kind: 'song', length: x.length, graph: x.graph }); if (v.embeds === false) throw new Trouble('The owner of this video does not let it play outside YouTube. Look for another upload of the song.');
  const name = named(v), by = line(x.by) || like?.by || name.by, title = line(x.title) || like?.title || name.title; let lands = (x.lands ?? []).map(l => ({ a: +l.a, b: +l.b, bed: l.bed ?? null }));
  const [name2, shown] = x.key ? whose(x.key) : into(x.set), was = x.key && whose(x.key)[1], there = Object.values(sets().find(s => s.name === name2)?.songs ?? {}).find(s => s.key === was || (s.src === id && s.key[0] !== '+')); 
  if (there?.src === id) { if (x.bed === undefined && there.bed) x = { ...x, bed: there.bed }; if (!x.lands?.length && !x.only?.length) lands = there.lands.map(l => ({ ...l, bed: x.bed === there.bed ? l.bed ?? null : null })) }
  const guessed = !lands.length && !x.only?.length && !there?.only?.length, guess = () => landings(v, v.sung, 2).map(l => ({ a: l.a, b: l.b, bed: null })); if (guessed) lands = guess();
  // Nobody had timed its lines when it was looked at, or its title was misread. With the names that came with it, or an hour later, that is asked once more.
  if (guessed && !lands.length && !v.sung && !hosted() && (x.by || x.title || Date.now() - Date.parse(v.got) > 36e5)) { v = await look(id, { kind: 'song', fresh: true, name: { by, title } }); lands = guess() }
  if (guessed && !lands.length) throw new Trouble('No replay graph on YouTube, and nobody has written down when the lines are sung. Say which second it lands on.');
  for (const l of [...lands, ...x.only ?? []]) { if (!(l.b > l.a)) l.b = +Math.min(l.a + 26, Math.max(v.dur - .5, l.a + 7)).toFixed(2); if (l.b - l.a < SHORT - .01) throw new Trouble(`${l.a}-${l.b} is too short. It comes round again and again, so it needs at least ${SHORT} seconds.`); if (!(l.a >= 0 && l.b <= v.dur + 1)) throw new Trouble(`${l.a}-${l.b} is not inside the song.`) }
  // The website cannot search. A song keeps the version it has there, and a new one gets its own later, from the app on their computer.
  let bed = null; if (hosted() && x.bed === undefined) x = { ...x, bed: sets().flatMap(s => Object.values(s.songs)).find(s => s.src === id && s.bed)?.bed ?? '' };
  // Most music on YouTube is as loud as YouTube lets it be, so -14 it is, unless this one was measured before.
  // The film of a song often has some seconds more than the record, in front, at the end or both. A version that can be lined up with the film goes before one that cannot.
  if (x.bed === undefined) { const some = await Promise.all((await singerless(by, title, v.dur)).filter(c => Math.abs(c.off) <= 45).map(async c => ({ ...c, front: await ahead(v, { by, title }, c.dur) }))), rank = c => c.rank + (c.front === null ? 2.5 : 0); for (const c of some.sort((a, b) => rank(a) - rank(b))) if (await embeds(c.id)) { bed = { ...c, loud: sets().map(s => s.media[c.id]?.lkfs).find(x => x != null) ?? -14 }; break } }
  else if (x.bed) { const b = videoId(x.bed); if (!b) throw new Trouble('The version without the singer needs a YouTube link.'); const from = sets().find(s => (hosted() || s.videos[b]?.dur) && Object.values(s.songs).some(k => k.bed === b));      // one that is in use already is not asked for again, so a change can be kept at any time
    bed = from ? { id: b, ...from.videos[b], loud: from.media[b]?.lkfs ?? -14, bars: from.media[b]?.bars, notice: from.media[b]?.notice } : await plain(b).then(p => p.embeds ? p : null, e => { if (e instanceof Rest) throw e; return null }); if (!bed) throw new Trouble('The version without the singer does not play outside YouTube. Take another one.') }
  // Once one landing is lined up with it, by ear or by measure, the others follow.
  const before = sets().flatMap(s => Object.values(s.songs)).filter(s => s.src === id && s.bed === bed?.id).flatMap(s => [...s.lands, ...s.only ?? []]), on = [...lands, ...before].find(l => l.bed > 0);
  const front = !bed ? 0 : on ? on.a - on.bed : bed.front ?? await ahead(v, { by, title }, bed.dur) ?? 0, beside = a => Math.max(0, +(a - front).toFixed(2)); if (bed) for (const l of lands) l.bed ??= beside(l.a);
  let to = null; const kept = change(set => {
    const known = Object.values(set.songs).find(s => s.key === was || (s.src === id && s.key[0] !== '+')), key = known?.key ?? slug(title, taken(set));
    const feels = (x.feels?.length ? x.feels : known?.feels ?? []).map(feeling).filter(Boolean), song = { ...known, key, src: id, by, title, feels, lands, only: (x.only?.map(l => ({ a: +l.a, b: +l.b, bed: null })) ?? known?.only ?? []).map(l => bed && known?.bed !== bed.id ? { ...l, bed: beside(l.a) } : l), bed: bed?.id ?? (x.bed === undefined ? known?.bed : undefined), credit, yours: true }; if (x.tags) song.tags = tidy(x.tags).filter(t => !feels.includes(t)); if (!song.tags?.length) delete song.tags; if (!song.credit) delete song.credit; if (!song.bed) delete song.bed; if (!feels.length) delete song.feels;
    if (known?.src === id && x.lands?.length) { to = follow(known, x.lands, x.only); for (const v of [...set.voices, ...set.edits]) if (v.on.some(o => o.song === key)) v.on = v.on.map(o => o.song === key ? { ...o, land: to[o.land] >= 0 && to[o.land] < lands.length ? to[o.land] : 0 } : o).filter((o, i, all) => all.findIndex(p => p.song === o.song && p.land === o.land) === i) }
    set.songs[key] = song; note(set, v); if (bed) note(set, bed); return { ...song, key: full(name2, key), guessed } }, name2, shown, over_(was ?? there?.key));
  if (to?.some((j, i) => j !== i)) renumber(kept.key, to); return kept;
}

// A song that was saved on the website gets its version without the singer.
export async function bedded(key) { const [name, k] = whose(key), s = sets().find(s => s.name === name)?.songs[k]; if (s && !s.bed) await keepSong({ src: s.src, key, by: s.by, title: s.title, lands: s.lands, only: s.only }) }

// A set written by hand knows its videos by their names only. This asks YouTube for the rest: titles, replay graphs, levels, previews.
export async function complete(tell = () => {}) {
  const set = sets().find(s => s.name === 'mine'); if (!set) return 0; const songs = Object.values(set.songs).filter(s => s.key[0] !== '+'), talks = [...new Set([...set.voices, ...set.edits].flatMap(v => v.cuts.map(c => c.src)))].filter(id => id[0] !== '@'), got = [];
  const want = [...songs.map(s => [s.src, 'song']), ...talks.map(id => [id, 'talk']), ...songs.filter(s => s.bed).map(s => [s.bed, null])].filter(([id, kind]) => kind ? !set.videos[id]?.title || !set.videos[id]?.previews : !set.media[id]);
  await Promise.all(want.map(async ([id, kind]) => { try { got.push(kind ? await look(id, { kind }) : await plain(id)); tell(got.length, want.length) } catch (e) { console.error(`${id}: ${e.message}`) } }));
  if (got.length) change(set => { for (const v of got) { const measured = set.media[v.id]; note(set, v); if (measured?.lkfs !== undefined) set.media[v.id] = { ...set.media[v.id], ...measured } } }); return got.length;
}

// A line that was marked by ear gets the edges its words have.
export function snug(key, v) {
  const [name, k] = whose(key), lines = v.words?.lines; if (!lines?.length || !sets().find(s => s.name === name)?.voices.some(o => o.key === k)) return;
  change(set => { const o = set.voices.find(o => o.key === k), was = o.cuts.map(c => ({ ...c })); for (const c of o.cuts) if (c.src === v.id) Object.assign(c, fit(lines, c.a, c.b)); o.cuts.forEach((c, i) => { const p = o.cuts[i - 1]; if (p && p.src === c.src && Math.abs(was[i - 1].b - was[i].a) < .05) p.b = Math.min(p.b, c.a) }); if (o.cuts.some(c => !(c.b > c.a))) o.cuts = was; o.title ||= called(o) || undefined; note(set, v) }, name, name, [v.id, ...called_(k)]) }

// Taken out of a set, one or many at once. What is given back can be put in again: laid says which voices came in over a song, and over what else.
const outOf = (set, name, k) => {
  const i = set.voices.findIndex(v => v.key === k); if (i >= 0) return { set: name, voice: set.voices.splice(i, 1)[0] };
  const e = set.edits.findIndex(v => v.key === k); if (e >= 0) return { set: name, edit: set.edits.splice(e, 1)[0] };
  const song = set.songs[k]; if (!song) throw new Trouble(`There is nothing called ${k} in ${name === 'mine' ? 'your set' : name}.`); const over = [...set.voices, ...set.edits].filter(v => v.on.some(o => o.song === k)), laid = over.map(v => ({ key: v.key, on: v.on })); delete set.songs[k]; for (const v of over) v.on = v.on.filter(o => o.song !== k); return { set: name, song, on: over.map(v => v.key), laid } };
const bySet = (all, of) => { const m = new Map(); for (const x of all) { const name = of(x); m.has(name) ? m.get(name).push(x) : m.set(name, [x]) } return m };
export function dropAll(keys) {
  const all = [], lost = []; for (const [name, some] of bySet([...new Set(keys)], k => whose(k)[0])) { const own = some.map(k => whose(k)[1]), not = (k, e) => { if (!(e instanceof Trouble)) throw e; lost.push({ key: k, why: e.message }) };
    try { change(set => { for (const [i, k] of own.entries()) try { all.push(outOf(set, name, k)) } catch (e) { not(some[i], e) } }, name, name, own.flatMap(k => [...called_(k), ...over_(k)])) } catch (e) { for (const k of some) not(k, e) } } return { all, lost } }
export function drop(key) { const { all: [gone], lost: [no] } = dropAll([key]); if (!gone) throw new Trouble(no.why); return gone }
export function restore(x) {
  const all = x.all ?? [x]; for (const [name, some] of bySet(all, x => into(x.set)[0])) change(set => { for (const { voice, edit, song, laid } of some) {
    if (voice && !set.voices.some(v => v.key === voice.key)) set.voices.push(voice); if (edit && !set.edits.some(e => e.key === edit.key)) set.edits.push(edit);
    if (song && !set.songs[song.key]) { set.songs[song.key] = song; for (const { key, on } of laid ?? []) { const v = [...set.voices, ...set.edits].find(v => v.key === key); if (v && on.every(o => o.song.includes('/') || set.songs[o.song]?.lands[o.land])) v.on = on } } } },
    name, name, some.flatMap(x => [...x.voice ? [(x.voice.cuts.find(c => c.hit) ?? x.voice.cuts[0]).src] : [], ...(x.laid ?? []).flatMap(l => called_(l.key))])); return x }
// Where one cut begins, where its hit begins and where that ends, moved by ear while it plays. pieces: all of a line from a talk, or the one of a place in a song
// (key~2). title: another name for a line. Everything else stays as it is. One that came with the app is their own from then on, and stands where the other one
// stood in their collections and under their heart.
const named_ = key => { const [, base = String(key ?? ''), n] = String(key ?? '').match(/^(.+)~(\d+)$/) ?? [], [name, k] = whose(base); return { base, n: +n || 0, name, k, set: sets().find(s => s.name === name) } };
// What stood under the name of one that came with the app stands under the name of their own from then on.
const theirs = (from, to) => { instead(from, to); for (const [what, h] of standing().hits) { const now = what.startsWith(`${from} > `) ? to + what.slice(from.length) : what === ` > ${from} 1` ? ` > ${to} 1` : null; if (now) { mark({ do: 'unhit', what }); mark({ do: 'hit', what: now, from: h.from, to: h.to, when: h.when }) } } };
// A song that came with the app as their own, with every place in it. When they have it already it is that one. was: the name that is gone.
function adopt({ base, k, set }) {
  const s = set.songs[k], old = Object.values(sets().find(x => x.name === 'mine')?.songs ?? {}).find(x => x.src === s.src && x.key[0] !== '+'); if (old) return { to: old.key }; const { film, notes, ...rest } = s, places = [...s.lands, ...s.only ?? []], feels = here().all.songs[base]?.feels;
  const key = change(own => { const key = slug(s.title, taken(own)); own.songs[key] = { ...structuredClone(rest), key, ...(feels?.length ? { feels: [...feels] } : {}), yours: true }; for (const id of [s.src, s.bed]) if (id) { if (set.videos[id]) own.videos[id] ??= { ...set.videos[id] }; if (set.media[id]) own.media[id] ??= { ...set.media[id] } } return key }, 'mine', 'mine', []);
  places.forEach((_, i) => theirs(`${base}~${i + 1}`, `${key}~${i + 1}`)); return { to: key, was: base } }
const round_ = (a, b, dur) => { if (!(b - a >= SHORT - .01)) throw new Trouble(`It comes round again and again, so it needs at least ${SHORT} seconds.`); if (!(a >= 0) || (dur && b > dur + 1)) throw new Trouble('That is outside the song.') };
export async function trim({ key, pieces, title }) {
  const { base, n, name, k, set } = named_(key), song = n && set?.songs[k], places = song ? [...song.lands, ...song.only ?? []] : [], voice = !n && set?.voices.find(v => v.key === k), cut = (pieces ?? []).map(p => ({ a: +(+p.a).toFixed(2), b: +(+p.b).toFixed(2), hit: !!p.hit }));
  if (!(n ? places[n - 1] : voice)) throw new Trouble('This cut is not there any more.');
  if (voice) { const src = (voice.cuts.find(c => c.hit) ?? voice.cuts[0]).src, kept = await keepHit({ src, ...(set.ships ? { like: base } : { key: base }), title: title?.trim() ? title : voice.title, pieces: cut, ear: true, length: set.videos[src]?.dur }); if (set.ships) theirs(base, kept.key); return { key: kept.key, was: key, title: kept.title, cuts: kept.cuts } }
  const [{ a, b } = {}] = cut, dur = set.videos[song.src]?.dur; round_(a, b, dur); const moved = (l, i) => i !== n - 1 ? l : { ...l, a, b, ...(l.bed != null ? { bed: Math.max(0, +(l.bed + a - l.a).toFixed(2)) } : {}) };
  const at = set.ships ? 'mine' : name, { to } = set.ships ? adopt(named_(key)) : { to: k }; change(own => { const s = own.songs[to], m = s.lands.length; if (s.lands.length + (s.only?.length ?? 0) < n) throw new Trouble('This cut is not there any more.'); s.lands = s.lands.map(moved); if (s.only) s.only = s.only.map((l, i) => moved(l, m + i)) }, at, at, []); return { key: `${full(at, to)}~${n}`, was: key, cuts: [{ src: song.src, a, b, hit: true }] } }
// A part of a video, just as it went round in the player, kept as a cut of its own. near is the cut somebody heard it from: it says which song it is, or who speaks there and how that
// feels. In a song it is one more place, and a song that came with the app is their own from then on. In a talk it begins and ends with a word where the words are known, and of a long part the
// last seconds are its hit and what comes before leads up to them. key: one that was kept like this gets other ends. away: this one is taken out again.
const TAIL = 20, shape = (src, a, b) => { const lines = known(src)?.words?.lines, sits = (a, b) => lines?.length ? fit(lines, a, b) : { a, b }, all = sits(a, b); if (all.b - all.a <= LONG.hit) return [{ ...all, hit: true }]; const from = sits(all.b - TAIL, all.b).a; return [{ a: all.a, b: from, hit: false }, { a: from, b: all.b, hit: true }] };
export async function part({ src, a, b, near, key, away, length }) {
  const it = named_(away ?? key ?? near), { k, set, name } = it, gone = () => new Trouble('This cut is not there any more.'); if (!set) throw gone();
  if (away) {
    if (!it.n) { drop(String(away)); return { key: away } } const s = set.songs[k], i = it.n - 1, m = s?.lands.length; if (!s?.only?.[i - m] || set.ships) throw gone(); const all = m + s.only.length;
    change(own => { own.songs[k].only.splice(i - m, 1) }, name, name, []); renumber(it.base, Array.from({ length: all }, (_, j) => j === i ? -1 : j > i ? j - 1 : j)); return { key: away } }
  a = +(+a).toFixed(2); b = +(+b).toFixed(2); if (key) return trim({ key, pieces: it.n ? [{ a, b, hit: true }] : shape((set.voices.find(v => v.key === k)?.cuts ?? []).at(-1)?.src, a, b) });
  if (!it.n) { const v = set.voices.find(v => v.key === k); if (!v) throw gone(); const own = v.cuts.find(c => c.hit) ?? v.cuts[0], from = src ?? own.src, inside = v.cuts.some(c => c.src === from && Math.min(b, c.b) - Math.max(a, c.a) > (b - a)/2), pieces = shape(from, a, b), hit = pieces.at(-1), kept = await keepHit({ src: from, who: v.who, title: first(known(from)?.words?.lines ?? [], hit.a, hit.b) || undefined, feel: v.feel, tags: inside ? v.tags : [], pieces, ear: true, length: length || set.videos[from]?.dur }); return { key: kept.key, kept } }
  const s = set.songs[k]; if (!s) throw gone(); round_(a, b, set.videos[s.src]?.dur); const at = set.ships ? 'mine' : name, { to, was } = set.ships ? adopt(it) : { to: k }, n = change(own => { const s = own.songs[to]; (s.only ??= []).push({ a, b, bed: null }); return s.lands.length + s.only.length }, at, at, []);
  return { key: `${full(at, to)}~${n}`, ...(was ? { was, now: to } : {}) } }
// The landing by ear: earlier or later by a little, and the version without the singer moves along.
export function nudge(key, n, by) { const [name, k] = whose(key); return change(set => { const s = set.songs[k], l = s?.lands[n] ?? s?.only[n - (s?.lands.length ?? 0)]; if (!l) throw new Trouble('That song is not in a set of yours.'); l.a = Math.max(0, +(l.a + by).toFixed(2)); if (l.bed != null) l.bed = Math.max(0, +(l.bed + by).toFixed(2)); return l }, name, name, []) }
