import test from 'node:test';
import assert from 'node:assert/strict';
import { app } from './load.mjs';

const { standings, teamStandings, openTie, mexNext } = app;
const S = (players, schedule, scores, x) => ({ players, schedule, scores, courts: 1, ...x });
const R = (a, b, rest = []) => ({ m: [[a, b]], rest });
const by = (s, id) => standings(s).arr.find(o => o.id === id);
const order = s => [...standings(s).arr].map(o => o.id).join('');

const P4 = ['a', 'b', 'c', 'd'];
const AM4 = [R(['a', 'b'], ['c', 'd']), R(['a', 'c'], ['b', 'd']), R(['a', 'd'], ['b', 'c'])];

test('النقاط: كل لاعب ياخذ نقاط فريقه، والفوز والخسارة والفارق', () => {
  const s = S(P4, AM4, { '0_0': [8, 4], '1_0': [7, 5], '2_0': [6, 6] });
  const a = by(s, 'a');
  assert.deepEqual([a.pts, a.mp, a.w, a.d, a.l, a.diff], [21, 3, 2, 1, 0, 6]);
  assert.deepEqual(P4.map(i => by(s, i).pts), [21, 19, 17, 15]);
  assert.equal(order(s), 'abcd');
  assert.equal(standings(s).arr.reduce((t, o) => t + o.pts, 0), 3 * 12 * 2, 'مجموع النقاط');
});

test('مباراة بدون نتيجة ما تنحسب', () => {
  const s = S(P4, AM4, { '0_0': [8, 4] });
  assert.equal(by(s, 'a').mp, 1);
  assert.equal(by(s, 'd').pts, 4);
});

test('عدد مباريات غير متساوي: الترتيب بالمعدل مو بالمجموع', () => {
  const s = S([...P4, 'e'], [R(['a', 'b'], ['c', 'd'], ['e']), R(['a', 'e'], ['c', 'd'], ['b'])], { '0_0': [7, 5], '1_0': [6, 6] });
  assert.equal(standings(s).eq, false);
  assert.equal(by(s, 'a').pts, 13);
  assert.equal(order(s)[0], 'b');
});

test('لعب حبي: تعادل النقاط ينحسم بالفارق ثم الفوز', () => {
  const s = S(P4, [R(['a', 'b'], ['c', 'd']), R(['a', 'c'], ['b', 'd'])], { '0_0': [10, 2], '1_0': [2, 6] });
  // a: 12 نقطة فارق +4، b: 16، c: 4، d: 8
  assert.equal(order(s), 'badc');
});

test('بطولة: تعادل النقاط ينحسم بعدد الانتصارات', () => {
  const s = S(P4, [R(['a', 'c'], ['b', 'd']), R(['a', 'd'], ['b', 'c']), R(['a', 'c'], ['b', 'd'])],
    { '0_0': [7, 5], '1_0': [7, 5], '2_0': [4, 8] }, { kind: 'tour' });
  assert.deepEqual([by(s, 'a').pts, by(s, 'b').pts, by(s, 'a').w, by(s, 'b').w], [18, 18, 2, 1]);
  assert.equal(order(s), 'dabc');
  assert.equal(openTie(s), null);
});

test('بطولة: تعادل النقاط والانتصارات ينحسم بالمواجهة المباشرة', () => {
  const s = S(['b', 'a', 'c', 'd', 'e'], [R(['a', 'c'], ['b', 'd'], ['e']), R(['a', 'e'], ['c', 'd'], ['b']), R(['b', 'e'], ['c', 'd'], ['a'])],
    { '0_0': [8, 4], '1_0': [4, 8], '2_0': [8, 4] }, { kind: 'tour' });
  assert.deepEqual([by(s, 'a').avg, by(s, 'b').avg, by(s, 'a').w, by(s, 'b').w], [6, 6, 1, 1]);
  assert.ok(order(s).indexOf('a') < order(s).indexOf('b'), 'a فاز على b مباشرة');
});

test('بطولة: النقطة الحاسمة تقفل التعادل وترفع الفايز', () => {
  const s = S(P4, AM4, { '0_0': [6, 6], '1_0': [6, 6], '2_0': [6, 6] }, { kind: 'tour' });
  const t = openTie(s);
  assert.equal(t.at, 0);
  assert.equal(t.ids.length, 4);
  s.decs = { [t.k]: ['c', 'b'] };
  assert.equal(order(s).slice(0, 2), 'cb');
  assert.equal(openTie(s), null);
});

test('بديل في البطولة: صاحب المكان ياخذ نقاط البديل، ومعدل المستوى ما يتأثر', () => {
  const s = S(P4, AM4, { '0_0': [8, 4], '1_0': [7, 5], '2_0': [6, 6] }, { kind: 'tour', subs: { 0: { a: { n: 'بديل' } } } });
  const a = by(s, 'a');
  assert.deepEqual([a.pts, a.mp, a.ab, a.smp], [21, 3, 1, 2]);
});

/* قانون التأخير: h على سجل البديل = المتأخر ياخذ نص نقاط بديله، والكسر لتحت، وبحد أعلى 7 */
const late = (sc, h = 1) => S(P4, [AM4[0]], { '0_0': sc }, { kind: 'tour', subs: { 0: { a: { n: 'بديل', w: 0, h } } } });
const pts = s => P4.map(i => by(s, i).pts);

test('تأخير: 14–2 يعطي المتأخر 7 والشريك 14 وكل خصم 2', () => assert.deepEqual(pts(late([14, 2])), [7, 14, 2, 2]));
test('تأخير: 8–8 يعطي المتأخر 4 والباقي 8', () => assert.deepEqual(pts(late([8, 8])), [4, 8, 8, 8]));
test('تأخير: 16–0 يوقف عند الحد الأعلى 7', () => assert.deepEqual(pts(late([16, 0])), [7, 16, 0, 0]));
test('تأخير: الكسر ينزل لتحت (9–7 يعطي 4)', () => assert.deepEqual(pts(late([9, 7])), [4, 9, 7, 7]));
test('تأخير: المتأخر في الفريق الثاني ياخذ نص نقاط فريقه هو', () => {
  const s = S(P4, [AM4[0]], { '0_0': [4, 12] }, { kind: 'tour', subs: { 0: { d: { n: 'بديل', w: 0, h: 1 } } } });
  assert.deepEqual(pts(s), [4, 4, 12, 6]);
});
test('تأخير: البطولات القديمة (بدون h) تبقى نتايجها كاملة', () => assert.deepEqual(pts(late([14, 2], 0)), [14, 14, 2, 2]));
test('المنسحب ما ياخذ نقاط حتى لو على سجله h', () => {
  const s = late([14, 2]);
  s.subs[0].a.w = 1;
  assert.deepEqual([by(s, 'a').pts, by(s, 'a').out], [0, 1]);
});

test('فرق ثابتة: الفوز أولًا ثم الفارق', () => {
  const A = ['a', 'b'], B = ['c', 'd'], C = ['e', 'f'];
  const s = { mode: 'fixed', teams: [A, B, C], schedule: [R(A, B, C), R(B, C, A), R(A, C, B)], scores: { '0_0': [7, 5], '1_0': [12, 0], '2_0': [7, 5] } };
  const { arr } = teamStandings(s);
  assert.deepEqual([...arr].map(o => o.team[0]), ['a', 'c', 'e']);
  assert.equal(arr[0].w, 2);
  assert.ok(arr[1].pts > arr[0].pts, 'الثاني نقاطه أكثر لكن فوزه أقل');
});

test('مكسيكانو: الجولة الجاية من الترتيب الحالي', () => {
  const s = S(P4, [R(['a', 'b'], ['c', 'd']), R(['a', 'c'], ['b', 'd'])], { '0_0': [8, 4], '1_0': [7, 5] }, { fmt: 'mex' });
  assert.equal(order(s), 'abcd');
  assert.equal(JSON.stringify(mexNext(s).m), '[[["a","d"],["b","c"]]]');
});
