// Makes what gets handed out: the file Claude Desktop installs with one click, and the website around it.
//   node make/build.mjs          into build/
//   node make/build.mjs online   the same for the site with accounts: its pages come from cloud/serve.mjs, so none of them lies around as a file
// Vercel says in VERCEL_PROJECT_PRODUCTION_URL where the site stands. Then everything that is handed out there names that address and its accounts, whatever
// package.json says.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { online } from '../lib/home.mjs';
import { PROMPTS, TOOLS } from '../lib/tools.mjs';
import { zip } from '../lib/zip.mjs';
const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), OUT = path.join(APP, 'build'), site = path.join(OUT, 'site'), here = f => path.join(APP, f);
const HOST = process.env.VERCEL_PROJECT_PRODUCTION_URL, SITE = `https://${HOST}`;
// A file as it is handed out
const handed = f => { const b = fs.readFileSync(here(f)); if (!HOST) return b; if (/^(package|manifest)\.json$/.test(f)) return Buffer.from(JSON.stringify({ ...JSON.parse(b), homepage: `${SITE}/`, ...(f === 'package.json' ? { accounts: SITE } : {}) }, null, 2)); return /\.(md|txt|html)$/.test(f) ? Buffer.from(online(String(b), SITE)) : b };
const all = dir => fs.readdirSync(here(dir), { withFileTypes: true }).flatMap(e => e.isDirectory() ? all(`${dir}/${e.name}`) : [`${dir}/${e.name}`]).sort();

const manifest = JSON.parse(handed('manifest.json')); manifest.tools = TOOLS.map(t => ({ name: t.name, description: t.description })); manifest.prompts = PROMPTS.map(p => ({ name: p.name, description: p.description, arguments: p.arguments.map(a => a.name), text: p.text(Object.fromEntries(p.arguments.map(a => [a.name, '${arguments.' + a.name + '}']))) }));
const files = ['recomposer.mjs', 'package.json', 'icon.png', 'LICENSE', 'README.md', ...['lib', 'player', 'flow', 'cuts', 'library', 'edits', 'sets', 'skills'].flatMap(all)];
fs.rmSync(site, { recursive: true, force: true }); fs.mkdirSync(path.join(site, 'sets'), { recursive: true });
fs.writeFileSync(path.join(site, 'recomposer.mcpb'), zip([['manifest.json', Buffer.from(JSON.stringify(manifest, null, 2))], ...files.map(f => [f, handed(f)])]));
// ---------- the website: its own files, the set format to read with, and the sets that come with the app ----------
for (const f of all('site')) { const to = path.join(site, f.slice(5)); fs.mkdirSync(path.dirname(to), { recursive: true }); fs.writeFileSync(to, handed(f)) }
for (const [from, to] of [['lib/set.mjs', 'set.mjs'], ['library/hill.js', 'hill.js'], ['library/again.js', 'again.js'], ['icon.png', 'icon.png'], ...all('skills/recomposer').map(f => [f, path.basename(f)]), ...all('sets').map(f => [f, f])]) fs.copyFileSync(here(from), path.join(site, to));
// ---------- what its pages load, so that it comes from the nearest place and not from the program behind the site ----------
for (const f of ['cuts', 'edits', 'flow', 'library', 'player'].flatMap(all).filter(f => /\.(m?js|css)$/.test(f))) { const to = path.join(site, f.replace('player/', '')); fs.mkdirSync(path.dirname(to), { recursive: true }); fs.copyFileSync(here(f), to) }
fs.writeFileSync(path.join(site, 'sets/index.json'), JSON.stringify(all('sets').filter(f => f.endsWith('.txt')).map(f => path.basename(f, '.txt'))));
if (process.argv[2] === 'online') for (const f of fs.readdirSync(site)) if (f.endsWith('.html')) fs.rmSync(path.join(site, f));
console.log(`build/site, ${fs.readdirSync(site).length} things, recomposer.mcpb ${Math.round(fs.statSync(path.join(site, 'recomposer.mcpb')).size/1024)} KB with ${files.length + 1} files`);
