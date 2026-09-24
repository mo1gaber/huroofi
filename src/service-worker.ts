/// <reference lib="webworker" />
import { precacheAndRoute, cleanupOutdatedCaches } from 'workbox-precaching';
import { registerRoute } from 'workbox-routing';
import { NetworkFirst, CacheFirst, StaleWhileRevalidate } from 'workbox-strategies';
import { initializeApp } from 'firebase/app';
import { getMessaging, onBackgroundMessage } from 'firebase/messaging/sw';

declare const self: ServiceWorkerGlobalScope & {
  __WB_MANIFEST: Array<{ url: string; revision: string | null }>;
};

// Workbox precaching
precacheAndRoute(self.__WB_MANIFEST || []);
cleanupOutdatedCaches();

// Force immediate update
self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event: any) => {
  event.waitUntil(self.clients.claim());
});

// Cache strategies
registerRoute(
  ({ url }) => url.pathname.includes('/rest/v1/'),
  new NetworkFirst({ cacheName: 'api-cache', networkTimeoutSeconds: 10 })
);

registerRoute(
  ({ request }) => request.destination === 'image',
  new CacheFirst({ cacheName: 'images-cache' })
);

registerRoute(
  ({ url }) => url.origin === 'https://fonts.googleapis.com' || url.origin === 'https://fonts.gstatic.com',
  new StaleWhileRevalidate({ cacheName: 'fonts-cache' })
);

// FCM Background Messages
try {
  const firebaseApp = initializeApp({
    apiKey: 'REPLACE_WITH_FIREBASE_API_KEY',
    authDomain: 'REPLACE_WITH_FIREBASE_AUTH_DOMAIN',
    projectId: 'REPLACE_WITH_FIREBASE_PROJECT_ID',
    storageBucket: 'REPLACE_WITH_FIREBASE_STORAGE_BUCKET',
    messagingSenderId: 'REPLACE_WITH_FIREBASE_SENDER_ID',
    appId: 'REPLACE_WITH_FIREBASE_APP_ID',
  });

  const messaging = getMessaging(firebaseApp);

  onBackgroundMessage(messaging, (payload) => {
    const { title = 'Nour Al-Bayan', body = 'You have a new notification', icon } = payload.notification ?? {};
    self.registration.showNotification(title, {
      body,
      icon: icon || '/icons/pwa-192x192.png',
      badge: '/icons/pwa-72x72.png',
      tag: payload.collapseKey,
    });
  });
} catch {
  // Graceful degradation
}

// Offline fallback
self.addEventListener('fetch', (event: any) => {
  if (event.request.mode === 'navigate') {
    event.respondWith(
      fetch(event.request).catch(() => caches.match('/index.html') as Promise<Response>)
    );
  }
});
