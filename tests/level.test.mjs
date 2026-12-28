import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { src } from './load.mjs';

const box = { module: { exports: {} }, crypto: globalThis.crypto, btoa, atob, TextEncoder, TextDecoder, Uint8Array };
vm.runInNewContext(src('levelq.js'), box);
const L = box.module.exports;
const beginner = [1, 2, 1, 1, 1, 1, 1, 1, 2, 1, 1], club = [4, 4, 1, 2, 3, 3, 3, 3, 3, 1, 2], strong = [5, 5, 2, 3, 4, 4, 4, 4, 3, 2, 3];

test('لاعبين معروفين: مبتدئ D، لاعب أسبوعي C، قوي B', () => {
  assert.equal(L.level(beginner), 'D'); assert.equal(L.level(club), 'C'); assert.equal(L.level(strong), 'B');
  assert.equal(L.level([6, 6, 4, 4, 5, 5, 5, 5, 4, 1, 1]), 'A');
});

test('اليد والجهة ما يغيرون المستوى، واللياقة لحالها ما ترفع المبتدئ لـC', () => {
  for (const h of [1, 2]) for (const s of [1, 2, 3]) assert.equal(L.score([...club.slice(0, 9), h, s]), L.score(club));
  assert.ok(L.score([...beginner.slice(0, 8), 4, 1, 1]) - L.score([...beginner.slice(0, 8), 1, 1, 1]) <= 3.001);
});

test('جواب أعلى ما ينزل المستوى، وأقل من 3 شهور ما يتعدى D+', () => {
  L.Q.slice(0, 9).forEach((q, i) => { let last = -1; q.o.forEach((_, k) => { const a = [...club]; a[i] = k + 1; assert.ok(L.score(a) > last); last = L.score(a); }); });
  assert.equal(L.level([1, 6, 4, 4, 5, 5, 5, 5, 4, 1, 1]), 'D+');
});

test('الرسالة ترجع نفس الأجوبة والاسم، حتى لو تغيرت الأرقام أو انحاطت وسط كلام', () => {
  const m = L.message('  لاعب   تجربة ', club);
  assert.ok(m.startsWith('الاسم:'));
  assert.ok(m.includes('المستوى: \u2066C\u2069'));
  for (const t of [m, 'هلا، أبي أسجل في بطولات نقطة 🎾\n' + m, 'السلام عليكم\n' + m + '\nشكرًا', m.replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]).replace('NQ١', 'NQ1')]) {
    const r = L.decode(t); assert.deepEqual([...r.a], club); assert.equal(r.name, 'لاعب تجربة');
  }
});

test('رمز ناقص أو مغيّر أو غير موجود يرجع null، والاسم ما يدخل وسوم', () => {
  const c = L.encode(club);
  for (const t of ['', 'هلا', c.slice(0, -1), c + '4', c.slice(0, 4) + '9' + c.slice(5), c.replace(/^NQ1-4/, 'NQ1-3')]) assert.equal(L.decode(t), null, t);
  assert.equal(L.decode('الاسم: <img src=x>\n' + c).name, 'img src=x');
});

test('صفحة اللاعب: ملفاتها موجودة في sw.js وبدون سكربت داخلي', () => {
  const h = src('level.html');
  for (const f of ['level.html', ...[...h.matchAll(/(?:script src|rel="stylesheet" href)="([^"]+)"/g)].map(m => m[1])]) assert.ok(src('sw.js').includes(`'${f}'`), f);
  assert.ok(!/<script(?! src)|<style| style=| on\w+=/.test(h + src('level.js').replace(/on\w+=function/g, '')));
  assert.match(src('sw.js'), /level\.html'\s*:\s*'index\.html'/);
});

test('الطلب المشفر: يفتحه مفتاح المنظّم بس، وأي تغيير فيه أو في خانته يرجع null', async () => {
  const k = await L.boxNew(), other = await L.boxNew(), id = 'r0123456789abcdef', x = await L.seal(k.pub, id, { name: 'لاعب <b>', a: club, t: 5 });
  assert.ok(!x.includes('لاعب') && x.length < 1500);
  const r = await L.open(k.key, id, x);
  assert.deepEqual({ ...r, a: [...r.a] }, { id, dev: id, name: 'لاعب b', a: club, t: 5 });
  assert.equal(await L.open(other.key, id, x), null);
  assert.equal(await L.open(k.key, 'r0123456789abcdee', x), null);
  for (const bad of ['', 'v1.a.b.c', x.slice(0, -6) + 'AAAA==', 'x'.repeat(9999), null]) assert.equal(await L.open(k.key, id, bad), null);
  assert.equal(await L.open(k.key, id, await L.seal(k.pub, id, { name: '', a: club, t: 5 })), null);
  assert.equal(await L.open(k.key, id, await L.seal(k.pub, id, { name: 'لاعب', a: [9, ...club.slice(1)], t: 5 })), null);
});
