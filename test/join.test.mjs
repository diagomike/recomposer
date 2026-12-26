// The same file changed in two places: nothing of either side is lost, and what is the same thing is there once.
import test from 'node:test';
import assert from 'node:assert/strict';
import { joinMarks, joinPast, joinSets, news, renamed } from '../lib/join.mjs';
import { check, read } from '../lib/set.mjs';

const A = 'aaaaaaaaaaa', B = 'bbbbbbbbbbb', C = 'ccccccccccc', T = 'ttttttttttt', song = (key, src, title, more = '') => `song ${key} ${src} Somebody | ${title}\nfeel alive\nland 40-66\nland 120-146\n${more}\n`, voice = (key, a, more = '') => `voice ${key} alive Someone\ntitle ${key}\n. ${T} ${a - 10}-${a}\n* ${T} ${a}-${a + 5}\n${more}\n`;
const facts = ids => ids.map(id => `video ${id} 300 - Maker | The one with ${id[0]}\nlevel ${id} -14`).join('\n') + '\n', set = (...x) => x.join('\n'), keys = t => { const s = read(t); return [...Object.keys(s.songs), ...s.voices.map(v => v.key), ...s.edits.map(e => e.key)].sort().join(' ') };
const lay = (b, o, t) => { const r = joinSets(b, o, t); assert.deepEqual(r.bad, []); assert.deepEqual(check(read(r.text)), []); return r };

test('what only one side touched is as that side has it', () => {
  const base = set(song('one', A, 'One'), voice('first', 50, 'on one 1'), voice('second', 90), facts([A, T])), ours = set(song('one', A, 'One'), voice('first', 50, 'on one 2'), voice('mine', 150), facts([A, T])), theirs = set(song('one', A, 'One', 'credit Free to use'), song('two', B, 'Two'), voice('first', 50, 'on one 1'), voice('second', 90), facts([A, B, T]));
  const { text, names } = lay(base, ours, theirs), s = read(text); assert.equal(keys(text), 'first mine one two'); assert.equal(s.voices.find(v => v.key === 'first').on[0].land, 1); assert.equal(s.songs.one.credit, 'Free to use'); assert.equal(names.size, 0); assert.equal(s.videos[B].title, 'The one with b');
});
test('what both touched is put together field by field', () => {
  const base = set(voice('v', 50), facts([T])), ours = base.replace('title v', 'title Another name'), theirs = base.replace('alive Someone', 'loss Someone\nneed She was 13.'); const v = read(lay(base, ours, theirs).text).voices[0]; assert.deepEqual([v.title, v.feel, v.need], ['Another name', 'loss', 'She was 13.']);
});
test('taken out here and changed there: it stays. Taken out there and changed here: it stays too', () => {
  const base = set(voice('v', 50), voice('w', 90), facts([T])), without = set(voice('w', 90), facts([T])), changed = base.replace('title v', 'title Changed');
  assert.equal(keys(lay(base, without, changed).text), 'v w'); assert.equal(keys(lay(base, changed, without).text), 'v w'); assert.equal(keys(lay(base, without, base).text), 'w'); assert.equal(keys(lay(base, base, without).text), 'w');
});
test('a computer that comes in for the first time brings what it has', () => {
  // The same song under two names, two songs with one name, and a line that is there already
  const ours = set(song('hope', A, 'Hope'), song('anthem', B, 'Anthem').replace('land 120-146', 'land 41-60\nland 200-226'), voice('line', 50, 'on anthem 3\non hope 1'), voice('only', 90, 'on hope 2'), facts([A, B, T])), theirs = set(song('hope', C, 'Another hope'), song('anthem2', B, 'Anthem'), voice('said', 50, 'on hope 1'), facts([B, C, T]));
  const { text, names } = lay(null, ours, theirs), s = read(text); assert.equal(keys(text), 'anthem2 hope hope2 only said'); assert.equal(s.songs.hope2.src, A); assert.deepEqual(s.songs.anthem2.lands.map(l => l.a), [40, 120, 200]);
  assert.deepEqual(s.voices.find(v => v.key === 'said').on, [{ song: 'hope', land: 0 }, { song: 'anthem2', land: 2 }, { song: 'hope2', land: 0 }]); assert.deepEqual(s.voices.find(v => v.key === 'only').on, [{ song: 'hope2', land: 1 }]);
  const now = x => JSON.parse(renamed(JSON.stringify(x), names)); assert.equal(now({ do: 'hit', what: 'line > anthem 3' }).what, 'said > anthem2 3'); assert.equal(now({ do: 'hit', what: 'hope~2' }).what, 'hope2~2'); assert.equal(now({ do: 'tag', what: 'anthem~2', tag: 'x' }).what, 'anthem2~1'); assert.equal(now({ do: 'hit', what: ' > hope 1' }).what, ' > hope2 1', 'a song by itself'); assert.equal(now({ do: 'song', voice: 'line', pick: 1 }).voice, 'said'); assert.equal(now({ do: 'add', what: T }).what, T);
  // Doing it once more changes nothing.
  assert.equal(lay(text, text, text).text, text); assert.equal(lay(null, text, text).text, text);
});
test('a name that is taken by something of another kind', () => { const { text, names } = lay(null, set(voice('hope', 50), facts([T])), set(song('hope', A, 'Hope'), facts([A]))); assert.equal(keys(text), 'hope hope2'); assert.equal(names.get('hope').key, 'hope2') });
test('marks only ever get more, and none is there twice', () => {
  const row = n => JSON.stringify({ do: 'hit', what: `v${n}` }), t = (...n) => n.map(x => row(x) + '\n').join('');
  assert.equal(joinMarks(t(1, 2), t(1, 2, 3), t(1, 2, 4)), t(1, 2, 4, 3)); assert.equal(joinMarks(t(1), t(1, 2, 3), t(1, 2, 4)), t(1, 2, 4, 3), 'one that went up before the line dropped'); assert.equal(joinMarks('', t(1, 2), t(2, 5)), t(2, 5, 1)); assert.equal(joinMarks(t(1, 2, 3), t(1, 2, 3, 6), t(9)), t(9, 6), 'theirs was folded'); assert.deepEqual(news(t(1, 1), t(1, 1, 1)), [row(1)]);
});
test('a history of two computers', () => {
  const p = (at, days) => JSON.stringify({ at, since: '2024-01', songs: [{ title: 'One', by: 'A', days }], talks: [{ title: 'Talk', by: 'B', days: 1, seen: days*10, min: 30 }], channels: ['A'] }), out = JSON.parse(joinPast(p('2026-12-20', 3), p('2026-12-23', 5))); assert.equal(out.at, '2026-12-23'); assert.deepEqual([out.songs.length, out.songs[0].days, out.talks[0].seen], [1, 5, 50]); assert.equal(joinPast('x', null), 'x');
});
test('a category that moved to another heading here does not come back from there, and a new one there stays', () => {
  const heads = (...h) => h.map(([n, t]) => `theme ${n} | ${t}`).join('\n') + '\n', base = heads(['Belief', 'god, faith'], ['Work', 'courage']), ours = heads(['Belief', 'god'], ['Work', 'courage, faith'], ['Empty', '']), theirs = heads(['Belief', 'god, faith, prayer'], ['Work', 'courage']), under = Object.fromEntries(read(lay(base, ours, theirs).text).themes.map(t => [t.name, t.tags.join(' ')]));
  assert.deepEqual(under, { Belief: 'god prayer', Work: 'courage faith', Empty: '' }); const gone = Object.fromEntries(read(lay(base, heads(['-', 'courage'], ['Belief', 'god, faith']), base).text).themes.map(t => [t.name, t.tags.join(' ')])); assert.deepEqual(gone, { '-': 'courage', Belief: 'god faith' }, 'a heading that was taken away stays away') });
test('a row about many cuts at once takes their new names along', () => { const names = new Map([['line', { key: 'said' }], ['anthem', { key: 'anthem2', lands: [2, 0] }]]); assert.deepEqual(JSON.parse(renamed(JSON.stringify({ do: 'tag', tag: 'x', all: ['line', 'anthem~1', 'other'] }), names)).all, ['said', 'anthem2~3', 'other']) });
test('a collection changed in two places has what both put in, and the alternatives of both', () => {
  const run = (...rows) => ['# x', '', 'collection night', 'title Night', ...rows].join('\n') + '\n', steps = (b, o, t) => read(joinSets(b, o, t).text).runs[0].steps.map(s => s.all ? s.all.map(k => k === s.key ? `(${k})` : k).join(' ') : s.key).join(', '), base = run('step a', 'step b', 'or c', 'step d');
  assert.equal(steps(base, run('step d', 'step a', 'step b', 'or c'), run('step a', 'step b', 'or c', 'step d', 'step e')), 'a, (b) c, d, e', 'both changed it: the order there, and what is new on both sides'); assert.equal(steps(base, run('step a', 'step b', 'or c', 'or f plays', 'step d'), run('step a', 'step b', 'or c', 'or g', 'step d')), 'a, b c g (f), d');
  assert.equal(steps(base, run('step a', 'step b', 'step d', 'step h'), run('step a', 'step b', 'or c', 'or g', 'step d')), 'a, (b) g, d, h', 'taken out here, and not back again'); assert.equal(steps(base, base, run('step d', 'step b', 'or c plays')), 'd, b (c)', 'what only they touched is as they have it');
  const other = 'collection day\nstep x\n'; assert.equal(steps(base + other, run('step d', 'step a', 'step b', 'or c') + other, base + other + 'step y\n'), 'd, a, (b) c', 'another collection changed there does not undo the order of this one') });
