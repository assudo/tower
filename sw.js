// =======================================================
// 👇 UPDATE KARNE KE LIYE SIRF YE VERSION NUMBER BADLEIN 👇
// =======================================================
const APP_VERSION = 'v1.0.0';
const CACHE_NAME = `tower-stack-cache-${APP_VERSION}`;

// Wo saari files jo offline khelne ke liye save hongi
const ASSETS_TO_CACHE = [
  './',
  './index.html',
  './manifest.json'
  // Agar aapke paas alag se CSS, JS ya Images hain to yahan add karein:
  // './style.css',
  // './script.js',
  // './icon-192.png'
];

// 1. INSTALL EVENT: Pehli baar visit par sara data cache mein save karein
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(ASSETS_TO_CACHE);
    }).then(() => {
      // Naye version ko turant activate karne ke liye
      return self.skipWaiting();
    })
  );
});

// 2. ACTIVATE EVENT: Version badalne par purana cache delete karein
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cache) => {
          if (cache !== CACHE_NAME && cache.startsWith('tower-stack-cache-')) {
            return caches.delete(cache);
          }
        })
      );
    }).then(() => {
      // Sabhi open tabs par turant control le lein
      return self.clients.claim();
    })
  );
});

// 3. FETCH EVENT: Offline hone par cache se game chalayein
self.addEventListener('fetch', (event) => {
  // Sirf GET requests ko handle karein
  if (event.request.method !== 'GET') return;

  event.respondWith(
    caches.match(event.request).then((cachedResponse) => {
      if (cachedResponse) {
        return cachedResponse;
      }

      // Agar cache mein nahi hai to internet se layein aur save kar lein
      return fetch(event.request).then((networkResponse) => {
        if (!networkResponse || networkResponse.status !== 200 || networkResponse.type !== 'basic') {
          return networkResponse;
        }
        const responseToCache = networkResponse.clone();
        caches.open(CACHE_NAME).then((cache) => {
          cache.put(event.request, responseToCache);
        });
        return networkResponse;
      }).catch(() => {
        // Bilkul offline hone par fallback
        if (event.request.destination === 'document') {
          return caches.match('./index.html');
        }
      });
    })
  );
});
