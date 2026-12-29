#!/usr/bin/env node
// Recomposer. Without a word behind it, it starts the app and says where it is. "mcp" is for Claude. Every tool works by hand too:
//   node recomposer.mjs look https://youtu.be/UtF6Jej8yb4
//   node recomposer.mjs read https://youtu.be/uPup-1pDepY --from 12:00 --to 20:00
//   node recomposer.mjs save_hits @hits.json
import fs from 'node:fs';
import path from 'node:path';

const [what = 'serve', ...rest] = process.argv.slice(2), VERSION = JSON.parse(fs.readFileSync(new URL('./package.json', import.meta.url), 'utf8')).version;
if (+process.versions.node.split('.')[0] < 20) { console.error('Recomposer needs Node 20 or newer: https://nodejs.org'); process.exit(1) }
if (what === 'mcp') (await import('./lib/mcp.mjs')).mcp({ version: VERSION });
else if (what === 'serve') {
  const { address, running } = await import('./lib/home.mjs'), { idle, serve } = await import('./lib/web.mjs'), up = await running();
  if (up) console.log(`Recomposer is already open at ${up.address}`);
  else { const server = await serve().catch(e => { console.error(e.message); process.exit(1) }); console.log(`Recomposer is at ${address(server.address().port)}`); if (rest[0] === '--until-idle') setInterval(() => idle() > 3*3600e3 && process.exit(), 60000); (await import('./lib/keep.mjs')).complete().catch(e => console.error(e.message)) }
} else if (what === 'check') {
  // Every set, or the files you name: what cannot play, and why.
  const { read, check } = await import('./lib/set.mjs'), { sets, known } = await import('./lib/store.mjs'), all = rest.length ? rest.map(f => read(fs.readFileSync(f, 'utf8'), path.basename(f, '.txt'))) : sets(), bad = all.flatMap(s => check(s, id => { const w = known(id)?.words; return w?.timed ? w.lines : null }));
  console.log(bad.join('\n') || `${all.map(s => `${s.title}: ${Object.keys(s.songs).length} songs, ${s.voices.length} hits from talks${s.edits.length ? `, ${s.edits.length} ${s.edits.length === 1 ? 'edit' : 'edits'}` : ''}`).join('\n')}\nEverything can play.`); process.exitCode = bad.length ? 1 : 0;
} else {
  const { call, TOOLS } = await import('./lib/tools.mjs'), tool = TOOLS.find(t => t.name === what.replace(/-/g, '_'));
  if (!tool) { console.log(`Recomposer ${VERSION}\n\n  serve      start the app (also when you give no word), with --wifi for your phone too\n  check      see whether the sets can play\n  mcp        talk to Claude over standard input and output\n${TOOLS.map(t => `  ${t.name.padEnd(10)} ${t.description.split('. ')[0]}`).join('\n')}\n\nGive arguments as --name value, as JSON, as @file.json, or as - to read JSON from standard input.`); process.exitCode = /^(help|--help|-h)$/.test(what) ? 0 : 1 }
  else {
    const args = {}, loose = [], kinds = tool.input.properties; let i = 0;
    const whole = t => { const j = JSON.parse(t); Array.isArray(j) ? args[tool.first] = j : Object.assign(args, j) };
    try {
      for (; i < rest.length; i++) { const a = rest[i]; if (a === '-') whole(fs.readFileSync(0, 'utf8')); else if (a[0] === '@') whole(fs.readFileSync(a.slice(1), 'utf8')); else if (/^[{[]/.test(a)) whole(a); else if (a.startsWith('--')) { const k = a.slice(2), t = kinds[k]?.type; args[k] = t === 'boolean' ? true : t === 'array' ? rest[++i].split(',') : t === 'integer' ? +rest[++i] : rest[++i] } else loose.push(a) }
      if (loose.length && tool.first) args[tool.first] = kinds[tool.first].type === 'array' ? loose : loose.join(' ');
      const r = await call(tool.name, args); console.log(r.text); if (r.images?.length) { const { HOME } = await import('./lib/home.mjs'), dir = path.join(HOME, 'watched'); fs.mkdirSync(dir, { recursive: true }); r.images.forEach((m, n) => { const f = path.join(dir, `${String(args.link ?? 'pictures').replace(/^.*[/=]/, '').replace(/[^\w-]+/g, '')}${args.from != null ? '-' + String(args.from).replace(/[^\d.]+/g, '.') : ''}${n ? '-' + (n + 1) : ''}.${m.type.split('/')[1]}`); fs.writeFileSync(f, Buffer.from(m.data, 'base64')); console.log(f) }) } process.exitCode = r.bad ? 1 : 0;
    } catch (e) { console.error(e.message); process.exitCode = 1 }
  }
}
