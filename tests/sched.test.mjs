import test from 'node:test';
import assert from 'node:assert/strict';
import { sched, app } from './load.mjs';

const { genSchedule, schedHistory, mexRound } = sched;
const ids = n => Array.from({ length: n }, (_, i) => 'p' + i);
const TRIES = 200; // أقل من التطبيق (250–600) عشان السرعة؛ المحاولات الأكثر تعطي جدولًا أفضل
const gap = v => Math.max(...v) - Math.min(...v);

/* كل لاعب مرة وحدة في الجولة: يا يلعب يا يرتاح */
function checkRounds(rounds, players, courts) {
  rounds.forEach((r, i) => {
    const all = [...r.m.flat(2), ...r.rest];
    assert.equal(r.m.length, courts, `جولة ${i + 1}: عدد الملاعب`);
    assert.deepEqual([...all].sort(), [...players].sort(), `جولة ${i + 1}: لاعب ناقص أو مكرر`);
  });
}

for (const [n, courts] of [[4, 1], [5, 1], [6, 1], [7, 1], [8, 1], [8, 2], [9, 2], [10, 2], [11, 2], [12, 2], [12, 3]]) {
  test(`أمريكانو: ${n} لاعبين على ${courts} ملعب`, () => {
    const P = ids(n), R = app.defaultRounds(n, courts);
    for (let k = 0; k < 2; k++) {
      const { rounds } = genSchedule(P, courts, R, TRIES);
      assert.equal(rounds.length, R);
      checkRounds(rounds, P, courts);
      const h = schedHistory(rounds);
      assert.ok(Math.max(...Object.values(h.part)) === 1, 'شريك تكرر');
      assert.equal(gap(P.map(i => h.rc[i] || 0)), 0, 'الراحات غير متساوية');
      for (let i = 1; i < R; i++)
        assert.ok(!rounds[i].rest.some(p => rounds[i - 1].rest.includes(p)), 'راحتين ورا بعض');
    }
  });
}

test('تكملة جدول: الجولات الباقية تحسب الشركاء والراحات السابقة', () => {
  const P = ids(7), first = genSchedule(P, 1, 3).rounds;
  const rest = genSchedule(P, 1, 4, null, schedHistory(first)).rounds, all = [...first, ...rest];
  checkRounds(all, P, 1);
  const h = schedHistory(all);
  assert.equal(gap(P.map(i => h.rc[i] || 0)), 0);
  assert.equal(Math.max(...Object.values(h.part)), 1);
});

test('مكسيكانو: أربعة لاعبين، الأول والرابع ضد الثاني والثالث، والراحة لأقل واحد ارتاح', () => {
  assert.equal(JSON.stringify(mexRound(['a', 'b', 'c', 'd'], 1, {}, [])), '{"m":[[["a","d"],["b","c"]]],"rest":[]}');
  const r = mexRound(['a', 'b', 'c', 'd', 'e'], 1, { a: 1, b: 1, c: 0, d: 1, e: 1 }, []);
  assert.deepEqual([...r.rest], ['c']);
});

test('مكسيكانو: 16 لاعب، الأول مع الأخير ضد الثاني مع قبل الأخير، والثالث ضد الرابع، وهكذا', () => {
  const r = mexRound(ids(16).map((_, i) => i + 1), 4, {}, []);
  assert.equal(JSON.stringify(r.m), '[[[1,16],[2,15]],[[3,14],[4,13]],[[5,12],[6,11]],[[7,10],[8,9]]]');
});

test('مكسيكانو: اللي يرتاح يطلع أول، وبعدين الأول مع الأخير من اللي يلعبون', () => {
  const rc = Object.fromEntries(ids(10).map(i => [i, 1])); rc.p0 = 0; rc.p9 = 0;
  const r = mexRound(ids(10), 2, rc, []);
  assert.deepEqual([...r.rest].sort(), ['p0', 'p9']);
  assert.equal(JSON.stringify(r.m), '[[["p1","p8"],["p2","p7"]],[["p3","p6"],["p4","p5"]]]');
});

test('فرق ثابتة: كل فريق يقابل كل فريق مرة وحدة', () => {
  for (const [T, c] of [[3, 1], [4, 1], [4, 2], [5, 2], [6, 3]]) {
    const teams = Array.from({ length: T }, (_, i) => ['a' + i, 'b' + i]), seen = {};
    app.genFixed(teams, c, null).forEach(r => {
      assert.equal(new Set([...r.m.flat(2), ...r.rest]).size, T * 2);
      r.m.forEach(([a, b]) => { const k = [a[0], b[0]].sort().join('|'); seen[k] = (seen[k] || 0) + 1; });
    });
    assert.equal(Object.keys(seen).length, T * (T - 1) / 2, `${T} فرق`);
    assert.ok(Object.values(seen).every(v => v === 1), `${T} فرق: مواجهة تكررت`);
  }
});
