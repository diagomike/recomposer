// How Claude sees a clip: a sheet of small pictures out of it, each with its time. From a video on YouTube these are the previews over its own
// timeline, one for every second or two of a short clip. From a file they are taken at any second.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { places } from './hits.mjs';
import { files, print, shot } from './film.mjs';
import { ask } from './net.mjs';
import { known, look, sets } from './store.mjs';
import { Trouble } from './youtube.mjs';

const ACROSS = 6, clock = t => { const k = Math.round(t*10); return `${Math.floor(k/600)}:${(k % 600/10).toFixed(1).padStart(4, '0')}` }, uri = (b, type) => `data:${type};base64,${b.toString('base64')}`;
export async function watch(id, { from = 0, to, most = 30 } = {}) {
  const own = id[0] === '@', v = known(id) ?? (own ? null : sets().map(s => s.videos[id]).find(v => v?.previews && v.title) ?? await look(id, { kind: 'talk' })), file = own && files().get(id)?.file; if (!v || (own && !fs.existsSync(file ?? ''))) throw new Trouble(`Nothing is called ${id} here. Give the file first, with add_files.`);
  const p = v.previews; if (!own && !p) throw new Trouble('YouTube has no small pictures of this one. Watch it in a browser instead.'); to = Math.min(to ?? v.dur, v.dur); from = Math.max(0, from); if (!(to > from)) throw new Trouble(`This one runs ${Math.round(v.dur)} seconds.`);
  const finest = own ? .1 : p.every, step = Math.max(finest, Math.ceil((to - from)/most/finest - 1e-6)*finest), at = []; for (let t = own ? from : Math.floor(from/finest)*finest; t < to - .01 && at.length < most; t += step) at.push(+t.toFixed(2));
  // Every picture as a part of a sheet, or as one of its own.
  let cells, sheets = []; if (own) { cells = []; for (let i = 0; i < at.length; i += 6) cells.push(...await Promise.all(at.slice(i, i + 6).map(async t => `<img src="${uri(await shot(file, Math.min(t, v.dur - .1), 320), 'image/jpeg')}">`))) }
  else { const per = p.cols*p.rows, need = [...new Set(at.map(t => Math.floor(t/p.every/per)))]; sheets = await Promise.all(need.map(async n => { const { body } = await ask(p.url.replace('$M', n)); return { n, body, type: body.toString('latin1', 8, 12) === 'WEBP' ? 'image/webp' : 'image/jpeg' } }));
    cells = at.map(t => { const i = Math.min(p.n - 1, Math.floor(t/p.every)), k = i % per; return `<i style="background-image:var(--s${Math.floor(i/per)});background-size:${p.cols*100}% auto;background-position:${p.cols > 1 ? k % p.cols/(p.cols - 1)*100 : 0}% calc(-1*${Math.floor(k/p.cols)}*var(--tall))"></i>` }) }
  const wide = 256, tall = Math.round(wide*(own ? (v.size?.[1] || 9)/(v.size?.[0] || 16) : p.h/p.w)), rows = Math.ceil(at.length/ACROSS), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'recomposer-watch-')), hot = own ? [] : places(v, 5);
  const said = `${v.title}${v.by ? `, by ${v.by}` : ''}, ${clock(v.dur)} long. ${at.length} pictures from ${clock(at[0])} to ${clock(at.at(-1))}, one every ${+step.toFixed(2)} s, each with its time.${step > finest + .01 ? ` Give from and to for a closer look: it goes down to one every ${+finest.toFixed(2)} s.` : own ? '' : ' There is no finer view of a YouTube video here.'}${hot.length ? `\nPeople replay most, strongest first: ${hot.map(h => `${clock(h.a)}-${clock(h.b)}`).join(', ')}` : ''}${v.embeds === false ? '\nIts owner does not let it play outside YouTube. Look for another upload.' : ''}`;
  try {
    const page = `<!doctype html><meta charset="utf-8"><style>:root{--tall:${tall}px;${sheets.map(s => `--s${s.n}:url(${uri(s.body, s.type)})`).join(';')}}body{margin:0;background:#111;display:grid;grid-template-columns:repeat(${ACROSS},${wide}px);gap:4px}div{position:relative;height:${tall}px;overflow:hidden}i,img{display:block;width:100%;height:100%;object-fit:cover}b{position:absolute;left:0;top:0;padding:1px 6px 2px;background:#000;color:#ffd23e;font:600 20px Arial,sans-serif}</style>${cells.map((c, i) => `<div>${c}<b>${clock(at[i])}</b></div>`).join('')}`;
    const f = await print(page, ACROSS*(wide + 4) - 4, rows*(tall + 4) - 4, dir, 'sheet.jpeg'); return { text: said, images: [{ data: fs.readFileSync(f).toString('base64'), type: 'image/jpeg' }] }
  } catch (e) { if (own || !(e instanceof Trouble)) throw e;      // no browser to put them together: the sheets as they come, and where to look
    return { text: `${said}\nThe sheets are as YouTube made them: ${p.cols} across and ${p.rows} down, one every ${p.every} s, sheet ${sheets.map(s => `${s.n + 1} from ${clock(s.n*p.cols*p.rows*p.every)}`).join(', ')}.`, images: sheets.map(s => ({ data: s.body.toString('base64'), type: s.type })) } }
  finally { fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }) } }
