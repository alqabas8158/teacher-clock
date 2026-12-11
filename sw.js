// ساعة المعلم — تشغيل سريع وبلا إنترنت
// يحاول جلب أحدث نسخة لمدة ٣ ثوانٍ؛ إن تأخر الإنترنت يفتح فورًا من النسخة المحفوظة ويُحدّثها في الخلفية
const CACHE = 'teacher-clock-v23';
const WAIT_MS = 3000;
const APP_FILES = [
  './',
  './index.html',
  './manifest.json',
  './apple-touch-icon.png',
  './icon-192.png',
  './icon-512.png',
  './icon-32.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await Promise.all(APP_FILES.map(async (f) => {
      try {
        const res = await fetch(f, { cache: 'reload' });
        if (res.ok) await cache.put(f, res);
      } catch (e) {}
    }));
    self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (/\.(mp4|mov|webm)$/i.test(url.pathname)) return; // الفيديو يُترك للمتصفح

  const key = req.mode === 'navigate' ? './index.html' : req;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const cached = await cache.match(key) || (req.mode === 'navigate' ? await cache.match('./') : undefined);

    const network = fetch(req, { cache: 'no-cache' }).then((res) => {
      if (res.ok) cache.put(key, res.clone());
      return res;
    });
    event.waitUntil(network.catch(() => {}));

    if (!cached) {
      try { return await network; } catch (e) { return Response.error(); }
    }
    const timeout = new Promise((resolve) => setTimeout(() => resolve(cached), WAIT_MS));
    try {
      return await Promise.race([network, timeout]);
    } catch (e) {
      return cached;
    }
  })());
});

// لمس إشعار الحصة يفتح التطبيق
self.addEventListener('notificationclick', (event) => {
  event.waitUntil((async () => {
    const list = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const c of list) { if ('focus' in c) return c.focus(); }
    if (self.clients.openWindow) return self.clients.openWindow('./');
  })());
});
