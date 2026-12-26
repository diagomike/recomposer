// Edits: a picture in which somebody changes, a song that opens up on exactly that frame, and one line of text above it.
// What the page shows, and what the page and Claude save. Where everything stands in time is worked out in edits/lay.mjs.
import path from 'node:path';
import { bare, runsOn } from '../edits/lay.mjs';
import { files, make, measure, place } from './film.mjs';
import { hosted } from './folder.mjs';
import { here } from './here.mjs';
import { dress, FEELS } from './library.mjs';
import { into, line, note, slug, taken, whose } from './keep.mjs';
import { join } from './line.mjs';
import { Offline, Rest } from './net.mjs';
import { allOf, SHAPES, tag, TONES } from './set.mjs';
import { change, facts, known, look, sets } from './store.mjs';
import { exact, stream } from './words.mjs';
import { videoId, Trouble } from './youtube.mjs';

const r2 = x => Math.round(x*100)/100, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), everything = () => here().all;
// A song by the name Claude or a person gives it: their own first, then the one that comes with the app.
function song(all, said) {
  const [name, n, by] = String(said).trim().split(/[\s~]+/), key = [name, ...all.sets.map(s => `${s.name}/${name}`)].find(k => all.songs[k]?.lands.length), land = (+n || 1) - 1;
  if (!key || !all.songs[key].lands[land]) throw new Trouble(`There is no song called ${said}. These are there: ${Object.values(all.songs).filter(s => s.lands.length && s.key[0] !== '+').map(s => s.key + (s.lands.length > 1 ? ` (${s.lands.length} landings)` : '')).join(', ')}.`); return { song: key, land, ...(+by ? { by: +by } : {}) } }

// ---------- what the page shows ----------
export function reels() {
  const all = everything(), songs = Object.values(all.songs).filter(s => s.lands.length && s.key[0] !== '+'), used = {}, media = {};
  // A film that lies on their computer plays there and nowhere else.
  const edits = all.edits.filter(e => !hosted() || e.cuts.every(c => c.src[0] !== '@')).map(e => {
    // First what was chosen for it, then what feels the same, then all the others, each at the landing with enough music in front of it.
    const lead = e.cuts.slice(0, e.cuts.findIndex(c => c.hit)).reduce((n, c) => n + c.b - c.a, 0), near = s => (s.feels?.[0] === e.feel ? 3 : s.feels?.includes(e.feel) ? 2 : 0) + (s.set === 'mine' ? .5 : 0), more = songs.filter(s => !e.on.some(o => o.song === s.key)).sort((a, b) => near(b) - near(a)).map(s => ({ song: s.key, land: Math.max(0, s.lands.findIndex(l => l.a >= lead)) }));
    const said = {}, loud = e.cuts.filter(c => c.own === 'loud'); for (const id of new Set(loud.map(c => c.src))) { const l = known(id)?.words?.lines; if (l) said[id] = stream(l).filter(w => loud.some(c => c.src === id && w[1] >= c.a - .1 && w[1] <= c.b + 1)).map(w => [w[3], w[1], w[2]]) }
    for (const c of e.cuts) media[c.src] = all.media[c.src]; return { ...e, chosen: e.on.length, on: [...e.on, ...more], said } });
  for (const s of songs) { used[s.key] = { key: s.key, src: s.src, by: s.by, title: s.title, bed: s.bed, beat: s.beat, lands: s.lands, credit: s.credit, feels: s.feels }; for (const id of [s.src, s.bed]) if (id) media[id] = all.media[id] }
  const at = files(); for (const id of Object.keys(media)) media[id] = { lkfs: media[id]?.lkfs, bars: media[id]?.bars, title: all.videos[id]?.title, by: all.videos[id]?.by, dur: all.videos[id]?.dur, ...(id[0] === '@' ? { size: known(id)?.size, gone: !at.has(id) } : {}) };
  // Yours first, the newest on top.
  return { edits: [...edits.filter(e => e.set === 'mine').reverse(), ...edits.filter(e => e.set !== 'mine')], songs: used, media } }

// ---------- saving ----------
const time = /^\d+(\.\d+)?(:\d+(\.\d+)?){0,2}$/, told = t => { const s = secs(t); return Number.isFinite(s) ? `${Math.floor(s/60)}:${String(Math.floor(s % 60)).padStart(2, '0')}` : `“${t}”` }, secs = t => typeof t === 'number' ? t : String(t).split(':').reduce((s, x) => s*60 + +x, 0), one = (x, of, what) => { x = line(x).toLowerCase(); if (!x) return undefined; if (!of.includes(x)) throw new Trouble(`${what} is one of ${of.join(', ')}.`); return x };
const words = t => line(String(t ?? '').replace(/\|/g, '/')).slice(0, 160), feeling = f => { f = line(f).toLowerCase(); if (f && !/^[a-z]{3,16}$/.test(f)) throw new Trouble(`A feeling is one word, like ${FEELS.join(', ')}.`); return f };
// YouTube keeps the words back for a while now and then. The edit is there without them, and the video stands in line for them.
const later = id => e => { if (!(e instanceof Rest || e instanceof Offline)) throw e; join([{ do: 'look', link: id, kind: 'talk' }]) };
// What is known about a video or a file. A film that was not looked at yet is looked at now. When YouTube does not answer, a video that stands in a set
// already is known well enough for pieces that are given in seconds.
async function about(id, timed) {
  if (id[0] !== '@') return look(id, known(id) ? {} : { kind: 'talk' }).catch(e => { const s = timed ? sets().find(s => s.videos[id]?.title && s.videos[id].previews) : null, m = s?.media[id]; if (!s) throw e; later(id)(e); return { ...s.videos[id], loud: m?.lkfs, bars: m?.bars, notice: m?.notice } }); const at = files().get(id); if (!at) throw new Trouble(`Nothing is called ${id} here. Give the file first, with add_files.`); return known(id) ?? facts(id, await measure(id, at.file)) }

// edit: { key, title, feel, text, then, link, pieces: [{ link, from, to, at, lands, sound, x, y, zoom }], songs, shape, tone, words, strong, colour, tags, set }
// from and to are seconds, or the first and the last words that are said there, with at for about when. Without a to a piece runs nine seconds, or up to the end of
// the clip. One piece lands: the song opens up as it begins.
export async function keepEdit(x) {
  const all = everything(), [name, title] = x.key ? whose(x.key) : into(x.set), was = x.key && whose(x.key)[1], old = was && sets().find(s => s.name === name)?.edits.find(e => e.key === was); if (was && !old) throw new Trouble(`There is no edit called ${x.key}.`);
  const ids = new Map(), idOf = t => { t = String(t ?? x.link ?? '').trim(); const id = /^@[\w-]{1,40}$/.test(t) ? t : videoId(t); if (!id) throw new Trouble(t ? `"${t}" is not a link to a YouTube video, and no file given with add_files.` : 'Say which video each piece comes from.'); ids.set(id, null); return id }, inSeconds = p => [p.from, p.to ?? 0].every(t => typeof t === 'number' || time.test(String(t).trim())), raw = x.pieces?.map(p => ({ ...p, src: idOf(p.link) }));
  await Promise.all([...ids.keys()].map(async id => ids.set(id, await about(id, raw?.filter(p => p.src === id).every(inSeconds))))); let cuts = old?.cuts;
  if (raw) {
    cuts = raw.map(p => { const v = ids.get(p.src), c = inSeconds(p) ? { a: secs(p.from), b: p.to == null ? Math.min((v.dur || Infinity) - .3, secs(p.from) + 9) : secs(p.to) } : exact(v.words?.lines ?? [], { ...p, at: p.at == null ? 0 : secs(p.at) }); if (v.embeds === false) throw new Trouble(`The owner of ${v.title} does not let it play outside YouTube. Look for another upload.`); if (!(c.a >= 0 && c.a < c.b && c.b <= v.dur + 1)) throw new Trouble(`${told(p.from)}${p.to == null ? '' : ' to ' + told(p.to)} is not inside ${v.title}, which runs ${told(v.dur)}.`);
      return { src: p.src, a: r2(c.a), b: r2(c.b), hit: !!p.lands, ...(p.sound && p.sound !== 'off' ? { own: one(p.sound, ['loud', 'low'], 'The sound of a piece') } : {}), ...(p.x == null ? {} : { x: clamp(+p.x, 0, 100) }), ...(p.y == null ? {} : { y: clamp(+p.y, 0, 100) }), ...(p.zoom > 1 ? { z: Math.min(4, r2(+p.zoom)) } : {}) } });
    if (cuts.filter(c => c.hit).length !== 1) throw new Trouble('The song opens up in one piece, and only one. Mark it with lands.'); const long = cuts.reduce((n, c) => n + c.b - c.a, 0); if (long > 170) throw new Trouble(`All together it runs ${Math.round(long)} seconds. Stay under 170, best under 40.`); if (cuts.some(c => c.b - c.a < .2)) throw new Trouble('A piece under a fifth of a second is gone before anybody sees it.') }
  if (!cuts?.length) throw new Trouble('An edit needs pieces.'); const on = x.songs ? x.songs.map(s => song(all, s)) : old?.on ?? [], keep = (k, how) => x[k] === undefined ? old?.[k] : how(x[k]) || undefined;
  const kept = change(set => {
    const key = old ? was : slug(bare(x.title || x.text || 'edit'), taken(set)), e = { key, feel: feeling(x.feel) || old?.feel || 'alive', title: keep('title', line), text: keep('text', words), then: keep('then', words), tags: keep('tags', t => [...new Set(t.map(tag).filter(Boolean))]), cuts, on, shape: keep('shape', s => one(s, SHAPES, 'The shape')), tone: keep('tone', s => one(s, TONES, 'The tone')), words: keep('words', w => w === 'off' || w === false ? 'off' : ''), strong: keep('strong', w => w.map(t => line(t).toLowerCase()).filter(Boolean)), colour: keep('colour', c => /^(#[0-9a-f]{6}|[a-z]{3,20})$/i.test(line(c)) ? line(c) : ''), ...(old?.notes ? { notes: old.notes } : {}) };
    for (const k of Object.keys(e)) if (e[k] === undefined || (Array.isArray(e[k]) && !e[k].length && !['on', 'cuts'].includes(k))) delete e[k]; const i = set.edits.findIndex(o => o.key === key); if (i < 0) set.edits.push(e); else set.edits[i] = e; for (const v of ids.values()) note(set, v); return e }, name, title, []);
  return { ...kept, key: name === 'mine' ? kept.key : `${name}/${kept.key}` } }

// A hit from a talk becomes an edit: what leads up to it and the line itself are heard, and the song opens up on the face that has just said it.
// Its words are fetched when they are not here yet. When YouTube does not hand them over, or takes long, the edit is there without them, and they come later.
// The song is the one that comes right after it in a collection, or one that was chosen for it, or else one that feels like it.
const tunes = key => { const { all, runs } = here(), v = all.voices.find(v => v.key === key), after = runs.flatMap(r => r.steps.flatMap((s, i) => allOf(s).includes(key) ? [r.steps[i + 1]?.key, ...allOf(r.steps[i + 1])] : [])).flatMap(k => { const [, song, n] = String(k).match(/^(.+)~(\d+)$/) ?? []; return all.songs[song]?.lands[n - 1] ? [{ song, land: n - 1 }] : [] }), chosen = [...after, ...v.on]; return (chosen.length ? chosen : dress(all, [v])[0].on).filter((o, i, all) => all.findIndex(p => p.song === o.song) === i) };
export async function fromHit(key, on) {
  const all = everything(), v = all.voices.find(v => v.key === key); if (!v) throw new Trouble('That hit is not in your library.'); const silent = [...new Set(v.cuts.map(c => c.src))].filter(id => !known(id)?.words); if (silent.length) await Promise.race([Promise.all(silent.map(id => look(id).catch(later(id)))).catch(() => {}), new Promise(ok => setTimeout(ok, 9000).unref())]); const last = v.cuts.find(c => c.hit), dur = all.videos[last.src]?.dur ?? Infinity, after = { src: last.src, a: last.b, b: r2(Math.min(dur - .3, last.b + 9)), hit: true };
  if (after.b - after.a < 1) throw new Trouble('The talk ends right after this line, so there is no picture for the song to open up in.');
  return change(set => { const k = slug(bare(v.title || v.who), taken(set)), e = { key: k, feel: v.feel, title: v.title, text: v.title ?? v.who, tags: v.tags, cuts: [...v.cuts.map(c => ({ src: c.src, a: c.a, b: c.b, hit: false, own: 'loud' })), after], on: (on ? [on, ...tunes(key).filter(o => o.song !== on.song)] : tunes(key)).slice(0, 3).map(o => ({ song: o.song, land: o.land })), tone: 'turn' }; if (!e.title) delete e.title; if (!e.tags?.length) delete e.tags;
    set.edits.push(e); for (const id of new Set(e.cuts.map(c => c.src))) { set.videos[id] ??= all.videos[id]; set.media[id] ??= all.media[id] } return e }, 'mine', 'mine', []) }

// Changes from the page, one at a time: { text, then, song: [name, landing], by, start, turn, end, shape, tone, own, words, look: { i, x, y, z } }
export function turnEdit(key, c) {
  const [name, k] = whose(key), all = everything(); return change(set => {
    const e = set.edits.find(e => e.key === k); if (!e) throw new Trouble('That edit is not there any more.'); const first = e.cuts[0], last = e.cuts.at(-1), i = e.cuts.findIndex(c => c.hit), hit = e.cuts[i], before = e.cuts[i - 1], dur = id => set.videos[id]?.dur ?? all.videos[id]?.dur ?? Infinity;
    for (const w of ['text', 'then']) if (w in c) { const t = words(c[w]); if (t) e[w] = t; else delete e[w] }
    if (c.song) { const o = { song: String(c.song[0]), land: +c.song[1] || 0 }; if (!all.songs[o.song]?.lands[o.land]) throw new Trouble('That song is not there.'); const had = e.on.find(x => x.song === o.song && x.land === o.land); e.on = [had ?? o, ...e.on.filter(x => x !== had && !(x.song === o.song && x.land === o.land))].slice(0, 5) }
    if (+c.by) { if (!e.on.length) throw new Trouble('Choose a song first.'); const by = r2((e.on[0].by ?? 0) + +c.by); if (by) e.on[0].by = by; else delete e.on[0].by }
    if (+c.start) first.a = r2(clamp(first.a + +c.start, 0, first.b - .3)); if (+c.end) last.b = r2(clamp(last.b + +c.end, last.a + .5, dur(last.src)));
    if (+c.turn) { if (!runsOn(before, hit)) throw new Trouble('Here the picture changes with a cut, and the song always opens up on it. Move the song instead.'); before.b = hit.a = r2(clamp(hit.a + +c.turn, before.a + .3, hit.b - .5)) }
    if (c.shape) { e.shape = one(c.shape, SHAPES, 'The shape'); if (e.shape === SHAPES[0]) delete e.shape } if (c.tone) { e.tone = one(c.tone, TONES, 'The tone'); if (e.tone === TONES[0]) delete e.tone } if ('words' in c) { if (c.words === 'off') e.words = 'off'; else delete e.words }
    if (c.own) for (const [n, x] of e.cuts.entries()) if (n < Math.max(1, i) || runsOn(e.cuts[n - 1], x)) { if (c.own === 'off') delete x.own; else x.own = one(c.own, ['loud', 'low'], 'The sound') }
    if (c.look && e.cuts[c.look.i]) { const p = e.cuts[c.look.i]; for (const w of ['x', 'y']) if (c.look[w] != null) p[w] = Math.round(clamp(+c.look[w], 0, 100)); if (c.look.z != null) { p.z = r2(clamp(+c.look.z, 1, 4)); if (p.z === 1) delete p.z } }
    return e }, name, name, []) }

// ---------- files ----------
// { name, file, link, from }: a film, a clip or a song on this computer gets a @name, or stands in for a YouTube video that shows the same.
export async function addFile({ name, file, link, from = 0, by }) {
  if (!file) throw new Trouble('Say which file, with its whole path.'); const src = link ? videoId(link) : '@' + line(name || path.basename(String(file)).replace(/\.\w+$/, '')).toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40); if (!src || src === '@') throw new Trouble(link ? 'That is not a link to a YouTube video.' : 'Give the file a name.');
  const v = await measure(src, path.resolve(String(file)), { by: line(by) }); place(src, v.file, +from || 0); if (src[0] === '@') facts(src, v); return { ...v, id: src, from: +from || 0 } }

// ---------- the video file ----------
const jobs = new Map(); export const progress = key => jobs.get(key) ?? null;
export async function film(key) {
  if (jobs.get(key)?.busy) throw new Trouble('It is being made already.'); const all = everything(), e = all.edits.find(e => e.key === key); if (!e) throw new Trouble('That edit is not there any more.'); const job = { busy: true, done: 0 }; jobs.set(key, job);
  try { const on = e.on[0], said = id => { const l = known(id)?.words?.lines; return l && stream(l).map(w => [w[3], w[1], w[2]]) }; return Object.assign(job, { made: await make(e, on && all.songs[on.song], on, { words: said, tell: k => job.done = k }) }).made } catch (e) { job.error = e instanceof Trouble ? e.message : 'The file could not be made. Recomposer wrote down why in the window it was started in.'; throw e } finally { job.busy = false } }
