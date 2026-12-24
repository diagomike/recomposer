// Says once where the website stands. Everything that names it follows: the line people paste, the links in shared cuts, and where the app looks for accounts.
//   node make/address.mjs https://recomposer.vercel.app
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { online } from '../lib/home.mjs';
const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), f = n => path.join(APP, n), read = n => fs.readFileSync(f(n), 'utf8');
let to; try { to = new URL(process.argv[2]); if (to.protocol !== 'https:' || to.pathname !== '/' || to.search) throw 0 } catch { console.error('Give the address as it stands in the browser, like https://recomposer.vercel.app'); process.exit(1) }
const was = new URL(JSON.parse(read('package.json')).homepage).host, next = to.origin, changed = [];
for (const n of ['package.json', 'manifest.json', '.claude-plugin/plugin.json', 'README.md', 'site/index.html', 'site/agent.md']) {
  let t = online(read(n), next).replace(/("homepage": ")[^"]*/, (_, start) => `${start}${next}/`);
  // Whoever has an account is found there, and the app is allowed to ask.
  if (n === 'package.json') { const p = JSON.parse(t); p.accounts = next; t = JSON.stringify(p, null, 2) + '\n' }
  if (n === '.claude-plugin/plugin.json') { const p = JSON.parse(t), hosts = p.network.hosts.filter(h => h !== was && h !== to.host); t = t.replace(/"hosts": \[[^\]]*\]/, () => `"hosts": ${JSON.stringify([...hosts, to.host]).replaceAll(',', ', ')}`) }
  if (t !== read(n)) { fs.writeFileSync(f(n), t); changed.push(n) } }
console.log(changed.length ? `${next} now stands in ${changed.join(', ')}.` : `Everything names ${next} already.`);
