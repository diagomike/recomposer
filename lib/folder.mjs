// Everything a person has is one folder of small text files: their set, what they marked, what they come back to. On their own computer it is a real
// folder. On the website one program serves many people, and each of them has such a folder in the database. What stands on it knows no difference.
import { AsyncLocalStorage } from 'node:async_hooks';
import fs from 'node:fs';
import path from 'node:path';
import { HOME } from './home.mjs';

const at = name => path.join(HOME, name), room = name => { fs.mkdirSync(path.dirname(at(name)), { recursive: true }); return at(name) }, pause = ms => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
const disk = {
  read(name) { try { return fs.readFileSync(at(name), 'utf8') } catch { return null } },
  write(name, body) { const f = room(name), next = `${f}.${process.pid}.new`; fs.writeFileSync(next, body); fs.renameSync(next, f) },      // whole or not at all
  add(name, row) { fs.appendFileSync(room(name), row + '\n') },
  drop(name) { fs.rmSync(at(name), { force: true }) },
  sets() { try { return fs.readdirSync(at('sets')).filter(f => /^[\w-]+\.txt$/.test(f)).sort().map(f => f.slice(0, -4)) } catch { return [] } },
  key: at,
  // Two saves can share one tick of the clock, but every save is a new file.
  stamp(name) { try { const s = fs.statSync(at(name), { bigint: true }); return `${s.mtimeNs} ${s.ino} ${s.size}` } catch { return null } },
  // The app, Claude and what comes in from another computer can all want to write at the same moment. Whoever comes second waits.
  alone(f) {
    if (disk.held) return f(); const lock = room('.lock'); let mine = false;
    for (let i = 0; i < 200 && !mine; i++) try { fs.closeSync(fs.openSync(lock, 'wx')); mine = true } catch (e) { if (e.code !== 'EEXIST' && e.code !== 'EPERM') throw e; let age = 0; try { age = Date.now() - fs.statSync(lock).mtimeMs } catch { /* just let go */ } if (age > 4000) fs.rmSync(lock, { force: true }); else pause(25) }      // left behind by a program that was stopped
    disk.held = true; try { return f() } finally { disk.held = false; if (mine) fs.rmSync(lock, { force: true }) } },
};

const whose = new AsyncLocalStorage();
export const folder = () => whose.getStore() ?? disk, hosted = () => !!whose.getStore(), within = (one, f) => whose.run(one, f);
