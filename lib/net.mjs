// Every request goes through here: two at a time to YouTube with a breath between them, six for its pictures, four to anybody else, tried again when the
// line drops, and none at all while YouTube wants a break. It counts the words of videos by themselves, so a break for them leaves
// the rest open. A break holds for every Recomposer on this computer, also for one that is started in the middle of it.
import fs from 'node:fs';
import path from 'node:path';
import { hosted } from './folder.mjs';
import { HOME } from './home.mjs';
export class Trouble extends Error {}      // something the person can read
export class Rest extends Trouble { constructor(what) { super(what === 'words' ? 'YouTube does not hand over the words of videos right now. Leave it alone for a few minutes, then go on where you stopped.' : 'YouTube wants a break from this computer. Leave it alone for a few minutes, then go on where you stopped.'); this.what = what } }
export class Offline extends Trouble {}
export const pace = { by: 1 };      // the tests do not wait as long
const wait = ms => new Promise(ok => setTimeout(ok, ms*pace.by)), NOTE = path.join(HOME, 'break.txt'), LONG = 150000, quiet = { youtube: 0, words: 0 };
const heed = () => { try { for (const row of fs.readFileSync(NOTE, 'utf8').split('\n')) { const [when, what] = row.trim().split(' '), t = Date.parse(when); if (what in quiet && t > quiet[what] && t < Date.now() + LONG + 1000) quiet[what] = t } } catch { /* no break so far */ } };
const resting = what => { heed(); return Date.now() < quiet.youtube ? 'youtube' : Date.now() < quiet[what] ? what : null };
const gate = (most, gap) => { const queue = []; let open = 0, next = 0, waits = null; const go = () => { while (!waits && open < most && queue.length) { const left = next - Date.now(); if (left > 0) { waits = setTimeout(() => { waits = null; go() }, left); return } open++; next = Date.now() + gap*pace.by; queue.shift()() } }; return { in: () => new Promise(ok => { queue.push(ok); go() }), out: () => { open--; go() } } };
const YOUTUBE = gate(2, 300), PICTURES = gate(6, 0), OTHERS = gate(4, 0);
// It said so, by refusing or by asking whether this is a robot. Asking on would only make it longer.
export const rest = (what = 'youtube') => { quiet[what] = Date.now() + LONG; try { if (fs.existsSync(HOME)) fs.writeFileSync(NOTE, Object.entries(quiet).filter(([, t]) => t > Date.now()).map(([k, t]) => `${new Date(t).toISOString()} ${k}`).join('\n') + '\n') } catch { /* it still holds here */ } return new Rest(what) };
export const rested = () => { for (const k in quiet) quiet[k] = 0 };      // for the tests

export async function ask(url, { seconds = 15, ...options } = {}) {
  const { hostname: host, pathname } = new URL(url), theirs = /(^|\.)youtube\.com$/.test(host), what = pathname === '/api/timedtext' ? 'words' : 'youtube', door = theirs ? YOUTUBE : /(^|\.)ytimg\.com$/.test(host) ? PICTURES : OTHERS; if (hosted() && pathname !== '/oembed') throw new Trouble('That takes a look into YouTube, and only the app on your own computer does that. Open Recomposer there.');
  const no = () => { const r = theirs && resting(what); if (r) throw new Rest(r) }; no(); await door.in(); const since = Date.now();
  try {
    for (const pause of [400, 1500, 4000, 0]) {
      no();
      let r, body; try { r = await fetch(url, { ...options, signal: AbortSignal.timeout(seconds*1000) }); if (r.ok) body = Buffer.from(await r.arrayBuffer()) } catch { if (!pause || Date.now() - since > 32000) throw new Offline(`${host} did not answer. Is this computer online?`); await wait(pause); continue }      // a line that drops halfway counts too
      if (body) return { status: r.status, body };
      if (r.status !== 429 || pause > 1000 || !pause) throw r.status === 429 && theirs ? rest(what) : new Trouble(`${host} answered with ${r.status}.`);
      await wait(3000);
    }
  } finally { door.out() }
}
