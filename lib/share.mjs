// What goes out when you share a cut: who is in it, a link that opens exactly these seconds, and what its picture is drawn from.
// Never the video or the song. They stay with the people who made them and play in YouTube's own player.
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { APP, HOME } from './home.mjs';
import { here } from './here.mjs';
import { dress } from './library.mjs';
import { curve, cutLink } from './set.mjs';
import { known, look, standing } from './store.mjs';
import { Trouble } from './net.mjs';

const HOST = process.env.VERCEL_PROJECT_PRODUCTION_URL, PACK = JSON.parse(fs.readFileSync(path.join(APP, 'package.json'), 'utf8'));
// Where a shared cut leads. The website plays it. Until there is one, the link leads to the repository, where people can only make their own.
export const SITE = HOST ? `https://${HOST}/` : PACK.homepage, PLAYS = !!(HOST || PACK.accounts);
const clock = t => { const s = Math.floor(t), h = Math.floor(s/3600), r = `${String(Math.floor(s/60) % 60).padStart(h ? 2 : 1, '0')}:${String(s % 60).padStart(2, '0')}`; return h ? `${h}:${r}` : r }, at = (id, t) => `https://youtu.be/${id}?t=${Math.floor(t)}`;
const same = (a, b) => a.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '') === b.toLowerCase().replace(/[^\p{L}\p{N}]/gu, ''), mark = t => t.toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}]/gu, '');

// The words between two seconds, each with its own.
export function spoken(lines, a, b) {
  return (lines ?? []).filter(l => l.b > a && l.a < b).flatMap(l => { const ws = l.t.split(' '), all = ws.reduce((n, w) => n + w.length + 1, 0); let n = 0; return ws.map((w, i) => { const t = l.w?.[i] ?? l.a + (l.b - l.a)*n/all; n += w.length + 1; return [w, +t.toFixed(2)] }) }).filter(([w, t]) => w && t > a - .06 && t < b - .02);
}
// Everybody who is in it is named, with a link to the second. That goes with every post, whole.
export function credits({ kind, title, video, by, who, src, a, over, tags }, link) {
  const name = `“${video}”`, where = `${clock(a)}: ${at(src, a)}`;
  return [title, '', kind === 'song' ? `“${title}” by ${by}, ${where}` : same(who, by) ? `${name} by ${by}, ${where}` : `${who} in ${name} by ${by}, ${where}`,
    ...(over ? [over.credit ? `It comes in over “${over.title}” by ${over.by}: ${at(over.src, over.a)}\n${over.credit.replace(/ \| /g, '\n')}` : `In Recomposer it comes in over “${over.title}” by ${over.by}: ${at(over.src, over.a)}`] : []),
    '', `${PLAYS ? 'Hear it, and make' : 'Make'} your own from the talks and songs you love: ${link}`, [...new Set([mark(kind === 'song' ? by : who), ...tags.map(mark), 'recomposer'])].filter(t => t.length > 1).slice(-5).map(t => '#' + t).join(' ')].join('\n').replace(/[<>]/g, '');      // YouTube takes no < and > in a description
}
// What somebody has to know, without what only helps while the lead-up plays: who speaks first in it.
const alone = t => t.split(/(?<=[.?!])\s+/).filter(x => !/\b(first|other) voice\b|\bspeaks? first\b/i.test(x)).join(' ');
// Everything about one saved cut that leaves this computer when you post it.
export async function shared(key) {
  const { all, voice: lines } = here(), voice = lines.has(key) ? dress(all, [lines.get(key)], standing().hits)[0] : null, [, name, n] = String(key).match(/^(.*?)(?:~(\d+))?$/), song = !voice && all.songs[name], nth = +n || (song && song.only.length ? song.lands.length + 1 : 1), place = song && [...song.lands, ...song.only][nth - 1];
  if (!voice && !place) throw new Trouble('This one is not saved, so it cannot be shared yet.');
  const hit = voice ? voice.cuts.find(c => c.hit) : { src: song.src, a: place.a, b: place.b }, src = hit.src, v = known(src) ?? (voice && await look(src, { kind: 'talk' }).catch(() => null)) ?? all.videos[src] ?? {}, on = voice?.on[0], s = on && all.songs[on.song], over = s && { title: s.title, by: s.by, src: s.src, a: s.lands[on.land].a, credit: s.credit };
  const words = voice ? spoken(v.words?.lines, hit.a, hit.b) : [], title = voice ? voice.title || words.slice(0, 7).map(w => w[0]).join(' ').replace(/^./u, c => c.toUpperCase()) || voice.who : song.title, by = voice ? v.by ?? all.videos[src]?.by ?? '' : song.by, who = voice ? voice.who : song.by;
  const x = { key, kind: voice ? 'talk' : 'song', title, video: v.title ?? all.videos[src]?.title ?? title, by, who, src, a: hit.a, b: hit.b, dur: v.dur ?? all.videos[src]?.dur ?? 0, need: alone(voice?.need ?? ''), over, tags: (voice ? voice.tags : song.groups?.[nth - 1] ?? []).slice(0, 2) }, link = cutLink(SITE, src, voice ? voice.cuts.filter(c => c.src === src) : [{ a: hit.a, b: Math.min(hit.b, hit.a + 20) }], over);
  // YouTube's own way to put the real picture and sound into a Short takes up to five seconds and names the source by itself.
  const end = voice ? hit.b : hit.a + 4, from = voice ? Math.max(hit.a, end - 5) : Math.max(0, hit.a - 1);
  // A song opens up at one second, so not all of what plays of it is lit.
  return { ...x, curve: curve(v.heat?.length ? v.heat : all.videos[src]?.heat), hits: (voice ? all.voices.map(o => o.cuts.find(c => c.hit)).filter(c => c.src === src) : [...song.lands, ...song.only].map(c => ({ a: c.a, b: Math.min(c.b, c.a + 6) }))).map(c => [c.a, c.b]), words, link, text: credits(x, link), site: SITE.replace(/^https?:\/\/|\/$/g, ''), remix: { link: at(src, from), from: clock(from), to: clock(Math.max(from + 1, end)) }, films: films(title) };
}

// ---------- the videos you made ----------
export const ROOM = path.join(HOME, 'share');
const slug = t => mark(t.replace(/\s+/g, '0')) && t.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f'’]/g, '').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '').slice(0, 60) || 'cut';
export const films = title => ['phone', 'desktop'].flatMap(shape => { const f = path.join(ROOM, `${slug(title)}-${shape}.mp4`); try { return [{ shape, file: f, at: fs.statSync(f).mtimeMs }] } catch { return [] } });
export function keepFilm(title, shape, body) {
  if (!['phone', 'desktop'].includes(shape) || body.length < 1000 || body.subarray(4, 8).toString('latin1') !== 'ftyp') throw new Trouble('That is not a video.'); const f = path.join(ROOM, `${slug(title)}-${shape}.mp4`); fs.mkdirSync(ROOM, { recursive: true }); fs.writeFileSync(f, body); return { file: f, name: path.basename(f) };
}
export function showFilm(name) {
  const f = path.join(ROOM, path.basename(String(name))); if (!/\.mp4$/.test(f) || !fs.existsSync(f)) throw new Trouble('This video is not there any more. Save it again.');
  const [what, how] = process.platform === 'win32' ? ['explorer.exe', [`/select,${f}`]] : process.platform === 'darwin' ? ['open', ['-R', f]] : ['xdg-open', [ROOM]], p = spawn(what, how, { detached: true, stdio: 'ignore' }); p.on('error', () => {}); p.unref(); return {};
}
