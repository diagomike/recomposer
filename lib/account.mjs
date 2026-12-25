// The account on the website is the home of everything a person has. The folder on this computer is kept the same as the one in there: what changes here
// goes up a moment later, what changed there comes down, and when both changed they are put together. So everything opens at once and plays without a
// line too, and nobody carries files from one computer to the next.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { disk, kept } from './folder.mjs';
import { APP } from './home.mjs';
import { joinMarks, joinPast, joinSets, news, renamed, rewritten } from './join.mjs';
import { entitle } from './keep.mjs';
import { Offline, Trouble } from './net.mjs';
import { read } from './set.mjs';
import { marked } from './store.mjs';

// account.json has the address, the keys and the version of every file. The folder account/ has the files as they were when both sides were last the same.
const NOTE = 'account.json', COPY = 'account/', MARKS = 'marks.jsonl', LOT = 15000, LOAD = 1.6e6, MANY = 60, GONE = 'This computer is not connected to your account any more. Everything is still here. Connect it again in the library.';
export const site = () => (process.env.RECOMPOSER_SITE || JSON.parse(fs.readFileSync(path.join(APP, 'package.json'), 'utf8')).accounts || '').replace(/\/+$/, '');
const papers = () => { try { return JSON.parse(disk.read(NOTE)) } catch { return null } }, note = more => disk.write(NOTE, JSON.stringify({ ...papers(), ...more }, null, 1), 0o600), was = name => disk.read(COPY + name), setOf = name => name.startsWith('sets/') ? name.slice(5, -4) : 'mine';
const print = t => crypto.createHash('sha256').update(t).digest('base64url'), nap = ms => new Promise(ok => setTimeout(ok, ms)), here = () => [...disk.talks().map(([id]) => `talks/${id}.txt`), 'mine.txt', 'collections.txt', 'catalogue.txt', ...disk.sets().map(s => `sets/${s}.txt`), 'history.json', MARKS];      // the talks go first: a cut that moved into one is never gone for a moment
// Is a file here another one than the account has? Looked at again only when one of the two has changed.
const looks = new Map(), differs = name => { const t = `${disk.stamp(name)} | ${disk.stamp(COPY + name)}`, old = looks.get(name); if (old?.t === t) return old.is; const ours = disk.read(name), is = ours !== null && ours !== was(name); looks.set(name, { t, is }); return is };
export const connected = () => { const p = papers(); return p && { site: p.site, since: p.since, at: p.at } }, host = url => new URL(url).host;

// ---------- one at a time ----------
// Two programs can be at it at once, the app and Claude's. The second one waits, or both would send the same.
let queue = Promise.resolve(), beat = () => {};
const alone = f => { const p = queue.then(() => locked(f)); queue = p.catch(() => {}); return p };
async function locked(f) {
  const lock = disk.key(COPY + 'lock'); fs.mkdirSync(path.dirname(lock), { recursive: true });
  for (let i = 0; ; i++) try { fs.closeSync(fs.openSync(lock, 'wx')); break } catch (e) { if (!/EEXIST|EPERM|EBUSY/.test(e.code)) throw e; let age = 0; try { age = Date.now() - fs.statSync(lock).mtimeMs } catch { /* just let go */ } if (age > 45000) fs.rmSync(lock, { force: true }); else if (i > 400) throw new Offline('Another Recomposer on this computer is still busy with your account.'); else await nap(150) }
  beat = () => { try { const t = new Date(); fs.utimesSync(lock, t, t) } catch { /* it was not needed any more */ } }; try { return await f() } finally { fs.rmSync(lock, { force: true }) } }

// ---------- over the line ----------
async function http(url, how = {}) { beat(); try { return await fetch(url, { ...how, signal: AbortSignal.timeout(20000) }) } catch { throw new Offline(`${host(url)} cannot be reached right now.`) } }
const say = (url, v) => http(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(v) }), form = (url, v) => http(url, { method: 'POST', body: new URLSearchParams(v) });
async function renew() {
  const p = papers(), r = await form(`${p.site}/token`, { grant_type: 'refresh_token', refresh_token: p.refresh, client_id: p.client }), t = await r.json().catch(() => ({})); if (t.error === 'invalid_grant') { leave(); throw new Trouble(GONE) } if (!t.access_token) throw new Offline('Your account cannot be reached right now.');
  note({ access: t.access_token, refresh: t.refresh_token, until: Date.now() + t.expires_in*1000 }) }
async function ask(where, v) {
  if (papers().until < Date.now() + 60000) await renew();
  for (let i = 0; ; i++) {
    const p = papers(), how = { headers: { Authorization: `Bearer ${p.access}`, ...(v ? { 'Content-Type': 'application/json' } : {}) }, ...(v ? { method: 'POST', body: JSON.stringify(v) } : {}) }, r = await http(p.site + where, how), x = await r.json().catch(() => ({}));
    if (r.ok) return x; if (r.status === 409) return { clash: true }; if (r.status === 401 && !i) { await renew(); continue } throw r.status >= 500 || r.status === 429 ? new Offline('Your account cannot be reached right now.') : new Trouble(x.error ?? `The website answered with ${r.status}.`) } }

// ---------- down and up ----------
async function down(out) {
  const { files: versions } = papers(), have = new Map(Object.entries(versions).map(([n, v]) => [n, [v, n === MARKS && v ? [...was(n) ?? ''].length : 0]])), files = [], names = new Map();
  // It comes in as many pieces as it takes, and is put in place all at once.
  for (let i = 0; i < 200; i++) { const got = await ask('/api/files', { have: [...have].map(([n, x]) => [n, ...x]) }); files.push(...got.files); for (const f of got.files) have.set(f.name, [f.version, 0]); if (!got.more || !got.files.length) break }
  const put = (name, next, ours) => { if (next === ours) return; if (ours !== null && name.endsWith('.txt')) disk.write(name.replace(/\.txt$/, '.before.txt'), ours); disk.write(name, next); out.took.push(name) };
  disk.alone(() => {
    // The marks come last: a cut that gets another name takes them along.
    for (const { name, version, body, tail } of files.filter(f => kept(f.name)).sort((a, b) => (a.name === MARKS) - (b.name === MARKS))) {
      const base = was(name), ours = disk.read(name), theirs = tail ? base + body : body; let next = theirs;
      if (name === MARKS) next = ours === null ? theirs : joinMarks(base, ours, theirs); else if (ours !== null && ours !== base) { if (name === 'history.json') next = joinPast(ours, theirs); else { const s = setOf(name), full = k => s === 'mine' ? k : `${s}/${k}`, r = joinSets(base, ours, theirs, s); if (r.bad.length) { out.stuck.push(r.bad[0]); continue } next = r.text; for (const [k, x] of r.names) names.set(full(k), { ...x, key: full(x.key) }) } }
      put(name, next, ours); disk.write(COPY + name, theirs); versions[name] = version }
    // So does everything that stands over a song or in a collection by its name.
    if (names.size) for (const name of here().filter(n => n.startsWith('talks/') || n === 'collections.txt')) { const ours = disk.read(name); if (ours !== null) put(name, rewritten(ours, names), ours) }
    if (names.size) { const base = was(MARKS) ?? '', ours = disk.read(MARKS) ?? '', next = base + news(base, ours).map(r => renamed(r, names) + '\n').join(''); put(MARKS, next, ours) } });
  note({ files: versions, at: Date.now() }) }
// Gives true when nothing is left to send. Marks go behind the ones that are there and never clash, the rest goes over the version it came from or not at all.
async function up(out) {
  let clash = false;
  // Many small files go in a few large parcels.
  const parcel = []; let load = 0; const send = async () => { const some = parcel.splice(0); load = 0; if (!some.length) return; const { versions } = await ask('/api/files', { files: some }), next = { ...papers().files }; some.forEach((f, i) => { if (!versions[i]) { clash = true; return } disk.write(COPY + f.name, f.body); next[f.name] = versions[i]; if (!out.sent.includes(f.name)) out.sent.push(f.name) }); note({ files: next }) };
  for (const name of here()) if (name !== MARKS && differs(name)) {
    const body = disk.read(name), bad = name.endsWith('.txt') ? read(body, setOf(name)).bad : []; if (bad.length) { if (!out.stuck.includes(bad[0])) out.stuck.push(bad[0]); continue }
    if (parcel.length && (load + body.length > LOAD || parcel.length >= MANY)) await send(); parcel.push({ name, body, version: papers().files[name] ?? 0 }); load += body.length }
  await send();
  for (let i = 0; i < 200; i++) {
    const ours = disk.read(MARKS), base = was(MARKS), version = papers().files[MARKS] ?? 0; if (ours === null || ours === base) break;
    const some = []; let size = 0; for (const r of news(base, ours).filter(marked)) { size += r.length + 1; if (some.length && size > LOT) break; some.push(r) } if (!some.length) break;
    // They are there now, whatever else is. When something else came in between, the whole file is fetched next.
    const r = await ask('/api/marks', { rows: some.join('\n') }), next = r.version === version + 1; disk.write(COPY + MARKS, (base ?? '') + some.map(x => x + '\n').join('')); note({ files: { ...papers().files, [MARKS]: next ? r.version : 0 } }); if (!out.sent.includes(MARKS)) out.sent.push(MARKS); if (!next) { clash = true; break } }
  return !clash }
async function round() { const out = { took: [], sent: [], stuck: [] }; for (let i = 0; i < 6; i++) { await down(out); if (await up(out)) return out } throw new Trouble('Something else keeps saving at the same moment. It goes on by itself.') }

// Makes both sides the same. age: not when that was done less than so many milliseconds ago and nothing is new here.
export const sync = ({ age = 0 } = {}) => papers() ? alone(async () => { const p = papers(); return !p || (age && Date.now() - (p.at ?? 0) < age && !waiting()) ? null : round() }) : Promise.resolve(null);
// Is something here that the account does not have yet? How long somebody stayed with a cut is no reason to hurry.
export const waiting = ({ hurry } = {}) => !!papers() && here().some(name => differs(name) && (name !== MARKS || news(was(name), disk.read(name)).some(r => marked(r) && !(hurry && /"do": ?"(stay|go)"/.test(r)))));
// After Claude did something: says in words when it is not in the account yet.
export async function settle() { try { const r = await sync(); return r?.stuck.length ? `Not everything is in their account: ${r.stuck.join(' ')} Correct that row, and it goes up.` : '' } catch (e) { if (e instanceof Offline) return 'It is saved on this computer. Their account cannot be reached right now and gets it as soon as it can.'; if (e instanceof Trouble) return e.message; throw e } }

// ---------- coming in, and leaving ----------
let asked = null;
const SYSTEM = { win32: 'Windows', darwin: 'a Mac', linux: 'Linux' };
// The address where they sign in and say yes. From there they come back to the app with a code that is good once.
export async function connect(back) {
  const at = site(); if (!at) throw new Trouble('There is no website with accounts yet. Everything stays on this computer until there is one.');
  const r = await say(`${at}/register`, { client_name: `Recomposer on ${SYSTEM[process.platform] ?? 'a computer'}`, redirect_uris: [back] }), { client_id: client } = await r.json().catch(() => ({})); if (!client) throw new Trouble(`${host(at)} has no accounts yet.`);
  asked = { at, client, back, state: crypto.randomBytes(16).toString('base64url'), proof: crypto.randomBytes(32).toString('base64url') }; return `${at}/connect?${new URLSearchParams({ response_type: 'code', client_id: client, redirect_uri: back, state: asked.state, code_challenge: print(asked.proof), code_challenge_method: 'S256', scope: 'library' })}` }
// They said yes. What this computer has and what the account has become one.
export async function enter({ code, state }) {
  const a = asked; if (!a || state !== a.state) throw new Trouble('That took too long, or it began somewhere else. Press Connect once more.'); asked = null; if (!code) return null;
  return alone(async () => {
    const t = await (await form(`${a.at}/token`, { grant_type: 'authorization_code', code, client_id: a.client, redirect_uri: a.back, code_verifier: a.proof })).json().catch(() => ({})); if (!t.access_token) throw new Trouble('The website did not let this computer in. Press Connect once more.');
    entitle(); clean(); disk.write(NOTE, JSON.stringify({ site: a.at, client: a.client, access: t.access_token, refresh: t.refresh_token, until: Date.now() + t.expires_in*1000, since: new Date().toISOString().slice(0, 10), files: {} }, null, 1), 0o600); return round() }) }
const clean = () => { for (const f of fs.readdirSync(disk.key(COPY), { recursive: true })) if (f !== 'lock' && /\.(txt|jsonl|json)$/.test(f)) disk.drop(COPY + f) };
// Everything stays here as it is. Only the way to the account is gone.
function leave() { disk.drop(NOTE); try { clean() } catch { /* there was nothing yet */ } }
export const off = () => papers() ? alone(async () => { if (!papers()) return false; try { await round(); await ask('/api/leave', {}) } catch (e) { if (!(e instanceof Trouble)) throw e } leave(); return true }) : Promise.resolve(false);
