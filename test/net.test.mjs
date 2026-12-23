// YouTube is asked gently, and left alone when it says so. Nothing in here goes out: fetch is replaced.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, test } from 'node:test';
let open = 0, most = 0, calls = 0, answer = () => new Response('ok'); const starts = [];
globalThis.fetch = async () => { calls++; open++; most = Math.max(most, open); starts.push(Date.now()); await new Promise(r => setTimeout(r, 60)); open--; return answer() };
const HOME = process.env.RECOMPOSER_HOME = fs.mkdtempSync(path.join(os.tmpdir(), 'recomposer-net-')); after(() => fs.rmSync(HOME, { recursive: true, force: true }));
const { ask, Rest, Trouble } = await import('../lib/net.mjs');
test('two at a time to YouTube, with a breath between', async () => { await Promise.all([1, 2, 3, 4].map(() => ask('https://www.youtube.com/x'))); assert.ok(most <= 2); for (let i = 1; i < starts.length; i++) assert.ok(starts[i] - starts[i - 1] > 270, String(starts[i] - starts[i - 1])) });
test('a line that drops is tried again', async () => { let n = 0; answer = () => { if (n++ < 1) throw new Error('dropped'); return new Response('there') }; assert.equal((await ask('https://lrclib.net/x')).body.toString(), 'there') });
test('other errors are said in words', async () => { answer = () => new Response('', { status: 404 }); await assert.rejects(ask('https://lrclib.net/x'), e => e instanceof Trouble && /answered with 404/.test(e.message)) });
test('when YouTube wants a break, nothing more is asked', { timeout: 9000 }, async () => { answer = () => new Response('', { status: 429 }); await assert.rejects(ask('https://www.youtube.com/x'), Rest); const before = calls; await assert.rejects(ask('https://www.youtube.com/y'), /wants a break/); assert.equal(calls, before); assert.ok(Date.parse(fs.readFileSync(path.join(HOME, 'break.txt'), 'utf8').split(' ')[0]) > Date.now() + 60000, 'one that is started now has to know it too') });
