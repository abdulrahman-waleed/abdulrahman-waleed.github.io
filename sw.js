/* ==========================================================
   service worker — بيخلّي الموقع يفتح من غير نت
   متلمسش الملف ده إلا لو عارف بتعمل إيه.
   لو غيّرت صور أو صفحات وعايز النسخة الجديدة تتخزّن فورًا،
   غيّر رقم النسخة اللي تحت (v1 → v2) وارفع الملف تاني.
   ========================================================== */

const CACHE = 'abw-site-v1';

/* صفحات الموقع وصوره — كله من موقعه نفسه، مفيش أي حاجة من بره */
const CORE = [
  './',
  'index.html',
  'packages.html',
  'manifest.json',
  'icon-192.png',
  'icon-512.png',
  'icon-512-maskable.png',
  'apple-touch-icon.png',
  'portrait.jpg',
  'portrait-hero.jpg',
  'cover.jpg',
  'work-1.jpg',
  'work-2.jpg',
  'work-3.jpg',
  'latest-1.jpg',
  'begin-main.jpg',
  'begin-1.jpg',
  'begin-2.jpg',
  'begin-3.jpg',
  'begin-4.jpg',
  'gbegin-main.jpg',
  'gbegin-1.jpg',
  'gbegin-2.jpg',
  'gbegin-3.jpg',
  'gbegin-4.jpg'
];

/* أول مرة: نزّل الملفات وخزّنها */
self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    /* ملف واحد مش موجود ميوقفش الباقي */
    await Promise.all(CORE.map((url) => cache.add(new Request(url, { cache: 'reload' })).catch(() => {})));
    await self.skipWaiting();
  })());
});

/* نشرة جديدة: امسح الكاش القديم وخد التحكم على طول */
self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  /* أي حاجة من موقع تاني (three.js، عدّاد الزيارات، يوتيوب) بنسيبها للنت عادي */
  if (url.origin !== self.location.origin) return;

  /* الصفحات: نجيب الجديد من النت الأول، ولو مفيش نت نفتح المخزّن */
  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE);
      try {
        /* no-cache: بيتأكد من النت إن فيه نسخة أحدث كل مرة، ولو مفيش تعديل بيرجع ٣٠٤ (رخيص) */
        const fresh = await fetch(request, { cache: 'no-cache' });
        if (fresh && fresh.ok) cache.put(request, fresh.clone());
        return fresh;
      } catch (e) {
        const hit =
          (await cache.match(request, { ignoreSearch: true })) ||
          (await cache.match('index.html')) ||
          (await cache.match('./'));
        return hit || new Response('مفيش نت ومفيش نسخة مخزّنة.', {
          status: 503,
          headers: { 'Content-Type': 'text/plain; charset=utf-8' }
        });
      }
    })());
    return;
  }

  /* الصور والملفات: من الكاش على طول، وبنحدّثها في الخلفية */
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const cached = await cache.match(request, { ignoreSearch: true });
    const network = fetch(request)
      .then((response) => {
        if (response && response.ok) cache.put(request, response.clone());
        return response;
      })
      .catch(() => null);
    if (cached) return cached;
    const fresh = await network;
    return fresh || new Response('', { status: 504 });
  })());
});
