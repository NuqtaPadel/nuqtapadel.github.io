import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { src } from './load.mjs';

const make = (fetch, store = {}) => {
  const box = { module: { exports: {} }, crypto: globalThis.crypto, btoa, atob, TextEncoder, TextDecoder, Uint8Array, fetch,
    localStorage: { getItem: k => k in store ? store[k] : null, setItem: (k, v) => { store[k] = v; } } };
  vm.runInNewContext(src('levelq.js'), box);
  return box.module.exports;
};
const plain = x => JSON.parse(JSON.stringify(x));
const wait = () => new Promise(r => setTimeout(r, 5));

test('صندوق العد غير صندوق الطلبات، ويبدا بصفر', () => {
  assert.equal(make().ctBox('751162'), '051162');
});

test('الجمع: المجمّع القديم + الجديد، والخربان ينترك', () => {
  const L = make(), g = { t: '{"261228":[10,6,2],"bad":[1,1,1],"261227":["x",-1,3]}', o261229aaaaaaaa: '', o261229bbbbbbbb: '', f261229aaaaaaaa: '', s261228cccccccc: '', zz: '', o26aaaaaaaa: '' };
  const Z = { all2: [0, 0, 0, 0, 0, 0, 0, 0], days2: {} };
  assert.deepEqual(plain(L.ctSum(g)), { all: [12, 7, 6], days: { 261228: [10, 6, 3], 261227: [0, 0, 3], 261229: [2, 1, 0] }, ...Z });
  assert.deepEqual(plain(L.ctSum({ t: '<x>' })), { all: [0, 0, 0], days: {}, ...Z });
  const n = plain(L.ctSum({ t2: '{"261230":[4,3,2,1,0,0,5,0]}', a261230aaaaaaaa: '', w261230aaaaaaaa: '', h261230bbbbbbbb: '', q261230bbbbbbbb: '' })); assert.deepEqual(n.all2, [5, 3, 2, 1, 1, 1, 5, 0]); assert.deepEqual(n.all, [0, 0, 0]);
  assert.deepEqual(plain(L.ctSum({ t: 'null' }).all), [0, 0, 0]);
});

test('الجوال ينحسب مرة وحدة لكل خطوة، وبدون أي بيانات عنه', async () => {
  const sent = [], store = {}, f = async (u, o) => { sent.push([u, o]); return { ok: true, status: 200 }; };
  let L = make(f, store); L.visit('751162', ['o']); L.visit('751162', ['o']); await wait();
  L = make(f, store); L.visit('751162', ['o', 'f']); await wait(); L.visit('751162', ['o', 'f']); await wait();
  assert.equal(sent.length, 2);
  assert.match(sent[0][0], /\/q\/051162\?updateMask\.fieldPaths=g\.o\d{6}[0-9a-f]{8}&/); assert.match(sent[1][0], /g\.f\d{6}/);
  assert.match(sent[0][0], /currentDocument\.exists=true/);
  assert.match(sent[0][1].body, /^\{"fields":\{"g":\{"mapValue":\{"fields":\{"o\d{6}[0-9a-f]{8}":\{"stringValue":""\}\}\}\}\}\}$/);
  L.visit('123456', ['o']); await wait(); assert.equal(sent.length, 3, 'رابط جديد يبدا من جديد');
});

test('لو فشل العد يعيد بنفس الخانة، و403 ما يعني انحسب إلا إذا الخانة موجودة فعلًا', async () => {
  const urls = []; let st = 503, there = null;
  const f = async (u, o) => { if (!o || !o.method) return { ok: !!there, status: there ? 200 : 404, json: async () => ({ fields: { g: { mapValue: { fields: there } } } }) }; urls.push(u.split('?')[1]); if (!st) throw new Error('net'); return { ok: st === 200, status: st }; };
  const L = make(f), go = async () => { L.visit('751162', ['o']); await wait(); };
  await go(); st = 0; await go(); st = 403; await go(); there = {}; await go();
  assert.equal(urls.length, 4, 'صندوق ناقص أو خانة ناقصة: يعيد');
  there = { [/g\.(\w+)/.exec(urls[0])[1]]: { stringValue: '' } }; await go(); await go();
  assert.equal(urls.length, 5); assert.equal(new Set(urls).size, 1);
});
