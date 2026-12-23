// Putting something into your set, from the page or from Claude: the same checks either way.
import { exact } from './words.mjs';
import { landings } from './hits.mjs';
import { change, look, sets } from './store.mjs';
import { search, videoId, Trouble } from './youtube.mjs';
import { FEELS } from './library.mjs';
import { named } from './sung.mjs';

const slug = (text, taken) => { const base = (text.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, ' ').trim().split(' ').filter(w => !['the', 'a', 'an', 'of', 'to', 'is', 'it', 'and', 'i', 'you'].includes(w)).slice(0, 2).join('') || 'hit').slice(0, 18); let k = base; for (let n = 2; taken.has(k); n++) k = base + n; return k };
const line = t => String(t ?? '').replace(/[\r\n|]+/g, ' ').trim(), feeling = f => { f = line(f).toLowerCase(); if (!f) return ''; if (!/^[a-z]{3,16}$/.test(f)) throw new Trouble(`A feeling is one word, like ${FEELS.join(', ')}.`); return f };
// What the player and the library need to know about a video, written into the set so that it can be passed on.
function note(set, v) { set.videos[v.id] = { id: v.id, dur: v.dur, heat: v.heat, by: line(v.by), title: line(v.title), previews: v.previews ?? undefined }; set.media[v.id] = { ...set.media[v.id], lkfs: v.loud ?? -16, bars: v.bars ?? [0, 0], ...(v.notice ? { notice: v.notice } : {}) } }

// hit: { link, title, feel, who, pieces: [{ from, to, at, hit }] or [{ a, b, hit }], songs, need, key }
export async function keepHit(x) {
  const id = videoId(x.link ?? x.src ?? ''); if (!id) throw new Trouble('Which video is it from? Give its YouTube link.');
  const v = await look(id, { kind: 'talk' }), lines = v.words?.lines ?? [], cuts = (x.pieces ?? []).map(p => 'a' in p ? { src: id, a: +p.a, b: +p.b, hit: !!p.hit } : { src: id, ...exact(lines, p), hit: !!p.hit });
  if (cuts.filter(c => c.hit).length !== 1) throw new Trouble('One piece, and only one, has to be the hit.');
  for (const c of cuts) if (!(c.a >= 0 && c.a < c.b && c.b <= v.dur + 1)) throw new Trouble(`${c.a}-${c.b} is not inside the video.`);
  const hit = cuts.find(c => c.hit), long = cuts.reduce((n, c) => n + c.b - c.a, 0); if (hit.b - hit.a > 24) throw new Trouble(`The hit runs ${Math.round(hit.b - hit.a)} seconds. Keep it under 24, best under 10, and let the rest lead up to it.`); if (long > 170) throw new Trouble(`All together it runs ${Math.round(long)} seconds. Stay under 170.`);
  if (v.embeds === false) throw new Trouble('The owner of this video does not let it play outside YouTube.');
  return change(set => {
    const old = set.voices.findIndex(o => o.key === x.key), key = old < 0 ? slug(x.title || x.who || 'hit', new Set([...set.voices.map(o => o.key), ...Object.keys(set.songs)])) : x.key, songs = Object.keys(set.songs);
    const on = (x.songs ?? []).map(s => { const [k, n] = String(s).trim().split(/[\s~]+/); if (!set.songs[k]?.lands[(+n || 1) - 1]) throw new Trouble(`There is no song called ${k} in your set. ${songs.length ? 'Yours are: ' + songs.filter(k => k[0] !== '+').join(', ') + '.' : 'Save the song first, or leave songs out and Recomposer picks.'}`); return { song: k, land: (+n || 1) - 1 } });
    const voice = { ...(old < 0 ? {} : set.voices[old]), key, feel: feeling(x.feel) || 'alive', who: line(x.who) || line(v.by), title: line(x.title), need: line(x.need) || undefined, cuts, on }; if (!voice.title) delete voice.title;
    if (old < 0) set.voices.push(voice); else set.voices[old] = voice; note(set, v); return { ...voice, seconds: Math.round(long) } });
}

const free = t => /instrumental|karaoke|without vocals?|no vocals?|backing track/i.test(t);
// Versions of a song without its singer, best first. Covers and changed versions go last.
export async function singerless(by, title, dur) {
  const word = t => t.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim(), name = word(title), plain = /cover|remix|slowed|reverb|sped|nightcore|8d|piano|guitar|lofi|type beat|tutorial|remake|remade/i;
  return (await search(`${by} ${title} instrumental`, 14)).filter(v => free(v.title) && word(v.title).includes(name.split(' ').slice(0, 3).join(' ')) && v.dur > 60)
    .map(v => ({ ...v, off: dur ? v.dur - dur : 0, rank: (plain.test(v.title) && !plain.test(title) ? 6 : 0) + (/karaoke/i.test(v.title) ? 1.5 : 0) + Math.min(5, Math.abs(dur ? v.dur - dur : 0)/8) - Math.log10(1 + v.views)*.35 })).sort((a, b) => a.rank - b.rank).slice(0, 5);
}
// Where a version without the singer stands when the song lands. The film of a song often has a few seconds more in front.
const under = (v, bed, a) => { const extra = v.dur - bed.dur; return Math.max(0, +(a - (extra > 1.5 && extra < 40 ? Math.min(extra, a*.6) : 0)).toFixed(2)) };

// song: { link, by, title, feels, lands: [{ a, b }], bed, key }. Without lands, the graph and the words choose them.
export async function keepSong(x) {
  const id = videoId(x.link ?? x.src ?? ''); if (!id) throw new Trouble('Which song? Give its YouTube link.');
  const v = await look(id, { kind: 'song' }); if (v.embeds === false) throw new Trouble('The owner of this video does not let it play outside YouTube. Look for another upload of the song.');
  const name = named(v), by = line(x.by) || name.by, title = line(x.title) || name.title; let lands = (x.lands ?? []).map(l => ({ a: +l.a, b: +l.b, bed: l.bed ?? null }));
  const guessed = !lands.length; if (guessed) lands = landings(v, v.sung, 2).map(l => ({ a: l.a, b: l.b, bed: null })); if (!lands.length) throw new Trouble('YouTube has no replay graph for this one yet. Say which second it lands on.');
  for (const l of lands) { if (!(l.b > l.a + 7)) l.b = l.a + 26; if (!(l.a >= 0 && l.b <= v.dur + 1)) throw new Trouble(`${l.a}-${l.b} is not inside the song.`) }
  let bed = null; if (x.bed === undefined) { for (const c of await singerless(by, title, v.dur).catch(() => [])) { if (Math.abs(c.off) > 45) continue; const b = await look(c.id, { kind: 'song' }).catch(() => null); if (b && b.embeds !== false) { bed = b; break } } } else if (x.bed) { const b = videoId(x.bed); if (!b) throw new Trouble('The version without the singer needs a YouTube link.'); bed = await look(b, { kind: 'song' }); if (bed.embeds === false) throw new Trouble('The version without the singer does not play outside YouTube. Take another one.') }
  if (bed) for (const l of lands) l.bed ??= under(v, bed, l.a);
  return change(set => {
    const known = Object.values(set.songs).find(s => s.key === x.key || (s.src === id && s.key[0] !== '+')), key = known?.key ?? slug(title, new Set([...set.voices.map(o => o.key), ...Object.keys(set.songs)]));
    const feels = (x.feels?.length ? x.feels : known?.feels ?? []).map(feeling).filter(Boolean), song = { ...known, key, src: id, by, title, feels, lands, only: known?.only ?? [], bed: bed?.id ?? (x.bed === undefined ? known?.bed : undefined), yours: true }; if (!song.bed) delete song.bed; if (!feels.length) delete song.feels;
    set.songs[key] = song; note(set, v); if (bed) note(set, bed); return { ...song, guessed } });
}

// A set written by hand knows its videos by their names only. This asks YouTube for the rest: titles, replay graphs, levels, previews.
export async function complete(tell = () => {}) {
  const set = sets().find(s => s.name === 'mine'); if (!set) return 0; const songs = Object.values(set.songs).filter(s => s.key[0] !== '+'), talks = [...new Set(set.voices.flatMap(v => v.cuts.map(c => c.src)))], got = [];
  const want = [...songs.map(s => [s.src, 'song']), ...talks.map(id => [id, 'talk']), ...songs.filter(s => s.bed).map(s => [s.bed, null])].filter(([id, kind]) => kind ? !set.videos[id]?.title || !set.videos[id]?.previews : !set.media[id]);
  await Promise.all(want.map(async ([id, kind]) => { try { got.push(await look(id, { kind: kind ?? 'song' })); tell(got.length, want.length) } catch (e) { console.error(`${id}: ${e.message}`) } }));
  if (got.length) change(set => { for (const v of got) { const measured = set.media[v.id]; note(set, v); if (measured?.lkfs !== undefined) set.media[v.id] = { ...set.media[v.id], ...measured } } }); return got.length;
}

// Taken out of your set. What is given back can be put in again.
export function drop(key) {
  return change(set => {
    const i = set.voices.findIndex(v => v.key === key); if (i >= 0) return { voice: set.voices.splice(i, 1)[0] };
    const song = set.songs[key]; if (!song) throw new Trouble(`There is nothing called ${key} in your set.`); const on = set.voices.filter(v => v.on.some(o => o.song === key)); delete set.songs[key]; for (const v of on) v.on = v.on.filter(o => o.song !== key); return { song, on: on.map(v => v.key) } });
}
export function restore(x) { return change(set => { if (x.voice) { if (set.voices.some(v => v.key === x.voice.key)) return x; set.voices.push(x.voice) } if (x.song && !set.songs[x.song.key]) set.songs[x.song.key] = x.song; return x }) }
// The landing by ear: earlier or later by a little, and the version without the singer moves along.
export function nudge(key, n, by) { return change(set => { const l = set.songs[key]?.lands[n] ?? set.songs[key]?.only[n - (set.songs[key]?.lands.length ?? 0)]; if (!l) throw new Trouble('That song is not in your own set.'); l.a = Math.max(0, +(l.a + by).toFixed(2)); if (l.bed != null) l.bed = Math.max(0, +(l.bed + by).toFixed(2)); return l }) }
