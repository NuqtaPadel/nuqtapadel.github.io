/* فتح سريع وبدون نت (من sw-template.js): الشبكة أولًا، ولو ما ردّت خلال ثانيتين يفتح من الذاكرة. غيّر V مع كل نشر */
const V = 'padel-v86';
const SHELL = ['./', 'index.html', 'ux-kit.css', 'ux-kit.js', 'app.css', 'motion.js', 'app-ux.js', 'app.js', 'boot.js', 'land.js', 'sched.js', 'levelq.js', 'partner.js', 'level.html', 'level.css', 'level.js', 'levelart.js', 'levelen.js', 'manifest.webmanifest', 'thmanyah-sans-regular.woff2', 'thmanyah-sans-bold.woff2', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(SHELL.map(u => new Request(u, {cache: 'reload'})))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('padel-') && k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
const SHELL_URLS = new Set(SHELL.map(u => new URL(u, self.location).href.replace(/[?#].*$/, '')));
const fromMem = new Set();
const CACHE_HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com', 'www.gstatic.com'];
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  if (u.origin === location.origin) {
    const shell = SHELL_URLS.has(u.origin + u.pathname);
    const net = fetch(new Request(e.request.url, {cache: 'no-cache', credentials: 'same-origin'})).then(r => { if (r.ok && !shell) { const c = r.clone(); e.waitUntil(caches.open(V).then(x => x.put(e.request, c))); } return r; });
    const cached = () => caches.match(e.request, {ignoreSearch: true}).then(r => r || (e.request.mode === 'navigate' ? caches.match(/\/level(\.html)?$/.test(u.pathname) ? 'level.html' : 'index.html') : undefined));
    e.waitUntil(net.catch(() => {}));
    const nav = e.request.mode === 'navigate';
    if (!nav && fromMem.has(e.clientId)) { e.respondWith(cached().then(r => r || net)); return; }
    e.respondWith(new Promise(res => {
      let done = false; const ok = r => { if (!done) { done = true; res(r); } };
      const mem = r => { if (nav && !done) fromMem.add(e.resultingClientId); ok(r); };
      const t = setTimeout(() => cached().then(r => { if (r) mem(r); }), 2000);
      net.then(r => { clearTimeout(t); ok(r); }, () => { clearTimeout(t); cached().then(r => r ? mem(r) : ok(Response.error())); });
    }));
  } else if (CACHE_HOSTS.includes(u.hostname)) {
    e.respondWith(caches.match(e.request).then(r => r || fetch(e.request).then(res => { const c = res.clone(); caches.open(V).then(x => x.put(e.request, c)); return res; })));
  }
});
/* إشعار طلب جديد: يوصل فاضي من المرسل، والاسم ينقرا هنا من الصندوق المشفر. لو تعذر، يطلع بدون اسم (الآيفون يلغي الإشعارات لو ما عرضنا شي) */
importScripts('levelq.js');
async function newest() {
  const x = await LVQ.pushBox(); if (!x) return null;
  const r = await fetch(LVQ.base(x.fb) + x.c + '?mask.fieldPaths=g', {cache: 'no-store'}), g = (((await r.json()).fields.g.mapValue) || {}).fields || {};
  const L = (await Promise.all(Object.entries(g).filter(([k]) => /^r[0-9a-f]{16}$/.test(k)).slice(0, 200).map(([k, v]) => LVQ.open(x.key, k, v.stringValue)))).filter(Boolean);
  return L.sort((a, b) => b.t - a.t)[0] || null;
}
self.addEventListener('push', e => e.waitUntil((async () => {
  let r = null; try { r = await Promise.race([newest(), new Promise(z => setTimeout(z, 6000))]); } catch (_) {}
  await self.registration.showNotification('طلب تسجيل جديد', {body: r ? `${r.name} · المستوى \u2066${LVQ.level(r.a)}\u2069` : 'لاعب أرسل بياناته. افتح التسجيل وشوفه.', icon: 'icon-192.png', tag: r ? r.id : 'req', lang: 'ar', dir: 'rtl'});
})()));
self.addEventListener('notificationclick', e => { e.notification.close(); e.waitUntil((async () => {
  const L = await self.clients.matchAll({type: 'window', includeUncontrolled: true}), c = L.find(w => !/\/level(\.html)?$|[?&](w|join)=/.test(w.url));
  if (c) { await c.focus(); c.postMessage('open-reg'); } else await self.clients.openWindow('./?open=reg');
})()); });
