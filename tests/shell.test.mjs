import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import vm from 'node:vm';
import { src } from './load.mjs';

const has = f => existsSync(new URL('../' + f, import.meta.url));

test('كل ملف في ذاكرة sw.js موجود (ملف ناقص يوقف التثبيت بدون نت)', () => {
  const list = vm.runInNewContext(src('sw.js').match(/const SHELL = (\[[^\]]+\])/)[1]);
  assert.deepEqual([...list].filter(f => f !== './' && !has(f)), []);
});

test('كل سكربت وستايل في index.html موجود ومحفوظ في sw.js', () => {
  const used = [...src('index.html').matchAll(/(?:script src|rel="stylesheet" href)="([^"]+)"/g)].map(m => m[1]);
  assert.ok(used.length > 5);
  for (const f of used) { assert.ok(has(f), f); assert.ok(src('sw.js').includes(`'${f}'`), `${f} ناقص من SHELL`); }
});

test('كل ملفات الجافاسكربت تنقرأ بدون خطأ', () => {
  for (const f of ['app.js', 'app-ux.js', 'boot.js', 'land.js', 'level.js', 'levelart.js', 'levelen.js', 'levelq.js', 'motion.js', 'partner.js', 'sched.js', 'sw.js', 'ux-kit.js']) new vm.Script(src(f), { filename: f });
});
