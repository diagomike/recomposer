// Says once where the website stands. Everything that names it follows: the line people paste, the links in shared cuts, and where the app looks for accounts.
//   node make/address.mjs https://recomposer.vercel.app
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), f = n => path.join(APP, n), read = n => fs.readFileSync(f(n), 'utf8');
let to; try { to = new URL(process.argv[2]); if (to.protocol !== 'https:' || to.pathname !== '/' || to.search) throw 0 } catch { console.error('Give the address as it stands in the browser, like https://recomposer.vercel.app'); process.exit(1) }
const old = JSON.parse(read('package.json')).homepage.replace(/\/+$/, ''), next = to.origin, changed = [];
for (const n of ['package.json', 'manifest.json', 'README.md', '.claude-plugin/plugin.json', '.claude-plugin/marketplace.json', ...['site', 'skills/recomposer'].flatMap(d => fs.readdirSync(f(d)).map(x => `${d}/${x}`)).filter(n => /\.(md|txt|html|js)$/.test(n))]) {
  let t = read(n).replaceAll(old, next);
  // Whoever has an account is found there, and the app is allowed to ask.
  if (n === 'package.json') { const p = JSON.parse(t); p.accounts = next; t = JSON.stringify(p, null, 2) + '\n' }
  if (n === '.claude-plugin/plugin.json') { const p = JSON.parse(t), was = new URL(old).host, hosts = p.network.hosts.filter(h => h !== was && h !== to.host); t = t.replace(/"hosts": \[[^\]]*\]/, `"hosts": ${JSON.stringify([...hosts, to.host]).replaceAll(',', ', ')}`) }
  if (t !== read(n)) { fs.writeFileSync(f(n), t); changed.push(n) } }
console.log(changed.length ? `${next} now stands in ${changed.join(', ')}.` : `Everything names ${next} already.`);
