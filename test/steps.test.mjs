// What both players and the page of a collection share: library/steps.js, without a page around it.
import assert from 'node:assert/strict'; import fs from 'node:fs'; import path from 'node:path'; import test from 'node:test'; import vm from 'node:vm';
const file = f => fs.readFileSync(path.join(import.meta.dirname, '..', 'library', f), 'utf8'), plain = x => JSON.parse(JSON.stringify(x));

// asks: what the page asked the app for. answers: what comes back, by the name of the way.
function page(answers = {}) {
  const asks = [], all = { window: {}, matchMedia: () => ({ matches: false }), performance: { now: () => 1000 }, URLSearchParams, Error, Math, Map, Set, Promise, fetch: async u => { asks.push(u); return { ok: true, json: async () => answers[u] } },
    Ways: { make: () => ({}), num: String, address: q => new URLSearchParams(Object.entries(q)).toString() }, Keep: { collect: async v => { asks.push(v); const a = answers[v.do]; if (a instanceof Error) throw a; return a } } };
  vm.runInNewContext(file('steps.js'), all); return { asks, Steps: all.window.Steps } }

test('the strip has a piece for every step, and a hand finds the one it is nearest to', () => {
  const { Steps } = page(), steps = [{ key: 'a', long: 4 }, { key: 'b', long: 64 }, { key: 'c', long: 900 }, { key: 'd' }], svg = Steps.strip(steps, 'b', s => s.key === 'c'), all = [...svg.matchAll(/x="([\d.]+)"[^>]*? width="([\d.]+)"[^>]*? class="(.*?)" data-key="(\w)"/g)].map(m => ({ at: +m[1], w: +m[2], cls: m[3], key: m[4] }));
  assert.deepEqual(all.map(p => [p.key, p.cls]), [['a', ''], ['b', 'here'], ['c', ' struck'], ['d', '']]); assert.ok(all[1].w > 3*all[0].w && all[2].w < 1.5*all[1].w, 'longer is wider, but a whole speech leaves room for the others'); assert.equal(Math.round(all[3].at + all[3].w), 100);
  for (const p of all) assert.equal(Steps.under(steps, (p.at + p.w/2)/100).key, p.key); assert.equal(Steps.under(steps, -1).key, 'a'); assert.equal(Steps.under(steps, 2).key, 'd'); assert.equal(Steps.under([{ key: 'x' }], .5).key, 'x') });
test('a talk says which one it is, and a song that hits twice says where', () => {
  const { Steps } = page(), says = x => { const { at, who } = Steps.says({ who: 'Somebody', title: 'A title', from: '', ...x }); return (at && at + ' ') + who }; assert.equal(says({ kind: 'talk', from: 'The talk' }), 'Somebody, The talk'); assert.equal(says({ kind: 'talk', from: 'A title' }), 'Somebody', 'a whole speech has its name already');
  assert.equal(says({ kind: 'song', a: 146.2 }), 'Somebody'); assert.equal(says({ kind: 'song', a: 146.2, many: true }), '2:26 Somebody'); assert.equal(says({ kind: 'song', a: 7.5, many: true }), '0:07 Somebody'); assert.equal(says({ kind: 'song', a: 3671, many: true }), '1:01:11 Somebody') });
test('up and down go round: what hit them, their collections, then everything else, and each goes on where they were', async () => {
  const lines = [{ q: { run: 'one' }, title: 'One' }, { q: { hit: '1' }, title: 'What hit you' }, { q: { run: 'two' }, title: 'Two' }], answers = { '/api/collections': { lines } }, { Steps } = page(answers); let q = { run: 'one' }; const asked = [], brought = [];
  const ring = Steps.ring({ q: () => q, place: async q => { asked.push(q); return { order: [`${q.run ?? 'all'}1`, `${q.run ?? 'all'}2`] } }, bring: d => brought.push(d) }); await ring.load(); const to = d => plain(ring.coming(d)?.q ?? null);
  assert.deepEqual([to(1), to(-1)], [{ run: 'two' }, { hit: '1' }]); q = { run: 'two' }; assert.deepEqual(to(1), {}, 'everything else comes after the last one'); q = {}; assert.deepEqual(to(1), { hit: '1' }); q = { who: 'Ada' }; assert.deepEqual([to(1), to(-1)], [{ hit: '1' }, {}], 'from any other place it begins at the first');
  q = { run: 'one' }; const near = ring.coming(1); await near.got; assert.equal(asked.filter(q => q.run === 'two').length, 1, 'asked for once, however often somebody looks'); assert.ok(brought.length); assert.equal(ring.entry(near), 'two1'); ring.spots.set('run=two', 'two2'); assert.equal(ring.entry(near), 'two2'); ring.spots.set('run=two', 'gone'); assert.equal(ring.entry(near), 'two1');
  // The order holds while somebody goes through them, also when the one used last has moved up. What is new comes in on top, and what is gone goes.
  answers['/api/collections'] = { lines: [{ q: { run: 'new' } }, lines[2], lines[1]] }; await ring.load(); q = { hit: '1' }; assert.deepEqual(to(1), { run: 'new' }); q = { run: 'new' }; assert.deepEqual(to(1), { run: 'two' }) });
test('below a way made up on the spot is another one of its kind', () => {
  const { Steps } = page(); let q = { run: 'loss>alive', set: 'mine' }; const ring = Steps.ring({ q: () => q, place: async () => ({ order: [] }), bring() {} }), to = d => plain(ring.coming(d)?.q ?? null); assert.deepEqual([to(1), to(-1)], [{ run: 'loss>alive~1', set: 'mine' }, null]); q = { run: 'loss>alive~1' }; assert.deepEqual([to(1), to(-1)], [{ run: 'loss>alive~2' }, { run: 'loss>alive' }]) });
test('every change can be taken back, and one that fails says why', async () => {
  const back = { key: 'one', steps: [{ key: 'a' }] }, answers = { take: { key: 'one', n: 2, back }, back: {}, put: new Error('That one is in there already.') }, { Steps, asks } = page(answers), said = []; let q = { run: 'one' };
  const H = Steps.hands({ run: () => q.run && { key: q.run }, name: k => k, goes: () => true, goOn() {}, into: x => said.push(['into', plain(x)]), renew: x => said.push(['renew', plain(x ?? null)]), lines: () => said.push(['lines']), hint: (text, ms, act, does) => said.push([text, act, does]), more: () => [] });
  await H.change({ do: 'take', keys: ['b'] }, 'Taken out.'); assert.deepEqual(plain(asks[0]), { key: 'one', do: 'take', keys: ['b'] }); assert.deepEqual(said.splice(0, 2), [['renew', { run: 'one' }], ['lines']]); const [text, act, undo] = said.shift(); assert.deepEqual([text, act], ['Taken out.', 'Undo']);
  undo(); await new Promise(r => setTimeout(r)); assert.deepEqual(plain(asks[1]), { do: 'back', ...back }); assert.deepEqual(said.splice(0), [['lines'], ['renew', null]]);
  await assert.rejects(H.change({ do: 'put', keys: ['a'] })); assert.equal(said.shift()[0], 'That one is in there already.'); answers.take = { key: 'one', n: 0, back }; await H.change({ do: 'take', keys: ['a'] }, 'Taken out.'); assert.deepEqual(said.shift(), ['into', {}], 'nothing is left in it, so it goes back to everything');
  q = {}; said.pop()[2](); await new Promise(r => setTimeout(r)); assert.deepEqual(said.at(-1), ['into', { run: 'one' }], 'and what is brought back is opened again') });
