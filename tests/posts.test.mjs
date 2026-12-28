/* حسابات بوستات «مشوار الفائز» و«صراع الصدارة» و«أكبر قفزة»: لازم تطابق الترتيب الرسمي */
import test from 'node:test';
import assert from 'node:assert/strict';
import { app, sched } from './load.mjs';

const make = (n, courts, rounds, seed, x = {}) => {
  let q = seed; const rnd = () => (q = q * 48271 % 2147483647) / 2147483647;
  const ids = Array.from({ length: n }, (_, i) => 'p' + i), scores = {};
  const schedule = sched.genSchedule(ids, courts, rounds, 40).rounds.map(r => ({ m: r.m, rest: r.rest }));
  schedule.forEach((r, ri) => r.m.forEach((_, mi) => { const a = Math.floor(rnd() * 17); scores[ri + '_' + mi] = [a, 16 - a]; }));
  return { kind: 'tour', mode: 'rot', count: 'pts', points: 16, players: ids, active: ids, names: Object.fromEntries(ids.map(i => [i, i])), schedule, scores, subs: {}, done: true, ...x };
};
const cases = [[8, 2, 7], [10, 2, 10], [12, 3, 7], [16, 4, 8]].flatMap(([n, c, r]) => [3, 11, 29].map(s => [n, c, r, s]));

test('مشوار الفائز: مجموع الجولات = نقاط الفائز في الترتيب', () => {
  for (const [n, c, r, s] of cases) for (const kind of ['tour', 'friendly']) {
    const S = make(n, c, r, s, { kind }), { w, rows } = app.winRuns(S);
    assert.equal(w.id, app.standings(S).arr[0].id);
    assert.equal(rows.at(-1).sum, w.pts); assert.equal(rows.filter(x => !x.rest).length, w.mp);
  }
});
test('مشوار الفائز: جولة لعبها بديل تنحسب بقانون النص', () => {
  const S = make(8, 2, 7, 3), id = app.winRuns(S).w.id;
  for (let ri = 0; ri < 7; ri++) {
    const X = { ...S, subs: { [ri]: { [id]: { n: 'بديل', h: 1 } } } }, V = app.winRuns(X);
    assert.equal(V.rows.at(-1).sum, V.w.pts);
  }
});
test('مشوار الفائز: الفرق الثابتة والبطولة الناقصة', () => {
  const ids = ['a', 'b', 'c', 'd', 'e', 'f'], teams = [['a', 'b'], ['c', 'd'], ['e', 'f']];
  const S = { kind: 'friendly', mode: 'fixed', count: 'pts', points: 16, players: ids, active: ids, names: {}, teams, subs: {}, schedule: [{ m: [[teams[0], teams[1]]], rest: teams[2] }, { m: [[teams[2], teams[0]]], rest: teams[1] }, { m: [[teams[1], teams[2]]], rest: teams[0] }], scores: { '0_0': [10, 6], '1_0': [4, 12] } };
  const V = app.winRuns(S); assert.deepEqual([...V.w.team], ['a', 'b']); assert.equal(V.rows.at(-1).sum, 22); assert.equal(V.rows.length, 2);
  assert.equal(app.rankRuns(S).fin.length, 3);
});
test('صراع الصدارة: آخر نقطة = الترتيب النهائي، وكل جولة فيها متصدر', () => {
  for (const [n, c, r, s] of cases) {
    const S = make(n, c, r, s), { R, fin, P } = app.rankRuns(S);
    fin.forEach((o, i) => assert.equal(P[o.id].at(-1), i + 1));
    R.forEach((_, k) => assert.ok(fin.some(o => P[o.id][k] === 1)));
  }
});
test('أكبر قفزة: ما فيه أحد صعد أكثر منها', () => {
  for (const [n, c, r, s] of cases) {
    const S = make(n, c, r, s), L = app.bigJumps(S), { fin, P } = app.rankRuns(S);
    const best = Math.max(...fin.map((o, i) => Math.max(...P[o.id].filter(Boolean)) - (i + 1)));
    assert.equal(L.length ? L[0].d : 0, best);
    L.forEach(x => { assert.equal(x.from - x.to, x.d); assert.equal(P[x.id][app.rankRuns(S).R.indexOf(x.ri)], x.from); });
  }
});
