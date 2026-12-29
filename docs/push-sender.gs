/* مرسل إشعارات نقطة (Google Apps Script، في حساب صاحب التطبيق). اللصق والنشر:
   1) script.google.com ← مشروع جديد ← الصق الملف  2) شغّل setup مرة ووافق  3) نشر ← تطبيق ويب: التنفيذ «أنا»، الوصول «أي شخص»
   4) رابط النشر ينحط في PUSH_URL داخل levelq.js
   السكربت يعد خانات صندوق الطلبات العام بس. الأسماء مشفرة وما عنده مفتاحها، والإشعار ينرسل فاضي.
   المفتاح الخاص يتولد هنا وينحفظ في خصائص السكربت، وما يطلع منه. */
var SEED = '751162', SITE = 'https://nuqtapadel.github.io';
var BOX = 'https://firestore.googleapis.com/v1/projects/nuqta-requests/databases/(default)/documents/q/';
var HOSTS = /^https:\/\/(web\.push\.apple\.com|fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|[a-z0-9-]+\.notify\.windows\.com)\/[\x21-\x7e]{10,900}$/;
var P = function () { return PropertiesService.getScriptProperties(); };

function setup() {
  var p = P();
  if (!p.getProperty('d')) {
    var d; do { d = rnd() % N; } while (d === B0);
    p.setProperties({ d: d.toString(16), box: SEED, tok: hex(sha(Utilities.getUuid() + Utilities.getUuid())), subs: '[]', seen: '[]' });
  }
  if (!ScriptApp.getProjectTriggers().some(function (t) { return t.getHandlerFunction() === 'check'; })) ScriptApp.newTrigger('check').timeBased().everyMinutes(15).create();
  check();
}
function out(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function doGet() { return out({ ok: 1, pub: pubKey() }); }
function doPost(e) {
  var o; try { o = JSON.parse(String(e.postData.contents).slice(0, 3000)); } catch (_) { return out({ ok: 0, e: 'bad' }); }
  if (o.a === 'ping') {
    // حد عام عشان الإغراق ما يخلص حصة اليوم. اللي يفوته الحد يلحقه الفحص كل ربع ساعة
    var c = CacheService.getScriptCache(), n = +(c.get('n') || 0); if (n >= 20) return out({ ok: 1 });
    c.put('n', String(n + 1), 120); check(); return out({ ok: 1 });
  }
  var L = LockService.getScriptLock(); if (!L.tryLock(15000)) return out({ ok: 0, e: 'busy' });
  try {
    var p = P(), S = JSON.parse(p.getProperty('subs') || '[]'), tok = p.getProperty('tok');
    if (typeof o.ep !== 'string' || !HOSTS.test(o.ep)) return out({ ok: 0, e: 'ep' });
    if (o.a === 'off') { if (o.k !== tok) return out({ ok: 0, e: 'key' }); p.setProperty('subs', JSON.stringify(S.filter(function (x) { return x !== o.ep; }))); return out({ ok: 1 }); }
    if (o.a !== 'on' || !/^\d{6}$/.test(o.c)) return out({ ok: 0, e: 'bad' });
    // الصندوق نفسه، أو صندوق جديد من جهاز مسجل من قبل. وفي الحالتين لازم سر الصندوق
    if (o.c !== p.getProperty('box') && o.k !== tok) return out({ ok: 0, e: 'box' });
    var f = box(o.c, 'h'); if (!f || !f.h || hex(sha(String(o.x))).toUpperCase() !== f.h.stringValue) return out({ ok: 0, e: 'proof' });
    if (o.c !== p.getProperty('box') || !S.length) p.setProperties({ box: o.c, seen: JSON.stringify(ids(o.c) || []) }); // الطلبات القديمة ما ترن
    p.setProperty('subs', JSON.stringify(S.filter(function (x) { return x !== o.ep; }).concat(o.ep).slice(-8)));
    return out({ ok: 1, k: tok });
  } finally { L.releaseLock(); }
}
function box(c, field) { var r = UrlFetchApp.fetch(BOX + c + '?mask.fieldPaths=' + field, { muteHttpExceptions: true }); return r.getResponseCode() === 200 ? JSON.parse(r.getContentText()).fields || {} : null; }
/* أكثر من 400 = إغراق: نحفظ «كثير» ونوقف الرنين لين يفضى الصندوق */
function ids(c) { var f = box(c, 'g'); if (!f) return null; var k = Object.keys(((f.g || {}).mapValue || {}).fields || {}).filter(function (x) { return /^r[0-9a-f]{16}$/.test(x); }); return k.length > 400 ? ['many'] : k; }
function check() {
  var L = LockService.getScriptLock(); if (!L.tryLock(20000)) return;
  try {
    var p = P(), S = JSON.parse(p.getProperty('subs') || '[]'); if (!S.length) return;
    var now = ids(p.getProperty('box')); if (!now) return;
    var was = JSON.parse(p.getProperty('seen') || '[]'), had = {}; was.forEach(function (x) { had[x] = 1; });
    var fresh = now.some(function (x) { return !had[x]; }) && !had.many;
    if (JSON.stringify(now) !== JSON.stringify(was)) p.setProperty('seen', JSON.stringify(now));
    if (!fresh) return;
    var dead = S.filter(function (ep) { try { var c = send(ep); if (c >= 300) console.log('push ' + c); return c === 404 || c === 410; } catch (e) { console.log(String(e)); return false; } });
    if (dead.length) p.setProperty('subs', JSON.stringify(S.filter(function (x) { return dead.indexOf(x) < 0; })));
  } finally { L.releaseLock(); }
}
function send(ep) {
  return UrlFetchApp.fetch(ep, { method: 'post', muteHttpExceptions: true, headers: { TTL: '86400', Urgency: 'high', Authorization: 'vapid t=' + jwt(/^https:\/\/[^\/]+/.exec(ep)[0]) + ', k=' + pubKey() } }).getResponseCode();
}
function jwt(aud) {
  var c = CacheService.getScriptCache(), k = 'j' + aud, t = c.get(k); if (t) return t;
  var b = b64(utf('{"typ":"JWT","alg":"ES256"}')) + '.' + b64(utf(JSON.stringify({ aud: aud, exp: Math.floor(Date.now() / 1000) + 43200, sub: SITE })));
  t = b + '.' + b64(sign(b)); c.put(k, t, 18000); return t;
}

/* ES256 على منحنى P-256، لأن Apps Script ما يوقّع به */
// محرر Apps Script ما يقبل كتابة الأرقام الكبيرة بحرف n
var B0 = BigInt(0), B1 = BigInt(1), B2 = BigInt(2), B3 = BigInt(3), B4 = BigInt(4), B8 = BigInt(8);
var H = function (s) { return BigInt('0x' + s); };
var Q = H('ffffffff00000001000000000000000000000000ffffffffffffffffffffffff'), N = H('ffffffff00000000ffffffffffffffffbce6faada7179e84f3b9cac2fc632551');
var G = [H('6b17d1f2e12c4247f8bce6e563a440f277037d812deb33a0f4a13945d898c296'), H('4fe342e2fe1a7f9b8ee7eb4a7c0f9e162bce33576b315ececbb6406837bf51f5'), B1];
function mod(a, m) { a %= m; return a < B0 ? a + m : a; }
function inv(a, m) { var r0 = m, r1 = mod(a, m), t0 = B0, t1 = B1; while (r1) { var q = r0 / r1, r = r0 - q * r1, t = t0 - q * t1; r0 = r1; r1 = r; t0 = t1; t1 = t; } return mod(t0, m); }
function dbl(p) { if (!p[2]) return p; var z2 = mod(p[2] * p[2], Q), y2 = mod(p[1] * p[1], Q), s = mod(B4 * p[0] * y2, Q), m = mod(B3 * (p[0] - z2) * (p[0] + z2), Q), x = mod(m * m - B2 * s, Q); return [x, mod(m * (s - x) - B8 * y2 * y2, Q), mod(B2 * p[1] * p[2], Q)]; }
function add(p, q) {
  if (!p[2]) return q; if (!q[2]) return p;
  var a = mod(p[2] * p[2], Q), b = mod(q[2] * q[2], Q), u = mod(p[0] * b, Q), h = mod(q[0] * a - u, Q), s = mod(p[1] * b * q[2], Q), r = mod(q[1] * a * p[2] - s, Q);
  if (!h) return r ? [B0, B1, B0] : dbl(p);
  var h2 = mod(h * h, Q), h3 = mod(h * h2, Q), v = mod(u * h2, Q), x = mod(r * r - h3 - B2 * v, Q); return [x, mod(r * (v - x) - s * h3, Q), mod(h * p[2] * q[2], Q)];
}
function mul(k) { var r = [B0, B1, B0], p = G; while (k) { if (k & B1) r = add(r, p); p = dbl(p); k >>= B1; } var z = inv(r[2], Q), z2 = mod(z * z, Q); return [mod(r[0] * z2, Q), mod(r[1] * z2 * z, Q)]; }
function rnd() { var s = ''; for (var i = 0; i < 4; i++) s += Utilities.getUuid(); return H(hex(sha(s))); }
function sign(t) {
  var d = H(P().getProperty('d')), z = H(hex(sha(t))), k, r, s;
  do { k = H(hex(sha(d.toString(16) + t + Utilities.getUuid() + Utilities.getUuid()))) % N; if (!k) continue; r = mul(k)[0] % N; s = mod(inv(k, N) * (z + r * d), N); } while (!k || !r || !s);
  return bytes(r).concat(bytes(s));
}
function pubKey() { var p = P(), v = p.getProperty('pub'); if (!v) { var q = mul(H(p.getProperty('d'))); v = b64([4].concat(bytes(q[0]), bytes(q[1]))); p.setProperty('pub', v); } return v; }
function bytes(n) { var h = n.toString(16).padStart(64, '0'), a = []; for (var i = 0; i < 64; i += 2) a.push(parseInt(h.substr(i, 2), 16)); return a; }
function sha(t) { return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, t, Utilities.Charset.UTF_8); }
function hex(b) { return b.map(function (x) { return ((x + 256) % 256).toString(16).padStart(2, '0'); }).join(''); }
function utf(s) { return Utilities.newBlob(s).getBytes(); }
function b64(b) { return Utilities.base64EncodeWebSafe(b.map(function (x) { return x > 127 ? x - 256 : x; })).replace(/=+$/, ''); }
