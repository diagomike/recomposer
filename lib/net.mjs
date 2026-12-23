// Every request goes through here: a few at a time, tried again when the line drops, slower when YouTube says so.
export class Trouble extends Error {}      // something the person can read
const wait = ms => new Promise(ok => setTimeout(ok, ms)), waiting = []; let open = 0;
const turn = () => open < 6 ? (open++, Promise.resolve()) : new Promise(ok => waiting.push(ok)), done = () => { const next = waiting.shift(); if (next) next(); else open-- };

export async function ask(url, { seconds = 20, ...options } = {}) {
  await turn();
  try {
    for (const pause of [1, 5, 0]) {
      let r; try { r = await fetch(url, { ...options, signal: AbortSignal.timeout(seconds*1000) }) } catch { if (!pause) throw new Trouble(`${new URL(url).hostname} did not answer. Is this computer online?`); await wait(pause*400); continue }
      if (r.ok) return { status: r.status, body: Buffer.from(await r.arrayBuffer()) };
      if (r.status !== 429 || !pause) throw new Trouble(r.status === 429 ? 'YouTube wants a break. Try again in a few minutes.' : `${new URL(url).hostname} answered with ${r.status}.`);
      await wait(pause*3000);
    }
  } finally { done() }
}
