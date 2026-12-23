// Films, clips and songs that lie on this computer, and the video file that is made out of an edit. Only this file needs ffmpeg.
// Recomposer never takes a video or a song off YouTube. A file is made from what the person has: a recording, a film, a track.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { bare, captions, fill, glide, heard, lay, music, parts, PHONE, SHAPES } from '../edits/lay.mjs';
import { APP, HOME } from './home.mjs';
import { Trouble } from './net.mjs';
import { lines, words } from './words.mjs';

const RATE = 30, HZ = 48000, NOTE = path.join(HOME, 'files.txt'), HEAD = '# Where films, clips and songs lie on this computer: a @name, or the YouTube video it is the same as, then the file.\n# Behind | stands the second of the file at which that video begins.\n';
const run = (cmd, args, { from, tell } = {}) => new Promise((ok, no) => { const p = spawn(cmd, args, { windowsHide: true }), out = [], err = []; p.stdout.on('data', b => tell ? tell(b.toString()) : out.push(b)); p.stderr.on('data', b => { err.push(b); if (err.length > 4000) err.splice(0, 2000) }); p.on('error', no); p.on('close', code => { const said = Buffer.concat(err).toString(); code ? no(new Error(`${path.basename(cmd)}: ${said.trim().split('\n').slice(-4).join(' ')}`)) : ok({ out: Buffer.concat(out), said }) }); if (from) p.stdin.end(from); else p.stdin.end() });
let there; const ready = () => there ??= Promise.all(['ffmpeg', 'ffprobe'].map(c => run(c, ['-version']))).catch(() => { there = null; throw new Trouble(`This needs ffmpeg, a free program that is not on this computer yet. ${process.platform === 'win32' ? 'In a terminal: winget install ffmpeg' : process.platform === 'darwin' ? 'In a terminal: brew install ffmpeg' : 'Install it with your package manager.'} Then start Recomposer again.`) });

// ---------- what lies where ----------
export function files() {
  const out = new Map(); let t = ''; try { t = fs.readFileSync(NOTE, 'utf8') } catch { return out }
  for (const row of t.split(/\r?\n/)) { const m = row.match(/^(@?[\w-]+)\s+(.+?)(?:\s+\|\s*(-?[\d.]+))?\s*$/); if (m && row[0] !== '#') out.set(m[1], { file: m[2], from: +m[3] || 0 }) } return out }
export function place(name, file, from = 0) {
  const at = files(); at.set(name, { file, from }); fs.mkdirSync(HOME, { recursive: true }); fs.writeFileSync(NOTE, HEAD + [...at].map(([k, f]) => `${k} ${f.file}${f.from ? ` | ${f.from}` : ''}`).join('\n') + '\n') }
const clock = t => `${Math.floor(t/60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`, title = file => path.basename(file).replace(/\.\w+$/, '').replace(/[._]+/g, ' ').trim();

// ---------- what a file is like ----------
async function probe(file) {
  const { out } = await run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration:stream=codec_type,width,height:stream_disposition=attached_pic:stream_side_data=rotation:stream_tags=rotate', '-of', 'json', file]), j = JSON.parse(out), v = j.streams?.find(s => s.codec_type === 'video' && !s.disposition?.attached_pic), turn = Math.abs(+(v?.side_data_list?.find(s => s.rotation != null)?.rotation ?? v?.tags?.rotate ?? 0)) % 180 === 90;
  return { dur: +(+j.format?.duration || 0).toFixed(2), w: (turn ? v?.height : v?.width) ?? 0, h: (turn ? v?.width : v?.height) ?? 0, sound: !!j.streams?.some(s => s.codec_type === 'audio') } }
async function loudness(file, from = 0, len) { const { said } = await run('ffmpeg', ['-hide_banner', '-nostats', ...(from ? ['-ss', from] : []), ...(len ? ['-t', len] : []), '-i', file, '-map', '0:a:0', '-af', 'ebur128', '-f', 'null', '-'].map(String)), all = [...said.matchAll(/I:\s+(-?[\d.]+) LUFS/g)], x = +all.at(-1)?.[1]; return x > -60 ? x : -60 }
// Its black edges, [top and bottom, sides]. A dark scene looks like an edge, so the smallest of several places counts.
async function edges(file, { dur, w, h }) {
  const at = await Promise.all([.15, .35, .55, .75].map(async k => { const { said } = await run('ffmpeg', ['-hide_banner', '-nostats', '-ss', String(dur*k), '-t', '3', '-i', file, '-an', '-vf', 'fps=4,cropdetect=24:2:0', '-f', 'null', '-']).catch(() => ({ said: '' })), m = [...said.matchAll(/crop=(\d+):(\d+):(\d+):(\d+)/g)].at(-1); return m && +m[1] > w*.3 && +m[2] > h*.3 ? [(h - m[2])/2/h, (w - m[1])/2/w] : null })), seen = at.filter(Boolean); if (!seen.length) return [0, 0];
  return [0, 1].map(k => { const x = Math.min(...seen.map(s => s[k])); return x < .012 ? 0 : +x.toFixed(3) }) }
// The subtitles that lie beside a film, as the words that are said in it.
function beside(file) {
  const dir = path.dirname(file), base = path.basename(file).replace(/\.\w+$/, '').toLowerCase(); let f; try { f = fs.readdirSync(dir).filter(x => /\.(srt|vtt)$/i.test(x) && x.toLowerCase().startsWith(base)).sort((a, b) => /\ben(g|glish)?\b/i.test(b) - /\ben(g|glish)?\b/i.test(a) || a.length - b.length)[0] } catch { /* the folder is gone */ } if (!f) return { kind: 'none', lines: [] };
  const ms = t => { const [h, m, s] = t.replace(',', '.').split(':').length === 3 ? t.replace(',', '.').split(':') : ['0', ...t.replace(',', '.').split(':')]; return Math.round((+h*3600 + +m*60 + +s)*1000) }, raw = fs.readFileSync(path.join(dir, f)), utf = raw.toString('utf8'), text = utf.includes('\uFFFD') ? raw.toString('latin1') : utf, events = [];
  for (const block of text.replace(/\r/g, '').split(/\n\n+/)) { const m = block.match(/((?:\d+:)?\d+:\d+[,.]\d+)\s*-->\s*((?:\d+:)?\d+:\d+[,.]\d+)[^\n]*\n([\s\S]+)/); if (!m) continue; const t = m[3].replace(/<[^>]*>|\{[^}]*\}/g, '').replace(/^\s*[-–]\s*/gm, '').replace(/\s+/g, ' ').trim(); if (t) events.push({ tStartMs: ms(m[1]), dDurationMs: ms(m[2]) - ms(m[1]), segs: [{ utf8: t }] }) }
  return { kind: 'written', timed: false, lines: lines(words({ events })) } }
// All of that about one file, in the form in which Recomposer knows a video.
export async function measure(name, file, { by = '' } = {}) {
  if (!path.isAbsolute(file) || !fs.existsSync(file)) throw new Trouble(`There is no file ${file}. Give its whole path.`); await ready();
  const p = await probe(file).catch(() => null); if (!p?.dur) throw new Trouble(`${path.basename(file)} is not a film, a clip or a song that can be opened.`); const long = p.dur > 1200;
  const [loud, bars] = await Promise.all([p.sound ? loudness(file, long ? p.dur*.3 : 0, long ? 600 : 0).catch(() => -20) : -20, p.w ? edges(file, p) : [0, 0]]);
  return { id: name, kind: p.w ? 'talk' : 'song', title: title(file), by, dur: p.dur, views: 0, embeds: true, loud: +loud.toFixed(1), bars, size: [p.w, p.h], heat: [], chapters: [], previews: null, words: beside(file), file, got: new Date().toISOString().slice(0, 10) } }
// One picture out of a file, for the lists.
export async function shot(file, second, wide = 480) { await ready(); return (await run('ffmpeg', ['-v', 'error', '-ss', String(second), '-i', file, '-frames:v', '1', '-vf', `scale=${wide}:-2`, '-f', 'mjpeg', '-q:v', '5', '-'])).out }

// ---------- the writing ----------
// Set by a browser with the page's own style sheet, all of it in one picture: the line, the line after the landing, then every state of the words.
const ROOMS = { line: 420, said: 220, across: 6 }, BROWSERS = { win32: ['PROGRAMFILES', 'PROGRAMFILES(X86)', 'LOCALAPPDATA'].flatMap(d => ['Google/Chrome/Application/chrome.exe', 'Microsoft/Edge/Application/msedge.exe'].map(x => process.env[d] && path.join(process.env[d], x))), darwin: ['Google Chrome', 'Microsoft Edge', 'Chromium', 'Brave Browser'].map(n => `/Applications/${n}.app/Contents/MacOS/${n}`), linux: ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser', 'microsoft-edge'].flatMap(n => ['/usr/bin/', '/snap/bin/'].map(d => d + n)) };
const browser = () => [process.env.RECOMPOSER_BROWSER, ...(BROWSERS[process.platform] ?? BROWSERS.linux)].find(f => f && fs.existsSync(f)), html = t => t.replace(/&/g, '&amp;').replace(/</g, '&lt;'), lineOf = t => parts(t).map(x => x.strong ? `<b>${html(x.t)}</b>` : html(x.t)).join('');
export function sheet(edit, said) {
  const strong = new Set((edit.strong ?? []).map(w => w.toLowerCase())), plain = w => w.toLowerCase().replace(/[^\p{L}\p{N}']/gu, ''), states = said.flatMap(c => c.words.map((w, i) => ({ at: w.at, to: c.words[i + 1]?.at ?? c.to, c, i }))).filter(s => s.to > s.at);
  const cell = (inner, x, y, h) => `<div class="type" style="position:absolute;left:${x*PHONE.w}px;top:${y}px;width:${PHONE.w}px;height:${h}px;overflow:hidden">${inner}</div>`, style = edit.colour ? ` style="color:${edit.colour}"` : '';
  const cells = [edit.text ?? '', edit.then ?? ''].map((t, i) => cell(`<p class="line"${style}><span>${lineOf(t)}</span></p>`, i, 0, ROOMS.line)).concat(states.map((s, n) => cell(`<p class="said">${s.c.words.map((w, k) => `<span class="${k <= s.i ? 'in' : ''}${strong.has(plain(w.t)) ? ' strong' : ''}">${html(w.t)}</span>`).join(' ')}</p>`, n % ROOMS.across, ROOMS.line + Math.floor(n/ROOMS.across)*ROOMS.said, ROOMS.said)));
  return { states, w: PHONE.w*(states.length ? ROOMS.across : 2), h: ROOMS.line + Math.ceil(states.length/ROOMS.across)*ROOMS.said, page: `<!doctype html><meta charset="utf-8"><style>html,body{margin:0;background:transparent}${fs.readFileSync(path.join(APP, 'edits/type.css'), 'utf8')}</style><body>${cells.join('')}</body>` } }
// It starts twice as fast with a folder it knows. When another one has that open right now, it gets a new one.
let printing = Promise.resolve(); const PROFILE = path.join(os.tmpdir(), 'recomposer-browser');
export const print = (page, w, h, dir, as = 'type.png') => { const mine = printing.then(() => put(page, w, h, dir, as)); printing = mine.catch(() => {}); return mine };
async function put(page, w, h, dir, as) {
  const exe = browser(), at = path.join(dir, 'type.html'), png = path.join(dir, as); if (!exe) throw new Trouble('The writing on the video is set by Chrome or Edge, and neither is on this computer. Install one of them, or make the edit without text.'); fs.writeFileSync(at, page);
  for (const profile of [PROFILE, path.join(dir, 'browser')]) { await run(exe, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--disable-sync', '--disable-background-networking', '--disable-component-update', '--allow-file-access-from-files', '--force-device-scale-factor=1', ...(as.endsWith('.png') ? ['--default-background-color=00000000'] : []), `--user-data-dir=${profile}`, `--window-size=${w},${h + 200}`, `--screenshot=${png}`, 'file:///' + at.replace(/\\/g, '/')]).catch(e => { if (profile !== PROFILE) throw e }); if (fs.existsSync(png)) break }
  if (!fs.existsSync(png)) throw new Error('the browser did not make a picture'); return png }

// ---------- the picture ----------
const n3 = x => String(+x.toFixed(3)), n5 = x => String(+x.toFixed(5)), even = x => Math.max(2, Math.round(x/2)*2), TONE = { plain: () => '', dark: () => ',eq=contrast=1.1:brightness=-0.07:saturation=0.45', grey: () => ',eq=contrast=1.08:brightness=-0.03:saturation=0', turn: t => `,eq=saturation='if(lt(t,${n3(t)}),0.06,1)':contrast=1.04:eval=frame` };
// Everything ffmpeg has to do with the pictures. seen(src) gives { w, h, bars } of a file.
export function picture(edit, l, seen, type) {
  const box = SHAPES[edit.shape ?? 'square'], out = [], T = l.land, total = Math.round(l.len*RATE);
  l.pieces.forEach((p, n) => {
    const s = seen(p.src), f = fill(s, box, p), frames = Math.round(p.to*RATE) - Math.round(p.at*RATE), g = glide(l, p), off = T - p.at, lands = T > 0 && off > -.7 && p.to > T; let cut, light = '';
    if (!g && !lands) { const w = even(s.w*f.k), h = even(s.h*f.k); cut = `scale=${w}:${h}:flags=lanczos,crop=${box.w}:${box.h}:${clampTo((w - box.w)/2 - f.dx, w - box.w)}:${clampTo((h - box.h)/2 - f.dy, h - box.h)}` }
    // It moves: on its way from where the piece before looked, or a little closer for a moment where the song opens up. t is the time in this piece.
    else { const a = g ? fill(s, box, g.was) : f, u = `min(1,t/${n3(g?.len ?? 1)})`, way = k => g && Math.abs(f[k] - a[k]) > 1e-4 ? `(${n5(a[k])}+${n5(f[k] - a[k])}*pow(${u},2)*(3-2*${u}))` : `(${n5(f[k])})`, m = lands ? `(1+0.1*pow(1-clip((t-${n3(off)})/0.7,0,1),2))` : '1', K = `${way('k')}*${m}`;
      cut = `scale=w='2*ceil(${s.w}*${K}/2)':h='2*ceil(${s.h}*${K}/2)':eval=frame:flags=bicubic,crop=${box.w}:${box.h}:x='max(0,(${s.w}*${K}-${box.w})/2-${way('dx')}*${m})':y='max(0,(${s.h}*${K}-${box.h})/2-${way('dy')}*${m})'`; if (lands) light = `,eq=brightness='0.3*pow(1-clip((t-${n3(off)})/0.45,0,1),2)':eval=frame` }
    out.push(`[${n}:v]fps=${RATE},${cut},setsar=1,format=yuv420p${light},tpad=stop_mode=clone:stop_duration=2,trim=end_frame=${frames},setpts=N/${RATE}/TB[p${n}]`) });
  out.push(`${l.pieces.map((_, n) => `[p${n}]`).join('')}concat=n=${l.pieces.length}:v=1:a=0${TONE[edit.tone ?? 'plain'](T)}${l.breath ? `,fade=t=out:st=${n3(T - .3)}:d=0.12:enable='between(t,${n3(T - .3)},${n3(T - .001)})'` : ''}[clip]`, `color=c=black:s=${PHONE.w}x${PHONE.h}:r=${RATE}[ground]`, `[ground][clip]overlay=0:${box.top}:shortest=1[v0]`);
  let now = 'v0'; if (type) {
    const s = type.states, two = !!edit.then, bottom = LINE[edit.shape ?? 'square'], uses = (edit.text ? 1 : 0) + (two ? 1 : 0) + (s.length ? 1 : 0), put = (from, y, when) => { const next = 'v' + (+now.slice(1) + 1); out.push(`[${now}][${from}]overlay=0:${y}${when ? `:enable='${when}'` : ''}:shortest=0[${next}]`); now = next }; let k = 0;
    if (uses) out.push(`[${l.pieces.length}:v]format=rgba,loop=loop=-1:size=1:start=0,setpts=N/${RATE}/TB${uses > 1 ? `,split=${uses}` : ''}${Array.from({ length: uses }, (_, i) => `[t${i}]`).join('')}`);
    if (edit.text) { out.push(`[t${k++}]crop=${PHONE.w}:${ROOMS.line}:0:0[line]`); put('line', bottom - ROOMS.line, two ? `lt(t,${n3(T)})` : '') }
    if (two) { out.push(`[t${k++}]crop=${PHONE.w}:${ROOMS.line}:${PHONE.w}:0[then]`); put('then', bottom - ROOMS.line, `gte(t,${n3(T)})`) }
    if (s.length) { const sum = f => s.map((x, i) => [f(i), x]).filter(([v]) => v).map(([v, x]) => `${v}*between(t,${n3(x.at)},${n3(x.to - .002)})`).join('+') || '0'; out.push(`[t${k}]crop=${PHONE.w}:${ROOMS.said}:x='${sum(i => i % ROOMS.across*PHONE.w)}':y='${ROOMS.line}+${sum(i => Math.floor(i/ROOMS.across)*ROOMS.said)}'[said]`); put('said', SAID[edit.shape ?? 'square'] - ROOMS.said/2, s.map(x => `between(t,${n3(x.at)},${n3(x.to - .002)})`).join('+')) } }
  out.push(`[${now}]trim=end_frame=${total},format=yuv420p[out]`); return out.join(';\n') }
const clampTo = (x, most) => Math.round(Math.min(Math.max(0, x), Math.max(0, most)));
// Where the writing stands on the phone: the bottom of the line above the picture, and the middle of the words that are said. type.css has the same numbers.
export const LINE = { square: 444, wide: 624, full: 520 }, SAID = { square: 1290, wide: 1160, full: 1200 };

// ---------- the sound ----------
async function pcm(file, from, len) { const { out } = await run('ffmpeg', ['-v', 'error', '-ss', n3(Math.max(0, from)), '-t', n3(len), '-i', file, '-map', '0:a:0', '-ac', '2', '-ar', String(HZ), '-f', 'f32le', '-']); return new Float32Array(out.buffer.slice(out.byteOffset, out.byteOffset + (out.length & ~7))) }
function lift(into, from, at, gain) { const start = Math.round(at*HZ), step = 240; for (let i = 0; i < from.length/2; i += step) { const a = gain(at + i/HZ), b = gain(at + (i + step)/HZ); for (let k = 0; k < step && i + k < from.length/2; k++) { const o = (start + i + k)*2; if (o + 1 >= into.length) return; const g = a + (b - a)*k/step; into[o] += from[(i + k)*2]*g; into[o + 1] += from[(i + k)*2 + 1]*g } } }

// A song in a file is often another version than the one on YouTube. So it is looked whether it gets louder where it should open up, or somewhere near it:
// 2.3 means 2.3 seconds later. Nothing when it is where it should be, or when there is no clear place.
async function opens(file, at) {
  const from = Math.max(0, at - 9), x = await pcm(file, from, at - from + 10), n = HZ/10, E = []; for (let i = 0; i + n <= x.length/2; i += n) { let s = 0; for (let k = i*2; k < (i + n)*2; k++) s += x[k]*x[k]; E.push(s/n/2) }
  const level = (a, b) => 10*Math.log10(E.slice(a, b).reduce((s, e) => s + e, 0)/(b - a) + 1e-9), rise = i => i < 10 || i + 15 > E.length ? -Infinity : level(i, i + 15) - level(i - 10, i), here = Math.round((at - from)*10), best = E.map((_, i) => i).reduce((m, i) => rise(i) > rise(m) ? i : m, here);
  return Math.abs(best - here) > 3 && rise(best) > 6 && Math.max(rise(here - 1), rise(here), rise(here + 1)) < 1.5 ? (best - here)/10 : null }

// ---------- all of it ----------
export async function make(edit, song, on = {}, { tell = () => {}, words: said = () => null, to } = {}) {
  await ready(); const at = files(), names = [...new Set(edit.cuts.map(c => c.src))], missing = names.filter(id => !at.has(id) || !fs.existsSync(at.get(id).file)); if (missing.length) throw Object.assign(new Trouble(`This edit plays ${missing.length === names.length ? '' : 'partly '}from YouTube, and Recomposer does not take videos from there. To make a file, it needs the clip itself: your own recording, or the film on your disk. Tell Claude where it lies.`), { missing });
  const own = song && at.has(song.src) && fs.existsSync(at.get(song.src).file), bed = own && song.bed && at.has(song.bed) && fs.existsSync(at.get(song.bed).file), l = lay(edit, own && !bed ? { ...song, bed: undefined } : song, on), file = to ?? path.join(HOME, 'made', `${edit.key.replace(/[^\w-]+/g, '-')}.mp4`), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'recomposer-film-'));
  try {
    const got = Object.fromEntries(await Promise.all(names.map(async id => { const f = at.get(id), p = await probe(f.file); if (!p.w) throw new Trouble(`${path.basename(f.file)} has no picture.`); return [id, { ...f, ...p, bars: await edges(f.file, p) }] })));
    for (const p of l.pieces) if (got[p.src].from + p.a < 0 || got[p.src].from + p.a > got[p.src].dur - .1) throw new Trouble(`${path.basename(got[p.src].file)} is ${clock(got[p.src].dur)} long, and a piece of this edit begins at ${clock(Math.max(0, got[p.src].from + p.a))} of it. Is it the right file, and does it begin where the video begins?`);
    let off = null; if (own) { const f = at.get(song.src), s = l.music.at(-1), t = f.from + s.a + l.land - s.at, { dur } = await probe(f.file); if (t < 0 || t > dur - 1) throw new Trouble(`${path.basename(f.file)} is ${clock(dur)} long, and ${song.title} would have to open up at ${clock(Math.max(0, t))} of it. It is another version, or only a part of the song. Give it once more with add_files, and with from: the second of the file at which the video begins, below zero when the video begins earlier.`); off = await opens(f.file, t).then(o => o && { by: o, from: +(f.from + o).toFixed(1) }).catch(() => null) }
    const caps = edit.words === 'off' ? [] : captions(l, said), type = edit.text || edit.then || caps.length ? sheet(edit, caps) : null, png = type && await print(type.page, type.w, type.h, dir); tell(.1);
    // sound first: it is quick, and what is wrong with it shows before the long part
    const mix = new Float32Array(Math.ceil(l.len*HZ)*2), jobs = []; for (const p of l.pieces) if (p.own && got[p.src].sound) jobs.push((async () => { const f = got[p.src], lufs = await loudness(f.file, f.from + p.a, p.to - p.at).catch(() => -20); lift(mix, await pcm(f.file, f.from + p.a, p.to - p.at), p.at, t => { const h = heard(l, p, t); return h.k*10**((h.db - Math.max(-45, lufs))/20) }) })());
    if (own) for (const s of l.music) jobs.push((async () => { const f = at.get(s.src), lufs = await loudness(f.file), late = Math.max(0, -f.from - s.a); lift(mix, await pcm(f.file, f.from + s.a + late, s.to - s.at - late), s.at + late, t => { const m = music(l, t); return m.k*10**((m.db - lufs)/20) }) })()); await Promise.all(jobs);
    const raw = path.join(dir, 'sound.f32'), wav = ['-f', 'f32le', '-ar', String(HZ), '-ac', '2', '-i', raw]; fs.writeFileSync(raw, Buffer.from(mix.buffer)); let up = 0; if (jobs.length) { const { said: s } = await run('ffmpeg', ['-hide_banner', '-nostats', ...wav, '-af', 'ebur128', '-f', 'null', '-']), i = +[...s.matchAll(/I:\s+(-?[\d.]+) LUFS/g)].at(-1)?.[1]; if (i > -60) up = Math.min(24, -14 - i) } tell(.2);
    fs.mkdirSync(path.dirname(file), { recursive: true }); const half = file.replace(/\.mp4$/, '.part.mp4'), graph = picture(edit, l, id => got[id], type) + `;\n[${l.pieces.length + (type ? 1 : 0)}:a]volume=${n3(up)}dB,alimiter=limit=0.89:level=false[sound]`;
    await run('ffmpeg', ['-y', '-v', 'error', '-nostats', '-progress', 'pipe:1', ...l.pieces.flatMap(p => ['-ss', n3(got[p.src].from + p.a), '-t', n3(p.to - p.at + .5), '-i', got[p.src].file]), ...(png ? ['-i', png] : []), ...wav, '-filter_complex', graph, '-map', '[out]', '-map', '[sound]', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-r', String(RATE), '-c:a', 'aac', '-b:a', '192k', '-t', n3(l.len), '-movflags', '+faststart', '-metadata', `title=${bare(edit.title || edit.text || edit.key)}`, half], { tell: s => { const m = s.match(/out_time_us=(\d+)/); if (m) tell(.2 + .8*Math.min(1, m[1]/1e6/l.len)) } });
    fs.renameSync(half, file); const first = l.music[0]; return { file, name: path.basename(file), seconds: l.len, land: l.land, size: fs.statSync(file).size, song: !song ? null : own ? { in: true, title: song.title, by: song.by, credit: song.credit, off } : { in: false, title: song.title, by: song.by, credit: song.credit, start: first.kind === 'song' ? first.a : l.music[1].a, at: first.kind === 'song' ? first.at : l.land } };
  } finally { fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }) }
}
// Opens the folder with the file marked in it.
export function reveal(file) { const [what, ...how] = process.platform === 'win32' ? ['explorer.exe', `/select,"${path.normalize(file)}"`] : process.platform === 'darwin' ? ['open', '-R', file] : ['xdg-open', path.dirname(file)], p = spawn(what, how, { detached: true, stdio: 'ignore', windowsVerbatimArguments: process.platform === 'win32' }); p.on('error', () => {}); p.unref() }
