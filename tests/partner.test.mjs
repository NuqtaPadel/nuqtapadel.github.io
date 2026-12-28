import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const { merge3, mergeS, okS, eq } = createRequire(import.meta.url)('../partner.js');

const L = (...ids) => ids.map((id, i) => ({ id, paid: 0, at: i + 1 }));
const S = x => ({ id: 's1', created: 1, players: ['a', 'b', 'c', 'd'], names: {}, courts: 1, total: 2, scores: {}, subs: {}, done: false,
  schedule: [{ m: [[['a', 'b'], ['c', 'd']]], rest: [] }, { m: [[['a', 'c'], ['b', 'd']]], rest: [] }], ...x });

test('كل واحد سجّل لاعب بنفس الوقت: الاثنين يبقون بترتيب التسجيل', () => {
  const b = L('a'), m = [...b, { id: 'x', paid: 0, at: 9 }], t = [...b, { id: 'y', paid: 0, at: 5 }];
  assert.deepEqual(merge3(b, m, t, true).map(e => e.id), ['a', 'y', 'x']);
  assert.ok(eq(merge3(b, m, t, true), merge3(b, t, m, false)));
});
test('دفع لاعب عند واحد وشيل لاعب ثاني عند الثاني', () => {
  const b = L('a', 'b'), m = [{ ...b[0], paid: 1 }, b[1]], t = [b[0]];
  assert.deepEqual(merge3(b, m, t, true), [{ ...b[0], paid: 1 }]);
});
test('نفس الخانة: نسخة المالك تمشي من الجهتين', () => {
  assert.equal(merge3(0, 1, 2, true), 1);
  assert.equal(merge3(0, 2, 1, false), 1);
});
test('ملعبين انسجلوا بنفس الوقت ينحفظون سوا', () => {
  const r = mergeS(S(), S({ scores: { '0_0': [10, 6] } }), S({ scores: { '1_0': [9, 7] } }), true);
  assert.deepEqual(r.scores, { '0_0': [10, 6], '1_0': [9, 7] });
});
test('نتيجة على مباراة تغيّر جدولها ما تنحسب على مباراة ثانية', () => {
  const t = S({ scores: { '1_0': [9, 7] } }), m = S(); m.schedule = [m.schedule[0], { m: [[['a', 'd'], ['b', 'c']]], rest: [] }];
  const r = mergeS(S(), m, t, true);
  assert.deepEqual(r.schedule, m.schedule);
  assert.deepEqual(r.scores, {});
});
test('بطولة شكلها خربان ما تنقبل', () => {
  assert.ok(okS(S()));
  for (const x of [{ schedule: 'x' }, { schedule: [{ m: [[['a']]], rest: [] }] }, { players: [1] }, { id: '<b>' }, { scores: null }]) assert.ok(!okS(S(x)));
});
