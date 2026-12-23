// The version without the singer has to stand where the film of the song stands. No network: the lyrics library is played here.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
process.env.RECOMPOSER_HOME = fs.mkdtempSync(path.join(os.tmpdir(), 'recomposer-beds-'));
const { ahead, named } = await import('../lib/sung.mjs'), { change, sets } = await import('../lib/store.mjs');

// Twenty lines, four seconds apart but never quite, the way a person times them. "off" is what comes in front, "hand" is whose hand it was.
const words = 'one lamp|two boats|green river|cold window|small fire|late train|quiet road|paper moon|open door|silver rain|early snow|old garden|long bridge|blue shirt|warm bread|wild horse|last bus|high tower|soft voice|new shoes'.split('|');
const record = (dur, off, hand) => ({ duration: dur, syncedLyrics: words.map((w, i) => { const t = 20 + i*7 + off + Math.sin(i*hand)*.12; return `[${String(Math.floor(t/60)).padStart(2, '0')}:${(t % 60).toFixed(2).padStart(5, '0')}] ${w} here` }).join('\n') });
const library = {}; globalThis.fetch = async url => { const q = new URL(url).searchParams; return new Response(JSON.stringify(library[q.get('track_name')] ?? []), { status: 200 }) };
const film = dur => ({ id: 'aaaaaaaaaaa', dur, title: '', by: '' });

test('the seconds in front of a film are counted, not guessed', async () => {
  library.Front = [record(200, 0, 1), record(201, .05, 2), record(212, 11.6, 3)]; assert.ok(Math.abs(await ahead(film(212), { by: 'A', title: 'Front' }, 200) - 11.6) < .3, 'all of it is in front');
  library.End = [record(200, 0, 1), record(230, 0, 3)]; assert.equal(await ahead(film(230), { by: 'A', title: 'End' }, 200), 0, 'thirty seconds more, all at the end');
  library.Both = [record(200, 0, 1), record(230, 12.4, 3)]; assert.ok(Math.abs(await ahead(film(230), { by: 'A', title: 'Both' }, 200) - 12.4) < .3, 'some in front, some at the end') });
test('nobody can tell from a copy, or from a place no film can start at', async () => {
  library.Copy = [record(200, 0, 1), { ...record(200, 0, 1), duration: 212 }]; assert.equal(await ahead(film(212), { by: 'A', title: 'Copy' }, 200), null, 'the same times on another length were only copied');
  library.Far = [record(200, 0, 1), record(206, 31, 3)]; assert.equal(await ahead(film(206), { by: 'A', title: 'Far' }, 200), null, 'six seconds longer cannot start thirty-one seconds later');
  assert.equal(await ahead(film(212), { by: 'A', title: 'Unknown' }, 200), null); assert.equal(await ahead(film(201), { by: 'A', title: 'Unknown' }, 200), 0, 'as long as each other: they start together') });
test('who sings it, from the title of a video', () => {
  const n = (title, by) => Object.values(named({ title, by })).join(' | ');
  assert.equal(n('Avicii - The Nights (Official Video)', 'AviciiOfficialVEVO'), 'Avicii | The Nights'); assert.equal(n('Paper Boats: Second Wind ft. Ann Walker [OFFICIAL VIDEO]', 'Some Label'), 'Paper Boats | Second Wind');
  assert.equal(n('twenty one pilots: Ride', 'twenty one pilots'), 'twenty one pilots | Ride'); assert.equal(n('Mission: Impossible Theme', 'Lalo Schifrin'), 'Lalo Schifrin | Mission: Impossible Theme'); assert.equal(n('Hurt', 'Johnny Cash - Topic'), 'Johnny Cash | Hurt') });
test('what was just saved is what you see, however fast it goes', () => { for (let i = 0; i < 40; i++) { change(set => { set.songs[`s${i}`] = { key: `s${i}`, src: 'aaaaaaaaaaa', by: 'A', title: `Song ${i}`, feels: ['calm'], lands: [{ a: 10, b: 30, bed: null }], only: [], yours: true } }); assert.ok(sets()[0].songs[`s${i}`], `song ${i}`) } });
