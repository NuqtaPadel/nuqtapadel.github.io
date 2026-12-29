/* مرسل الإشعارات docs/push-sender.gs بخدمات Google وهمية: التوقيع ينفحص بمكتبة Node، والمنع والتكرار */
import test from 'node:test';
import assert from 'node:assert/strict';
import cr from 'node:crypto';
import vm from 'node:vm';
import { src } from './load.mjs';

const sha = t => cr.createHash('sha256').update(t).digest('hex').toUpperCase(), SECRET = 'S0';
function make() {
  const props = {}, cache = {}, sent = [], boxes = { 751162: { h: sha(SECRET), g: [] }, 111111: { h: sha('S1'), g: [] } }, W = { code: 201, trig: 0 };
  const signed = b => [...b].map(x => (x > 127 ? x - 256 : x)), res = (c, t) => ({ getResponseCode: () => c, getContentText: () => t });
  const lock = { tryLock: () => true, releaseLock() {} };
  const ctx = {
    console: { log() {} }, PropertiesService: { getScriptProperties: () => ({ getProperty: k => props[k] ?? null, setProperty: (k, v) => { assert.ok(v.length < 9000, 'property size'); props[k] = v; }, setProperties: o => Object.assign(props, o) }) },
    CacheService: { getScriptCache: () => ({ get: k => cache[k] ?? null, put: (k, v) => { cache[k] = v; } }) }, LockService: { getScriptLock: () => lock },
    ScriptApp: { getProjectTriggers: () => [], newTrigger: () => ({ timeBased: () => ({ everyMinutes: () => ({ create: () => W.trig++ }) }) }) },
    ContentService: { MimeType: {}, createTextOutput: t => ({ setMimeType: () => JSON.parse(t) }) },
    Utilities: { getUuid: () => cr.randomUUID(), DigestAlgorithm: {}, Charset: {}, computeDigest: (_, t) => signed(cr.createHash('sha256').update(t).digest()), newBlob: s => ({ getBytes: () => signed(Buffer.from(s)) }),
      base64EncodeWebSafe: b => Buffer.from(b.map(x => x & 255)).toString('base64').replace(/\+/g, '-').replace(/\//g, '_') },
    UrlFetchApp: { fetch: (u, o) => { const m = /\/q\/(\d+)\?/.exec(u); if (!m) { sent.push([u, o]); return res(W.code, ''); } const b = boxes[m[1]]; return b ? res(200, JSON.stringify({ fields: { h: { stringValue: b.h }, g: { mapValue: b.g.length ? { fields: Object.fromEntries(b.g.map(k => [k, { stringValue: 'x' }])) } : {} } } })) : res(404, '{}'); } },
  };
  vm.runInNewContext(src('docs/push-sender.gs'), ctx); ctx.setup();
  return { ctx, props, sent, boxes, W, post: o => ctx.doPost({ postData: { contents: JSON.stringify(o) } }) };
}
const EP = 'https://web.push.apple.com/abcdefghijklmnop', id = i => 'r' + String(i).padStart(16, '0');

test('الطلب الجديد يرن مرة وحدة، بتوقيع صحيح وبدون أي بيانات', () => {
  const m = make(); m.boxes[751162].g = [id(1)];
  const r = m.post({ a: 'on', c: '751162', x: SECRET, ep: EP }); assert.ok(r.ok && r.k);
  m.post({ a: 'ping' }); assert.equal(m.sent.length, 0, 'القديم ما يرن');
  m.boxes[751162].g.push(id(2)); m.post({ a: 'ping' }); m.post({ a: 'ping' }); m.ctx.check(); assert.equal(m.sent.length, 1);
  const [u, o] = m.sent[0]; assert.equal(u, EP); assert.equal(o.payload, undefined);
  const [, t, k] = /^vapid t=([\w.-]+), k=([\w-]+)$/.exec(o.headers.Authorization), [h, b, s] = t.split('.'), pub = Buffer.from(k, 'base64url');
  assert.equal(pub.length, 65); assert.equal(m.ctx.doGet().pub, k);
  const key = cr.createPublicKey({ key: { kty: 'EC', crv: 'P-256', x: pub.subarray(1, 33).toString('base64url'), y: pub.subarray(33).toString('base64url') }, format: 'jwk' });
  assert.ok(cr.verify('sha256', Buffer.from(h + '.' + b), { key, dsaEncoding: 'ieee-p1363' }, Buffer.from(s, 'base64url')));
  const c = JSON.parse(Buffer.from(b, 'base64url')); assert.equal(c.aud, 'https://web.push.apple.com'); assert.ok(c.exp * 1000 - Date.now() < 864e5);
  m.boxes[751162].g = [id(2)]; m.ctx.check(); assert.equal(m.sent.length, 1, 'المسح ما يرن');
});
test('ما يسجل إلا جهاز المنظّم', () => {
  const m = make();
  assert.equal(m.post({ a: 'on', c: '751162', x: 'wrong', ep: EP }).e, 'proof');
  assert.equal(m.post({ a: 'on', c: '111111', x: 'S1', ep: EP }).e, 'box');
  assert.equal(m.post({ a: 'on', c: '751162', x: SECRET, ep: 'https://evil.example/abcdefghijkl' }).e, 'ep');
  assert.equal(m.post({ a: 'off', ep: EP, k: 'x' }).e, 'key'); assert.equal(m.props.subs, '[]');
  const { k } = m.post({ a: 'on', c: '751162', x: SECRET, ep: EP });
  assert.ok(m.post({ a: 'on', c: '111111', x: 'S1', ep: EP, k }).ok, 'رابط جديد من جهاز مسجل'); assert.equal(m.props.box, '111111'); assert.equal(JSON.parse(m.props.subs).length, 1);
  assert.ok(m.post({ a: 'off', ep: EP, k }).ok); assert.equal(m.props.subs, '[]');
});
test('الإغراق يرن مرة، والجهاز الملغي ينشال', () => {
  const m = make(); m.post({ a: 'on', c: '751162', x: SECRET, ep: EP });
  m.boxes[751162].g = Array.from({ length: 400 }, (_, i) => id(i)); m.ctx.check(); m.boxes[751162].g = Array.from({ length: 900 }, (_, i) => id(i)); m.ctx.check(); m.boxes[751162].g.push('r' + 'f'.repeat(16)); m.ctx.check(); assert.equal(m.sent.length, 2);
  m.boxes[751162].g = []; m.ctx.check(); m.W.code = 410; m.boxes[751162].g = [id(5)]; m.ctx.check(); assert.equal(m.sent.length, 3); assert.equal(m.props.subs, '[]');
});
