import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { src } from './load.mjs';

const box = { module: { exports: {} }, crypto: globalThis.crypto, btoa, atob, TextEncoder, TextDecoder, Uint8Array };
vm.runInNewContext(src('levelq.js'), box);
const L = box.module.exports;
const beginner = [1, 2, 1, 1, 1, 1, 1, 1, 2, 1, 1], club = [4, 4, 1, 2, 3, 3, 3, 3, 3, 1, 2], strong = [5, 5, 2, 3, 4, 4, 4, 4, 3, 2, 3];

// الجديد: مصفوفات [m,s] ← نص. exp = خبرة كاملة
const q = (sk, exp = [4, 4, 2], fit = 2) => [...exp.map(x => [x, 0]), ...sk, [fit, 0], [0, 0], [1, 0]];
const C = [[8, 2], [8, 1], [8, 1], [6, 0], [3, 7]], Cp = [[8, 3], [8, 2], [8, 2], [8, 0], [4, 9]], Cm = [[7, 0], [6, 0], [5, 0], [4, 0], [2, 9]], D0 = [[0, 0], [0, 0], [0, 0], [0, 0], [0, 0]];
const S = (...x) => L.level(L.pack(q(...x)));
const pB = (cat, st) => [[8, 2], [8, 2], [2, 8], [3, 2], [9, 0], [7, 0], [8, 2], [8, 3], [8, 0], [9, 0], [4, 0], [3, 0], [3, 0], [3, 0], [3, 0], [cat, 0], [st, 0]];
const pC = [[6, 0], [4, 0], [1, 0], [2, 0], [4, 0], [1, 0], [6, 0], [8, 1], [1, 0], [5, 0], [2, 0], [2, 0], [2, 0], [2, 0], [2, 0], [0, 0], [0, 0]];
const F = (p, ...x) => L.level(L.pack([...q(...x), ...p]));

test('القديم NQ1 باقي على مستواه', () => {
  assert.equal(L.level(beginner), 'D'); assert.equal(L.level(club), 'C'); assert.equal(L.level(strong), 'B'); assert.equal(L.kind(strong), 'قديم');
  assert.equal(L.level([6, 6, 4, 4, 5, 5, 5, 5, 4, 1, 1]), 'A'); assert.equal(L.level([1, 6, 4, 4, 5, 5, 5, 5, 4, 1, 1]), 'D+');
  assert.equal(L.at(strong, 'hand'), 2); assert.equal(L.at(strong, 'side'), 3); assert.equal(L.rows(club).length, 11);
});

test('المبدئي: كل مستوى يطلع من مهاراته، والخبرة سقف وما ترفع', () => {
  assert.equal(S(C), 'C'); assert.equal(S(Cp), 'C+'); assert.equal(S(Cm), 'C-'); assert.equal(S(D0), 'D');
  assert.equal(S(Cm, [5, 5, 3]), 'C-'); assert.equal(S(D0, [5, 5, 3], 3), 'D');
  assert.deepEqual([0, 1, 2, 3].map(y => S(Cp, [y, 5, 3])), ['D+', 'C-', 'C', 'C+']);
  assert.equal(S(Cp, [5, 1, 3]), 'C'); assert.equal(S(Cp, [5, 5, 0]), 'C');
});

test('الزجاج الضعيف يحد النتيجة، واللياقة الضعيفة تنزل درجة والعالية ما ترفع', () => {
  assert.equal(S([Cp[0], [2, 0], Cp[2], Cp[3], Cp[4]]), 'D+');
  assert.equal(S(C, undefined, 0), 'C-'); assert.equal(S(C, undefined, 3), 'C'); assert.equal(S(D0, undefined, 0), 'D');
});

test('الأدق: B وفوق يحتاج بطولات، ويرفع درجة وحدة بس، وينزل بدون حد', () => {
  assert.equal(F(pB(0, 0), Cp), 'C+'); assert.equal(F(pB(2, 2), Cp), 'C+'); assert.equal(F(pB(2, 3), Cp), 'B'); assert.equal(F(pB(3, 1), Cp), 'C+');
  assert.equal(F(pB(3, 2), Cp), 'B'); assert.equal(F(pB(3, 3), Cp), 'B+'); assert.equal(F(pB(4, 2), Cp), 'A'); assert.equal(F(pB(4, 2), Cp, undefined, 0), 'B+');
  assert.equal(F(pB(4, 5), C), 'C+'); assert.equal(F(pB(4, 5), Cm), 'C'); assert.equal(F(pC, Cp), 'C'); assert.equal(F(pC, C), 'C'); assert.equal(F(pB(4, 5), Cp, [0, 5, 3]), 'D+');
  const r = L.calc(L.pack([...q(Cp), ...pB(0, 0)])); assert.ok(r.need && r.full);
});

test('أول نسخة من الأدق (58 حرف) تنقري بمستواها وكلامها', () => {
  const a = L.pack([...q(Cp), ...pB(3, 3)]), o = w => a + w.toString(36) + '0'; assert.equal(a.length, 56);
  assert.ok(L.ok(o(5))); assert.equal(L.level(o(5)), L.level(a)); assert.equal(L.kind(o(5)), 'دقيق'); assert.equal(L.decode(L.message('لاعب', o(9))).a, o(9));
  assert.ok(!L.ok(a + '51') && !L.ok(a + 'b0'));
  assert.deepEqual([...L.rows(o(7)).at(-1)], ['آخر 10 مباريات', 'فاز 7']); assert.equal(L.rows(a).length, 28); assert.ok(!L.rows(a).some(r => /آخر 10/.test(r[0])));
  assert.equal(L.rows(o(5)).find(r => r[0] === 'الأخطاء السهلة')[1], '2 أو أقل'); assert.equal(L.rows(a).find(r => r[0] === 'الأخطاء السهلة')[1], 'نادرًا');
});

test('كل جواب ممكن له مستوى صحيح، والعدد الأكبر ما ينزل', () => {
  for (const [i, Q] of L.ALL.entries()) {
    if (!Q.v) continue; let last = -1;
    for (let m = 0; m <= (Q.o ? Q.o.length - 1 : 10); m++) { let low = 9;
      for (let s = 0; s <= 11; s++) if (L.okA(i, [m, s])) { const v = Q.v(m, s); assert.ok(Number.isInteger(v) && v >= 0 && v <= 5, Q.k + m + s); low = Math.min(low, v); }
      assert.ok(low < 9, Q.k + m); if (!Q.o) { assert.ok(low >= last, Q.k + m); last = low; } }
  }
});

test('أجوبة ناقصة أو غلط ما تنقبل', () => {
  const g = L.pack(q(C)); assert.ok(L.ok(g) && L.ok(L.pack([...q(C), ...pC])));
  for (const x of ['', g.slice(2), g + '00', g.replace(/^./, '9'), L.pack(q([[8, 0], ...C.slice(1)])), L.pack(q([[7, 1], ...C.slice(1)])), L.pack([...q(C), ...pB(0, 3)]), L.pack([...q(C), ...pB(3, 0)]), null, {}]) assert.ok(!L.ok(x), String(x));
});

test('الرسالة ترجع نفس الأجوبة والاسم، القديمة والجديدة', () => {
  for (const a of [club, L.pack(q(C)), L.pack([...q(Cp), ...pB(3, 3)])]) {
    const m = L.message('  لاعب   تجربة ', a);
    for (const t of [m, 'هلا، أبي أسجل 🎾\n' + m, m + '\nشكرًا', m.replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d])]) { const r = L.decode(t); assert.deepEqual(typeof a === 'string' ? r.a : [...r.a], a); assert.equal(r.name, 'لاعب تجربة'); }
    const c = L.encode(a), last = c.slice(-1) === '1' ? '2' : '1';
    for (const t of [c.slice(0, -1), c + '4', c.slice(0, -1) + last, c.slice(0, 5) + c.slice(6)]) assert.equal(L.decode(t), null, t);
    assert.equal(L.decode('الاسم: <img src=x>\n' + c).name, 'img src=x');
  }
  assert.equal(L.decode(''), null); assert.equal(L.decode('هلا'), null);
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
  const n = L.pack([...q(Cp), ...pB(3, 3)]), y = await L.seal(k.pub, id, { name: 'لاعب', a: n, t: 5 }); assert.ok(y.length < 1500);
  assert.equal((await L.open(k.key, id, y)).a, n);
  assert.equal(await L.open(k.key, id, await L.seal(k.pub, id, { name: 'لاعب', a: n.slice(1), t: 5 })), null);
});

test('الإنجليزي: كل نص يشوفه اللاعب مترجم، وما بقى عربي', () => {
  const b = { module: { exports: {} } }; vm.runInNewContext(src('levelen.js'), b); const en = b.module.exports, need = new Set([...L.G, ...Object.values(L.TX), ...L.P.filter(q => q.v).map(q => q.l)]);
  for (const Q of L.ALL) { for (const t of [Q.q, Q.h, Q.n, ...(Q.o || []), ...(Q.d || [])]) if (t) need.add(t);
    if (Q.f) for (let m = 0; m <= (Q.o ? Q.o.length - 1 : 10); m++) { const f = Q.f(m); if (f) for (const t of [f.q, f.n, ...(f.o || [])]) if (t) need.add(t); } }
  assert.deepEqual([...need].filter(t => !en[t]), []);
  assert.deepEqual(Object.values(en).filter(t => /[\u0600-\u06ff]/.test(t)), []);
  assert.deepEqual(Object.keys(en).filter(t => !need.has(t)), []);
});

test('كل سؤال له رسمة: ملف موجود، أو رسمة تنرسم مع كل جواب وبكل لغة', () => {
  const b = { module: { exports: {} } }; vm.runInNewContext(src('levelart.js'), b); const A = b.module.exports;
  for (const Q of L.ALL) { const f = A.src(Q.k);
    if (f) { const s = src(f); assert.ok(s.startsWith('<svg') && !/<script|<image|href="http/.test(s), f); continue; }
    for (const en of [false, true]) for (const m of [undefined, ...Array(Q.o ? Q.o.length : 11).keys()]) { const h = A.html(Q.k, m, en); assert.ok(h.includes('<svg') && !/NaN|undefined| style=/.test(h), Q.k + m); if (en) assert.ok(!/[\u0600-\u06ff]/.test(h), Q.k); } }
});

test('الخانة الخربانة بس تنحسب خربانة: طلب من نسخة أحدث أو أجوبته غير معروفة ما ينمسح', async () => {
  const k = await L.boxNew(), other = await L.boxNew(), id = 'r0123456789abcdef', x = await L.seal(k.pub, id, { name: 'لاعب', a: club, t: 5 });
  assert.equal(await L.junk(k.key, id, x), false);
  assert.equal(await L.junk(k.key, id, await L.seal(k.pub, id, { name: 'لاعب', a: 'zz99', t: 5 })), false);
  assert.equal(await L.junk(k.key, id, 'v2.abc.def.ghi'), false);
  for (const bad of ['', 'junk', 'v1.a.b.c', 'x'.repeat(9999), 'v2.' + 'x'.repeat(9999), null, await L.seal(other.pub, id, { name: 'لاعب', a: club, t: 5 })]) assert.equal(await L.junk(k.key, id, bad), true);
});
