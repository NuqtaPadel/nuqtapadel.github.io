import test from 'node:test';
import assert from 'node:assert/strict';
import { app } from './load.mjs';

const { pmText, pmIds } = app;
const names = { a: 'علي', b: 'باقر', c: 'حسن', d: 'حسين', e: 'صادق' };
const R = (a, b, rest = []) => ({ m: [[a, b]], rest });
const S = x => ({ names, players: ['a', 'b', 'c', 'd', 'e'], scores: {}, courts: 1, mode: 'rot', fmt: 'am', ...x });
const AM = [R(['a', 'b'], ['c', 'd'], ['e']), R(['a', 'c'], ['b', 'e'], ['d']), R(['b', 'c'], ['d', 'e'], ['a'])];

test('لعب حبي: رسالة اللاعب فيها جولاته وراحاته، وما تقول بطولة', () => {
  const t = pmText(S({ schedule: AM }), 'a');
  assert.match(t, /هذا جدولك في لعب حبي · 24 ديسمبر/);
  assert.match(t, /الجولة 1 · ملعب 1\nمعك: باقر · ضدك: حسن وحسين/);
  assert.match(t, /الجولة 3 · راحة/);
  assert.doesNotMatch(t, /بطولة|مرتين|تتركب/);
});

test('مكسيكانو: الرسالة توضح أن باقي الجولات ما تركبت', () => {
  const t = pmText(S({ fmt: 'mex', total: 5, schedule: AM.slice(0, 1) }), 'a');
  assert.match(t, /باقي 4 جولات، تتركب حسب الترتيب أول بأول/);
  assert.doesNotMatch(t, /الجولة 2/);
});

test('اللي انضم متأخر ما تنكتب له راحة في جولات قبل حضوره، واللي راح ما يطلع في القائمة', () => {
  const s = S({ active: ['b', 'c', 'd', 'e'], schedule: [R(['a', 'b'], ['c', 'd']), R(['b', 'c'], ['d', 'e'])] });
  assert.doesNotMatch(pmText(s, 'e'), /الجولة 1/);
  assert.equal([...pmIds(s)].includes('a'), false);
});

test('البطولة: نص الرسالة ما تغيّر', () => {
  const s = S({ kind: 'tour', name: 'نقطة', schedule: [AM[0], R(['a', 'e'], ['c', 'b'], ['d']), AM[2]] });
  assert.equal(pmText(s, 'a'), 'هلا علي 👋 هذا جدولك في نقطة:\n\nالجولة 1 · ملعب 1\nمعك: باقر · ضدك: حسن وحسين\n\nالجولة 2 · ملعب 1\nمعك: صادق · ضدك: حسن وباقر\n\nالجولة 3 · راحة\n\nبتلعب مع 2 شركاء مختلفين، وبتواجه حسن مرتين.\nبالتوفيق 🎾');
});

test('رسالة القوانين: فيها قانون التأخير ونقل المكان عن طريق المنظمين', () => {
  const t = app.TPL0.rules;
  assert.match(t, /نص نقاط البديل، والكسر ينزل لتحت، والحد الأعلى 7/);
  assert.match(t, /بلّغنا قبل {آخر_موعد}/);
  assert.match(t, /ننقل له مكانك ونرجّع لك المبلغ/);
  assert.doesNotMatch(t, /تقدر تعطي مقعدك/);
});
