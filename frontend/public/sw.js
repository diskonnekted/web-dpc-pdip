// Kill switch service worker.
// SW lama (marhaen-muda-cache-v1) menyimpan index.html secara cache-first,
// sehingga pengunjung lama menerima HTML basi yang menunjuk asset hash lama
// yang sudah tidak ada. File ini menghapus semua cache, me-unregister SW,
// lalu memuat ulang halaman dari jaringan.
self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys();
      await Promise.all(names.map((name) => caches.delete(name)));
      await self.registration.unregister();
      const clients = await self.clients.matchAll({ type: 'window' });
      clients.forEach((client) => client.navigate(client.url));
    })()
  );
});
