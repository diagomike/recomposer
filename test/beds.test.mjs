// The version without the singer has to stand where the film of the song stands. No network: the lyrics library is played here.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
process.env.RECOMPOSER_HOME = fs.mkdtempSync(path.join(os.tmpdir(), 'recomposer-beds-'));
const { apart } = await import('../lib/keep.mjs'), { ahead, named, sung } = await import('../lib/sung.mjs'), { change, sets } = await import('../lib/store.mjs');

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
test('a library that does not answer is not a song that nobody has timed', async () => {
  const real = globalThis.fetch; assert.equal(await sung(film(200), { by: 'A', title: 'Nothing' }), null, 'nobody has, and that is remembered');
  globalThis.fetch = async () => new Response('', { status: 500 }); assert.equal(await sung(film(200), { by: 'A', title: 'Nobody home' }), undefined, 'it is asked again later'); globalThis.fetch = real;
  library['Nobody home'] = [record(200, 0, 1)]; assert.equal((await sung(film(200), { by: 'A', title: 'Nobody home' })).starts.length, 20) });
test('who sings it, from the title of a video', () => {
  const free = t => Object.values(named({ title: t, by: 'Audio Library' })).join(' | '); assert.equal(free('Lights – Sappheiros (No Copyright Music)'), 'Sappheiros | Lights'); assert.equal(free('Dreamy Music for Travel & Films 🌅 (Free to Use) | A Maker - First Snow'), 'A Maker | First Snow');
  assert.equal(Object.values(named({ title: "'Snowfall' [Piano CC-BY] - Scott Buckley", by: 'Scott Buckley' })).join(' | '), 'Scott Buckley | Snowfall');
  const n = (title, by) => Object.values(named({ title, by })).join(' | '); assert.equal(n('One Maker x Another Maker "SHOES" Official Music Video', 'A Director'), 'One Maker x Another Maker | SHOES'); assert.equal(n('One Maker - "Shoes" (Official Video)', 'OneMakerVEVO'), 'One Maker | Shoes');
  assert.equal(n('Avicii - The Nights (Official Video)', 'AviciiOfficialVEVO'), 'Avicii | The Nights'); assert.equal(n('Paper Boats: Second Wind ft. Ann Walker [OFFICIAL VIDEO]', 'Some Label'), 'Paper Boats | Second Wind');
  assert.equal(n('twenty one pilots: Ride', 'twenty one pilots'), 'twenty one pilots | Ride'); assert.equal(n('Mission: Impossible Theme', 'Lalo Schifrin'), 'Lalo Schifrin | Mission: Impossible Theme'); assert.equal(n('Hurt', 'Johnny Cash - Topic'), 'Johnny Cash | Hurt');
  assert.equal(n('An Old Hymn | Lyric Video | Ann Walker | Acoustic Hymns with Lyrics', 'Ann Walker'), 'Ann Walker | An Old Hymn'); assert.equal(n('An Old Hymn by Ann Walker | Lyric Video | Christian Music Hymn', 'Ann Walker'), 'Ann Walker | An Old Hymn'); assert.equal(n('SONG NIGHT 14 || CITY SINGERS - NEW DAY', 'City Singers'), 'City Singers | NEW DAY');
  assert.equal(n('Ann Walker - Rivers - New folk music video - ( Official Video )', 'Some Studio'), 'Ann Walker | Rivers'); assert.equal(n('The Buggles - Video Killed The Radio Star (Official Music Video)', 'TheBugglesVEVO'), 'The Buggles | Video Killed The Radio Star') });
test('what was just saved is what you see, however fast it goes', () => { for (let i = 0; i < 40; i++) { change(set => { set.songs[`s${i}`] = { key: `s${i}`, src: 'aaaaaaaaaaa', by: 'A', title: `Song ${i}`, feels: ['calm'], lands: [{ a: 10, b: 30, bed: null }], only: [], yours: true } }); assert.ok(sets()[0].songs[`s${i}`], `song ${i}`) } });
test('another song of the same name is not its version without the singer', () => {
  const at = (title, by = 'Some Channel', dur = 189, views = 1000) => apart({ title, by, dur, views }, 'Ann Walker', 'Big River', 189); assert.equal(at('Somebody Else - Big River (Instrumental) Prod. By Nobody'), null); assert.equal(at('Big River (Official Video)', 'Ann Walker'), null, 'somebody sings in it'); assert.equal(at('Another One (Instrumental)', 'Ann Walker'), null);
  const best = ['Big River (Instrumental)|Ann Walker', 'Ann Walker - Big River (Instrumental)|Beats', 'Ann Walker - Big River (Instrumental with hook)|Beats', 'Ann Walker - Big River (Violin Instrumental)|Beats', 'Ann Walker - Big River (Male Part Only - Karaoke)|Beats'].map(x => at(...x.split('|'))); assert.deepEqual([...best].sort((a, b) => a - b), best, 'own, whole, with the hook, on a violin, half of it sung');
  assert.ok(at('Big River Instrumental', 'Nobody Known') > best[1], 'without a name nobody knows whose it is'); assert.notEqual(apart({ title: 'Counting Stars Instrumental- One Republic', by: 'Logan Mace', dur: 263, views: 5 }, 'OneRepublic', 'Counting Stars', 283), null); assert.notEqual(apart({ title: 'Ann Walker - Canción (Instrumental)', by: 'x', dur: 171, views: 5 }, 'Ann Walker', 'Cancion', 178), null) });

test('a film with something in front of it is timed by whoever timed the film', async () => {
  const { filmed, lent } = await import('../lib/sung.mjs'), said = 'one two three|four five six|seven eight nine|ten eleven twelve|red green blue|north south east|sun moon stars|bread salt water'.split('|'), rows = by => said.map((t, i) => ({ a: 4 + i*5 + by, b: 8 + i*5 + by, t }));
  const record = { dur: 176, rows: rows(0) }, copied = { dur: 236, rows: rows(0) }, own = { dur: 236, rows: rows(12) }, wrong = { dur: 236, rows: rows(70) };
  assert.equal(filmed([copied, own, record], 236)[0], own); assert.equal(filmed([copied, record], 236)[0], copied); assert.equal(filmed([copied, wrong, record], 236)[0], copied); assert.equal(filmed([record, copied], 176)[0], record);
  // Alone, nobody can tell from it where the story in front ends. So it says whose times it has, and then YouTube is asked.
  assert.equal(lent(copied, [copied, own, record]), copied.dur - record.dur); assert.equal(lent(own, [copied, own, record]), 0); assert.equal(lent(record, [copied, own, record]), 0) });
