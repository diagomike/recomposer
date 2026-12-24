// Where the app stands, where everything of the person is kept, and at which address the app is open.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
export const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
// The line people paste names the page for Claude on the website. Whoever puts the site somewhere else has their own address in it.
// And in the link that opens Claude with the connector filled in.
export const online = (text, site) => text.replace(/https:\/\/\S+?\/agent\.md/g, `${site}/agent.md`).replace(/(connectorUrl=)https%3A%2F%2F[\w.-]+%2Fmcp/g, (_, k) => k + encodeURIComponent(`${site}/mcp`));
export const HOME = path.resolve(process.env.RECOMPOSER_HOME?.trim() || path.join(os.homedir(), 'Recomposer'));

// Windows keeps whole ranges of ports for itself, and not always the same ones. So there is more than one to try, all of them where
// it rarely does, and the one that worked is written down. Whoever looks for the app reads it there.
const NOTE = path.join(HOME, 'app.json');
export const PORTS = +process.env.RECOMPOSER_PORT ? [+process.env.RECOMPOSER_PORT] : [28793, 28893, 38793, 18793, 0];
// YouTube plays the music of the big labels on a page at localhost and refuses it, with error 150, on the same page at 127.0.0.1.
export const address = port => `http://localhost:${port}`;
export const opened = port => { fs.mkdirSync(HOME, { recursive: true }); fs.writeFileSync(NOTE, JSON.stringify({ port, pid: process.pid })) };
export const here = () => { try { return JSON.parse(fs.readFileSync(NOTE, 'utf8')).pid === process.pid } catch { return false } };
export async function running() {
  let last = 0; try { last = JSON.parse(fs.readFileSync(NOTE, 'utf8')).port } catch { /* never opened */ }
  for (const port of new Set([last, PORTS[0]].filter(Boolean))) try { const r = await (await fetch(`http://127.0.0.1:${port}/api/hello`, { signal: AbortSignal.timeout(1500) })).json(); if (r.app === 'recomposer' && r.home === HOME) return { address: address(port), version: r.version } } catch { /* not this one */ }
  return null;
}
