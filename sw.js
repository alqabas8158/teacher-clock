// ساعة المعلم — يجعل التطبيق يعمل بلا إنترنت بعد أول فتح
// عند تعديل التطبيق مستقبلًا غيّري رقم الإصدار هنا ليصل التحديث للأجهزة
const CACHE = 'teacher-clock-v3';
const APP_FILES = [
  './',
  './index.html',
  './manifest.json',
  './icons/apple-touch-icon.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-32.png'
];
const LUCIDE = 'https://cdn.jsdelivr.net/npm/lucide@0.460.0/dist/umd/lucide.min.js';

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(APP_FILES);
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

  // صفحة التطبيق: نجرّب الإنترنت أولًا (لتصل التحديثات)، وإن لم يتوفر نفتح النسخة المحفوظة
  if (req.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        const fresh = await fetch(req);
        const cache = await caches.open(CACHE);
        cache.put('./index.html', fresh.clone());
        return fresh;
      } catch (e) {
        return (await caches.match('./index.html')) || (await caches.match('./'));
      }
    })());
    return;
  }

  // ملفات التطبيق ومكتبة الأيقونات: من المحفوظ أولًا ثم الإنترنت
  if (url.origin === self.location.origin || req.url === LUCIDE) {
    event.respondWith((async () => {
      const cached = await caches.match(req);
      if (cached) return cached;
      try {
        const res = await fetch(req);
        if (res.ok) (await caches.open(CACHE)).put(req, res.clone());
        return res;
      } catch (e) {
        return cached || Response.error();
      }
    })());
  }
  // الجرس مُولَّد داخل التطبيق فلا يحتاج إنترنت
});
