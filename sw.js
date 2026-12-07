// ساعة المعلم — يجعل التطبيق يعمل بلا إنترنت
// يجلب أحدث نسخة من الإنترنت دائمًا، ويستخدم النسخة المحفوظة فقط عند انقطاع الإنترنت
const CACHE = 'teacher-clock-v8';
const APP_FILES = [
  './',
  './index.html',
  './manifest.json',
  './apple-touch-icon.png',
  './icon-192.png',
  './icon-512.png',
  './icon-32.png'
];
const LUCIDE = 'https://cdn.jsdelivr.net/npm/lucide@0.460.0/dist/umd/lucide.min.js';

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await Promise.all(APP_FILES.map(async (f) => {
      try {
        const res = await fetch(f, { cache: 'reload' });
        if (res.ok) await cache.put(f, res);
      } catch (e) {}
    }));
    try { await cache.add(new Request(LUCIDE, { mode: 'cors' })); } catch (e) {}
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
  if (url.origin !== self.location.origin && req.url !== LUCIDE) return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const fresh = await fetch(req, { cache: 'no-cache' });
      if (fresh.ok) cache.put(req.mode === 'navigate' ? './index.html' : req, fresh.clone());
      return fresh;
    } catch (e) {
      const cached = await cache.match(req.mode === 'navigate' ? './index.html' : req);
      return cached || (await cache.match('./')) || Response.error();
    }
  })());
});
