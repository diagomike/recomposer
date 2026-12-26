// What can be checked without a network: captions to words, words to cuts, sets, the library, and that the player is still the one that was loved.
import assert from 'node:assert/strict';
import fs from 'node:fs'; import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { landings, parts, places } from '../lib/hits.mjs';
import { feed, gather, groups, pair, shelf } from '../lib/library.mjs';
import { check, read, write } from '../lib/set.mjs';
import { exact, first as named, lines, said, shift, words } from '../lib/words.mjs';
import { listId, videoId } from '../lib/youtube.mjs';
import { TOOLS } from '../lib/tools.mjs';

const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), none = () => ({ hits: new Map(), added: new Map(), asks: [], stays: new Map() });
const said1 = 'We walked for an hour and nobody spoke. Then she stopped and said it. I am not coming back. That was all.'.split(' '), captions = { events: said1.map((w, i) => ({ tStartMs: 10000 + i*400, dDurationMs: 400, segs: [{ utf8: (i ? ' ' : '') + w }] })) };

test('captions become lines with a time for every word', () => { const l = lines(words(captions)); assert.equal(l.map(x => x.t).join(' '), said1.join(' ')); assert.ok(l.length >= 3); for (const x of l) { assert.equal(x.w.length, x.t.split(' ').length); assert.ok(x.a < x.b) } });
test('a cut is found by its words, near the time given', () => {
  const l = lines(words(captions)), c = exact(l, { from: 'I am not', to: 'coming back', at: 16 }); assert.equal(c.a, 15.6); assert.equal(said(l, c.a, c.b), 'I am not coming back.'); assert.equal(said([{ a: 1, b: 2, t: 'this death.', w: [1, 1.4] }, { a: 2, b: 4, t: 'The most obvious', w: [2, 2.04, 2.4] }], 1, 2), 'this death.', 'the first word of what follows is not in it');
  assert.throws(() => exact(l, { from: 'nobody said this', to: 'coming back', at: 16 }), /Nobody says/); assert.throws(() => exact(l, { from: 'I am not', to: 'coming back', at: 900 }), /Nobody says/);
  const loud = [{ a: 1, b: 3, t: 'look at it [Applause]', w: [1, 1.4, 1.8, 2.2] }, { a: 3, b: 5, t: 'and take your eyes away.', w: [3, 3.3, 3.6, 3.9, 4.2] }]; assert.deepEqual(exact(loud, { from: 'look at it and', to: 'eyes away', at: 1 }), { a: 1, b: 5 }, 'applause in between does not matter'); assert.deepEqual(exact(loud, { from: 'look at', to: 'at it', at: 1 }), { a: 1, b: 2.2 }) });
test('links', () => { for (const l of ['https://youtu.be/uPup-1pDepY?t=3', 'https://www.youtube.com/watch?v=uPup-1pDepY&list=LL', 'youtube.com/shorts/uPup-1pDepY', 'https://music.youtube.com/watch?v=uPup-1pDepY', 'uPup-1pDepY']) assert.equal(videoId(l), 'uPup-1pDepY', l); for (const l of ['https://evil.example/watch?v=uPup-1pDepY', 'https://youtube.com.evil.example/watch?v=uPup-1pDepY', 'hello there', '']) assert.equal(videoId(l), null, l); assert.equal(listId('https://www.youtube.com/playlist?list=PLabcdefgh123'), 'PLabcdefgh123') });
test('the places people go back to, and where a song lands', () => {
  const v = { dur: 200, heat: Array.from({ length: 100 }, (_, i) => [i*2, i === 0 ? 1 : i >= 30 && i <= 34 ? .9 : i >= 70 && i <= 72 ? .7 : .3]) }, p = places(v); assert.equal(p.length, 2); assert.ok(p[0].a >= 58 && p[0].b <= 74, JSON.stringify(p[0]));
  const chorus = [62.4, 66, 70, 74].map((a, i) => ({ a, b: a + 3.5, t: `line number ${i}` })), verse = [20, 24, 28].map((a, i) => ({ a, b: a + 3.5, t: `only once ${'abc'[i]}` })), again = chorus.map(l => ({ ...l, a: l.a + 80, b: l.b + 80 })), sung = { dur: 200, ...parts([...verse, ...chorus, ...again]) };
  assert.equal(sung.again.length, 2); const l = landings(v, sung, 2); assert.ok(Math.abs(l[0].a - 62.1) < .2, JSON.stringify(l)); assert.ok(l[0].sure) });

for (const f of fs.readdirSync(path.join(APP, 'sets')).filter(f => f.endsWith('.txt'))) test(`the set ${f} can be read, can play and is written back the same`, () => { const text = fs.readFileSync(path.join(APP, 'sets', f), 'utf8'), set = read(text, f.slice(0, -4)); assert.deepEqual(check(set), []); assert.equal(write(set), text); assert.doesNotMatch(text, /[\w.]+@[\w.]+\.\w+/, 'no address of anybody') });
test('an edit made from somebody else\'s talk opens up with a song of yours, always the same one', () => {
  const mine = read('song a aaaaaaaaaaa Me | One\nfeel loss\nland 40-60\nsong b bbbbbbbbbbb Me | Two\nfeel alive\nland 40-60\n'), other = read('voice v loss Her\n. ccccccccccc 5-15\n* ccccccccccc 15-20\n', 'other'), all = pair(gather([mine, other]));
  assert.equal(all.voices[0].key, 'other/v'); assert.equal(all.voices[0].on[0].song, 'a'); assert.deepEqual(pair(gather([mine, other])).voices[0].on, all.voices[0].on);
  assert.equal(feed([mine, other], {}, none()).voices.length, 0, 'your own page holds your own set'); assert.equal(feed([mine, other], { set: 'other' }, none()).voices.length, 1); assert.deepEqual(Object.keys(feed([mine, other], { kind: 'music', feel: 'alive' }, none()).songs).filter(k => k.includes('~')), ['b~1']);
  const st = none(); st.hits.set('other/v > b 1', {}); assert.equal(feed([mine, other], {}, st).voices.length, 1, 'what hit you becomes yours'); assert.ok(shelf([mine, other], st, () => null).sources.find(s => s.kind === 'talk').parts[0].hit) });
test('the skill names tools that are there', () => { const names = new Set(TOOLS.map(t => t.name)); for (const f of ['SKILL.md', 'history.md', 'edits.md']) for (const m of fs.readFileSync(path.join(APP, 'skills/recomposer', f), 'utf8').matchAll(/`(library|look|read|search|history|categories|guide|watch|save_\w+|add_\w+|make_\w+|open|done|remove)`/g)) assert.ok(names.has(m[1]), `${f}: ${m[1]}`) });
test('one version everywhere', () => { const v = f => JSON.parse(fs.readFileSync(path.join(APP, f), 'utf8')).version, all = ['package.json', '.claude-plugin/plugin.json', 'manifest.json'].filter(f => fs.existsSync(path.join(APP, f))).map(v); assert.equal(new Set(all).size, 1, all.join(' ')) });
const first = path.join(APP, '../Flow/ui');
test('the player is the one that was loved, file for file', { skip: !fs.existsSync(first) && 'the first build is not here' }, () => { for (const f of fs.readdirSync(first).filter(f => fs.statSync(path.join(first, f)).isFile())) assert.ok(fs.readFileSync(path.join(first, f)).equals(fs.readFileSync(path.join(APP, 'player', f))), f) });
test('the lines of a record are moved to where a video sings them', () => {
  const w = 'river stone light window morning hand road fire winter garden paper silver'.split(' '), rows = [...Array(30)].map((_, i) => ({ a: 10 + i*4, t: [0, 1, 2, 3, 4].map(k => w[(i*7 + k*5 + (i % 3)*k) % 12]).join(' ') }));
  const heard = rows.flatMap((r, i) => r.t.split(' ').map((x, k) => [(i*5 + k) % 7 === 3 ? 'mumble' : x, r.a + 7.3 + k*.4])), s = shift(rows, heard); assert.ok(Math.abs(s.by - 7.3) < .1 && s.n >= 5, JSON.stringify(s)); assert.equal(shift(rows, [['river', 1], ['of', 2], ['sand', 3]]), null);
});
test('a line without a title goes by its first words, and never stops on a small one', () => {
  const l = t => [{ a: 0, b: 20, t, w: t.split(' ').map((_, i) => i) }]; assert.equal(named(l('grab for it and that is where my comfort comes from'), 0, 20), 'Grab for it'); assert.equal(named(l('that was all.'), 0, 20), 'That was all.'); assert.equal(named(l('nobody walked, nobody spoke, nobody even sat, and then it rained'), 0, 20), 'Nobody walked, nobody spoke, nobody even sat');
  assert.equal(named(l('rain. I still love him. He is gone and I do'), 0, 20), 'I still love him.'); assert.equal(named(l('Yes. No.'), 0, 20), 'Yes. No.') });
test('a song without a graph lands on its chorus', () => { const v = { dur: 200, heat: [] }, sung = { dur: 200, starts: [], again: [[5, 9], [42.6, 60], [90, 108], [144, 170]] }; assert.deepEqual(landings(v, sung, 2).map(l => l.a), [42.3, 143.7]); assert.deepEqual(landings(v, null, 2), []) });
test('every cut plays alone: nothing lies under a voice, and songs come in between that feel like the words before them', () => {
  const bare = read('set World\nvoice a love Her\n* aaaaaaaaaaa 10-14\n', 'world'); assert.equal(feed([bare], {}, none()).voices.length, 1, 'also without any song');
  const talk = (t, f) => `voice v${t} ${f} Her\n* ${String(t).repeat(11)} 10-14\non s1 1\n`, song = (n, f) => `song s${n} ${'abcd'[n].repeat(11)} Me | ${n}\nfeel ${f}\nland 40-60\n`, mine = read([song(0, 'loss'), song(1, 'fight'), song(2, 'calm'), ...[1, 2, 3, 4].map(t => talk(t, t % 2 ? 'loss' : 'fight'))].join('\n')), f = feed([mine], {}, none(), { seed: 'today' }), feel = k => f.voices.find(v => v.key === k)?.feel ?? f.songs[k].feels[0];
  assert.ok(f.voices.every(v => !v.on.length)); assert.deepEqual(f.order.map(k => k[0]).join(''), 'vvsvvss', 'two lines, a song, and at the end the ones that are left'); assert.equal(feel(f.order[2]), feel(f.order[1])); assert.equal(new Set(f.order).size, 7); assert.deepEqual(feed([read(song(0, 'loss') + song(2, 'calm'))], {}, none()).order.length, 2, 'songs alone when there is no talk');
  assert.equal(feed([mine], {}, none(), { seed: 'today', at: 's2~1' }).order[0], 's2~1', 'the one somebody opens it with') });
test('a step of a collection can have others that may play in its place', () => {
  const text = 'set Mine\n\ncollection night\ntitle Night\ngoes on\nstep gone\nstep nights~2\nor hold~1\nor panda~1 plays\nstep hero\n', { runs, bad } = read(text); assert.deepEqual(bad, []); assert.deepEqual(runs[0].steps, [{ key: 'gone' }, { key: 'panda~1', all: ['nights~2', 'hold~1', 'panda~1'] }, { key: 'hero' }]); assert.equal(write(read(text)).replace(/^#.*\n/gm, '').trim(), text.trim());
  assert.match(read('collection a\nor b\n').bad.join(), /stands below the step/); assert.match(read('collection a\nstep b\nor c maybe\n').bad.join(), /name of one cut/) });
test('free music steps in only where none of your own songs fits, and says who made it', () => {
  const mine = read('song a aaaaaaaaaaa Me | One\nfeel loss\nland 40-60\n'), free = read('song f ddddddddddd Maker, from Audio Library | Rise\nfeel fight\ncredit Rise by Maker\nland 40-60\n', 'free'), talk = read('voice v loss Her\n* ccccccccccc 15-20\nvoice w fight Him\n* ccccccccccc 25-30\n', 'talk'), on = pair(gather([mine, free, talk])).voices.map(v => v.on.map(o => o.song));
  assert.deepEqual(on, [['a'], ['free/f']]); assert.equal(free.songs.f.credit, 'Rise by Maker'); assert.match(write(free), /^credit Rise by Maker$/m);
  const own = q => Object.keys(feed([mine, free, talk], q, none()).songs).filter(k => k.includes('~')); assert.deepEqual(own({ kind: 'music' }), ['a~1']); assert.deepEqual(own({ set: 'free' }), ['free/f~1']);
  // Nobody finds it among the songs they love, until they put it into a category of their own, or save it.
  const st = none(); assert.deepEqual(own({ feel: 'fight' }), []); assert.deepEqual(own({ feel: 'free music' }), ['free/f~1']); const list = () => shelf([mine, free, talk], st, () => null), count = n => groups(list().sources, st).find(g => g.name === n)?.n; assert.equal(count('fight'), 1, 'only the line'); assert.equal(count('free music'), 1); assert.equal(list().sources.find(s => s.key === 'free/f').quiet, true);
  st.tags = new Map([['free/f~1', new Map([['gym', true]])]]); assert.equal(count('gym'), 1); assert.deepEqual(Object.keys(feed([mine, free, talk], { feel: 'gym' }, st).songs).filter(k => k.includes('~')), ['free/f~1']);
  const saved = read('song f ddddddddddd Maker | Rise\nfeel fight\ncredit Rise by Maker\nland 40-60\n'); assert.deepEqual(Object.keys(feed([saved, free], { feel: 'fight' }, none()).songs).filter(k => k.includes('~')), ['f~1']) });
test('a song does not land in the story its film tells first', () => { const heat = Array.from({ length: 100 }, (_, i) => [i*2.65, i > 8 && i < 13 ? .8 : i > 76 && i < 90 ? 1 : .4]), sung = { dur: 265, starts: [39.14, 41.5, 44, 81.8, 90, 209.5, 212], again: [[39.14, 60], [81.8, 123], [209.5, 251]] }, l = landings({ dur: 265, heat }, sung, 2).map(x => x.a); assert.ok(l.includes(38.84), JSON.stringify(l)); assert.ok(l.every(a => a > 38), JSON.stringify(l)) });
test('a song out of a list can play as soon as its row says how long it is', () => {
  const rows = known => read(`set World\nsong tune aaaaaaaaaaa | Somebody | A song\nland 60-86\n${known}`, 'given'), wrong = known => check(rows(known)).join('; ');
  assert.match(wrong(''), /nothing is known about the video aaaaaaaaaaa/); assert.equal(wrong('tune aaaaaaaaaaa 200 2019 | Somebody | A song | 60-86'), ''); assert.match(wrong('tune aaaaaaaaaaa 70 2019 | Somebody | A song | 60-86'), /outside the video/) });
test('a song never lands in its last seconds', () => { const heat = Array.from({ length: 100 }, (_, i) => [i*2.27, i === 97 || i === 98 ? 1 : i > 40 && i < 46 ? .7 : .2]), l = landings({ dur: 227, heat }, null, 3); assert.ok(l.length && l.every(x => x.b <= 227 && x.b - x.a >= 10), JSON.stringify(l)); assert.deepEqual(landings({ dur: 227, heat: [] }, { dur: 227, starts: [], again: [[23.5, 47], [118, 141], [221.8, 226]] }, 2).map(l => l.a), [23.2, 117.7]) });
test('a whole speech is one cut: it stands where it begins, over a song that lasts as long', () => {
  const songs = ['a', 'b'].map((k, i) => `song ${k} ${k.repeat(11)} Me | ${k}\nfeel beyond\nbed ${'cd'[i].repeat(11)}\nland 60-90 60\nland 215-240 215\n`).join('\n'), mine = read(songs + `
voice line beyond Him
. ttttttttttt 610-620
* ttttttttttt 620-625

voice speech beyond Him
. ttttttttttt 600-780
* ttttttttttt 780-800

voice later beyond Him
. ttttttttttt 300-310
* ttttttttttt 790-795
`), st = none(), [talk] = shelf([mine], st, () => null).sources.filter(s => s.kind === 'talk'), got = feed([mine], { src: 'ttttttttttt' }, st);
  assert.deepEqual(talk.parts.map(p => [p.key, p.from, p.a]), [['speech', 600, 780], ['line', undefined, 620], ['later', undefined, 790]]); assert.deepEqual(got.voices.map(v => v.key), ['speech', 'line', 'later'], 'up and down in the same order');
  assert.ok(got.voices[0].on.every(o => o.land === 1), 'three minutes of music before it lands') });
test('a song that is in two sets is shown once, the way you have it', () => {
  const mine = read('song a aaaaaaaaaaa Me | One\nfeel loss\nland 40-60\n'), world = read('song x aaaaaaaaaaa Me | One\nfeel alive\nland 10-30\nland 40-60\nsong y bbbbbbbbbbb Me | Two\nfeel loss\nland 40-60\n', 'world'), own = (q, st = none()) => Object.keys(feed([mine, world], q, st).songs).filter(k => k.includes('~'));
  assert.deepEqual(own({ kind: 'music' }), ['a~1', 'world/y~1']); assert.deepEqual(own({ set: 'world' }), ['world/x~1', 'world/x~2', 'world/y~1']);
  const st = none(); st.hits.set(' > world/x 1', {}); assert.deepEqual(own({ hit: 1 }, st), ['world/x~1', 'world/x~2']);
  const one = shelf([mine, world], st, () => null).sources.find(s => s.id === 'aaaaaaaaaaa'); assert.equal(one.parts.length, 1); assert.deepEqual(one.sets, ['mine', 'world']); assert.ok(one.parts[0].hit) });
