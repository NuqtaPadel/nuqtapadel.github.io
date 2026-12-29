import test from 'node:test';
import assert from 'node:assert/strict';
import { app, ctx } from './load.mjs';

const N = ['علي', 'باقر', 'حسن', 'حسين', 'صادق'];
ctx.roster.push(...N.map((name, i) => ({ id: 'p' + i, name })));
const list = (n, cap, tpl) => {
  ctx.PP = { title: 'بطولة نقطة', date: '2027-01-02', time: '7:00 مساءً', venue: 'رك بادل', fee: '50 ريال', players: String(cap) };
  ctx.group = { tpl, reg: { list: N.slice(0, n).map((_, i) => ({ id: 'p' + i, paid: i % 2 === 0 })) } };
  return app.fillTpl(app.tpls().list, null);
};
const HEAD = '*بطولة نقطة* 🎾\n📅 السبت 2 يناير، 7:00 مساءً\n📍 رك بادل\n\n';
const END = '\n\nللتسجيل أرسل لي خاص.';

test('العدد ما اكتمل: كل المسجلين مرقمين بترتيب التسجيل، بدون قسم احتياط', () => {
  assert.equal(list(3, 4), HEAD + '*المسجلين:*\n1. علي\n2. باقر\n3. حسن' + END);
});

test('العدد اكتمل بالضبط: ما يطلع احتياط', () => {
  assert.doesNotMatch(list(4, 4), /الاحتياط/);
});

test('اللي بعد عدد البطولة يطلع تحت الاحتياط بترقيم جديد', () => {
  assert.equal(list(5, 3), HEAD + '*المسجلين:*\n1. علي\n2. باقر\n3. حسن\n\n*الاحتياط:*\n1. حسين\n2. صادق' + END);
});

test('ما تكشف السعر ولا الدفع ولا عدد المقاعد', () => {
  assert.doesNotMatch(list(3, 4), /ريال|دفع|مقعد|مقاعد|باقي/);
});

test('ما فيه مسجلين: تقول إن القائمة فاضية', () => {
  assert.equal(list(0, 4), HEAD + '*المسجلين:*\nما فيه مسجلين للحين' + END);
});

test('النص المعدّل يحافظ على الأسماء التلقائية', () => {
  assert.equal(list(2, 1, { list: 'اللستة\n{المسجلين}\n{الاحتياط}\nحياكم' }), 'اللستة\n1. علي\n*الاحتياط:*\n1. باقر\nحياكم');
});
