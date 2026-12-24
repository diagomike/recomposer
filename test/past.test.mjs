// What they come back to: read by Claude, or from the file Google hands out. A folder of its own, nobody's real history.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
const home = fs.mkdtempSync(path.join(os.tmpdir(), 'past-')); process.env.RECOMPOSER_HOME = home;
const { past, played, remember, takeout, tell } = await import('../lib/past.mjs');
test.after(() => fs.rmSync(home, { recursive: true, force: true }));

const videos = [['aaaaaaaaaaa', 'One Song', 'Somebody'], ['bbbbbbbbbbb', 'A Long Talk', 'The Show'], ['ccccccccccc', 'Third Thing', 'Else'], ['ddddddddddd', 'Watched Pots Never Boil', 'Kitchen'], ['eeeeeeeeeee', 'Fifth & Last', 'Else']], day = n => `2026-0${1 + n}-03T10:11:12.000Z`;
const json = (say, more = []) => JSON.stringify([...videos.flatMap(([id, t, by], i) => [...Array(i < 2 ? 3 - i : 1)].map((_, n) => ({ header: 'YouTube', title: say(t), titleUrl: 'https://www.youtube.com/watch?v=' + id, subtitles: [{ name: by, url: 'https://www.youtube.com/channel/x' }], time: day(n) }))), ...more]);
const file = (name, text) => { const f = path.join(home, name); fs.writeFileSync(f, text); return f };

test('the file from Google, in any language', () => {
  const extra = [{ title: 'Watched an advert', titleUrl: 'https://www.youtube.com/watch?v=fffffffffff', details: [{ name: 'From Google Ads' }], time: day(0) }, { title: 'Visited YouTube Music', time: day(0) }];
  for (const [name, say] of [['en', t => 'Watched ' + t], ['fr', t => 'Vous avez regardé ' + t], ['de', t => `„${t}“ angesehen`]]) {
    const said = takeout(file(`${name}.json`, json(say, extra))); assert.match(said, /^5 videos, 2 of them on more than one day/, name); assert.match(said, /^3 \| One Song \| Somebody \| https:\/\/youtu\.be\/aaaaaaaaaaa$/m, name); assert.match(said, /^2 \| A Long Talk \| The Show \|/m, name); assert.doesNotMatch(said, /advert/) }
  const row = (id, t, by, d, tail = '') => `<div class="content-cell">Watched&nbsp;<a href="https://www.youtube.com/watch?v=${id}">${t}</a>${tail}<br><a href="https://www.youtube.com/channel/x">${by}</a><br>${d}<br></div>`;
  const html = tail => `<html><body>${row('aaaaaaaaaaa', 'One &amp; Only', 'Somebody', 'Dec 3, 2026, 10:11:12 AM CET', tail)}${row('aaaaaaaaaaa', 'One &amp; Only', 'Somebody', 'Dec 4, 2026, 9:01:12 AM CET', tail)}${row('bbbbbbbbbbb', 'Two', 'Else', 'Dec 4, 2026, 9:05:12 AM CET', tail)}</body></html>`;
  for (const tail of ['', ' angesehen']) assert.match(takeout(file('h.html', html(tail))), /^2 \| One & Only \| Somebody \| https:\/\/youtu\.be\/aaaaaaaaaaa$/m);
  assert.throws(() => takeout(file('no.json', '[]')), /no watch history/); assert.throws(() => takeout(path.join(home, 'nothing.json')), /There is no file/) });

test('what is read is kept, counted once and laid next to the library', () => {
  remember({ songs: ['18 | One Song (Official Video) | SomebodyVEVO', '3 | Other | ChillNation | youtu.be/xxxxxxxxxxx'], talks: ['4 | 10 | 201 | A Long Talk | The Show', '2 | 100 | 30 | Told Again | Her | https://www.youtube.com/watch?v=yyyyyyyyyyy&t=3'], channels: ['The Show'], since: 'January 2024' }); remember({ songs: ['19 | One Song (Official Video) | SomebodyVEVO'], channels: ['The Show', 'More'] });
  const p = played(); assert.equal(p.songs.length, 2); assert.equal(p.songs[0].days, 19, 'read again, it is the new number'); assert.equal(p.songs[0].by, 'Somebody'); assert.deepEqual(p.channels, ['The Show', 'More']); assert.equal(p.since, 'January 2024');
  const sources = [{ kind: 'song', id: 'aaaaaaaaaaa', title: 'One Song', by: 'Somebody', parts: [{}] }], all = past(sources, ['Other ChillNation']); assert.equal(all.find(x => x.title === 'Other').by, 'ChillNation', 'eleven letters are not a link'); assert.equal(all.find(x => x.title === 'Told Again').id, 'yyyyyyyyyyy'); remember({ songs: ['4 | Other | ChillNation'] }); assert.equal(played().songs.find(x => x.title === 'Other').id, 'xxxxxxxxxxx', 'a link that is known stays');
  assert.equal(past([{ kind: 'song', id: 'xxxxxxxxxxx', title: 'Called Something Else Here', by: 'Nobody', parts: [{}] }]).find(x => x.title === 'Other').id, 'xxxxxxxxxxx');
  assert.equal(all[0].id, 'aaaaaaaaaaa'); assert.equal(all.find(x => x.title === 'Other').coming, true); assert.equal(all.find(x => x.title === 'A Long Talk').left, true, 'left after 20 of 201 minutes'); assert.equal(all.find(x => x.title === 'Told Again').left, false);
  const said = tell(sources); assert.match(said, /4  Other, ChillNation youtu\.be\/xxxxxxxxxxx$/m); assert.match(said, /Told Again, Her \(30 min, seen to 100 %\) youtu\.be\/yyyyyyyyyyy$/m); assert.match(said, /One Song \(Official Video\), Somebody$/m); assert.match(said, /19\*\s+One Song/); assert.match(said, /Begun and left early[\s\S]*left after 20 of 201 min/); assert.throws(() => remember({ talks: ['4 | A Long Talk | The Show'] }), /days \| percent/) });
