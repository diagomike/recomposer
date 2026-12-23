// Every request goes through here: two at a time to YouTube with a breath between them, four to anybody else, tried again when the
// line drops, and none at all while YouTube wants a break. The break holds for every Recomposer on this computer, also for one
// that is started in the middle of it.
import fs from 'node:fs';
import path from 'node:path';
import { HOME } from './home.mjs';
export class Trouble extends Error {}      // something the person can read
export class Rest extends Trouble { constructor() { super('YouTube wants a break from this computer. Leave it alone for a few minutes, then go on where you stopped.') } }
const wait = ms => new Promise(ok => setTimeout(ok, ms)), NOTE = path.join(HOME, 'break.txt'), LONG = 150000; let quiet = 0;
const resting = () => { if (Date.now() < quiet) return true; try { const t = Date.parse(fs.readFileSync(NOTE, 'utf8').trim()); if (Date.now() < t && t < Date.now() + LONG + 1000) { quiet = t; return true } } catch { /* no break so far */ } return false };
const gate = (most, gap) => { const queue = []; let open = 0, next = 0; const go = () => { while (open < most && queue.length) { open++; const at = Math.max(Date.now(), next); next = at + gap; setTimeout(queue.shift(), at - Date.now()) } }; return { in: () => new Promise(ok => { queue.push(ok); go() }), out: () => { open--; go() } } };
const YOUTUBE = gate(2, 300), OTHERS = gate(4, 0);
// It said so, by refusing or by asking whether this is a robot. Asking on would only make it longer.
export const rest = () => { quiet = Date.now() + LONG; try { if (fs.existsSync(HOME)) fs.writeFileSync(NOTE, new Date(quiet).toISOString()) } catch { /* it still holds here */ } return new Rest() };

export async function ask(url, { seconds = 15, ...options } = {}) {
  const host = new URL(url).hostname, theirs = /(^|\.)youtube\.com$/.test(host), door = theirs ? YOUTUBE : OTHERS; if (theirs && resting()) throw new Rest(); await door.in(); const since = Date.now();
  try {
    for (const pause of [400, 1500, 4000, 0]) {
      if (theirs && Date.now() < quiet) throw new Rest();
      let r, body; try { r = await fetch(url, { ...options, signal: AbortSignal.timeout(seconds*1000) }); if (r.ok) body = Buffer.from(await r.arrayBuffer()) } catch { if (!pause || Date.now() - since > 32000) throw new Trouble(`${host} did not answer. Is this computer online?`); await wait(pause); continue }      // a line that drops halfway counts too
      if (body) return { status: r.status, body };
      if (r.status !== 429 || pause > 1000 || !pause) throw r.status === 429 && theirs ? rest() : new Trouble(`${host} answered with ${r.status}.`);
      await wait(3000);
    }
  } finally { door.out() }
}
