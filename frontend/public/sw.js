// Receives text shared from other apps, such as WhatsApp.
// The text stays on the phone until the user asks to find tasks in it.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'POST' || url.origin !== self.location.origin || url.pathname !== '/share') return;

  event.respondWith((async () => {
    const form = await event.request.formData();
    const text = ['title', 'text', 'url'].map((key) => form.get(key)).filter(Boolean).join('\n');
    const cache = await caches.open('shared-text');
    await cache.put('/shared-text', new Response(text));
    return Response.redirect('/planner', 303);
  })());
});
