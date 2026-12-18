/* global self, caches, clients */
const prefix = "remindme-public-";
const cacheName = prefix + "1";
const offlinePage = "/sin-conexion";
const origin = self.location.origin;
const stylePath = /^\/_next\/static\/[^?#]+\.css$/;

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const response = await fetch(offlinePage, {
      credentials: "omit", cache: "reload", redirect: "error",
    });
    if (!response.ok || !response.headers.get("content-type")?.includes("text/html")) {
      throw new Error("Offline document unavailable");
    }
    const html = await response.clone().text();
    const styles = [...html.matchAll(/href="(\/_next\/static\/[^"?#]+\.css)"/g)]
      .map(match => match[1]);
    const cache = await caches.open(cacheName);
    await cache.addAll([...new Set(styles)].map(path => new Request(path, {
      credentials: "omit", redirect: "error", cache: "reload",
    })));
    await cache.put(offlinePage, response);
  })());
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith(prefix) && key !== cacheName)
      .map(key => caches.delete(key)));
    await clients.claim();
  })());
});

self.addEventListener("fetch", event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== origin || url.pathname.startsWith("/api/")) return;

  if (request.mode === "navigate") {
    event.respondWith(fetch(request).catch(async () => {
      const cache = await caches.open(cacheName);
      return (await cache.match(offlinePage)) ?? Response.error();
    }));
  } else if (request.destination === "style" && !url.search && stylePath.test(url.pathname)) {
    event.respondWith(caches.open(cacheName).then(async cache =>
      (await cache.match(request)) ?? fetch(request)));
  }
});

self.addEventListener("push", event => {
  let token;
  try { token = event.data?.json()?.token; } catch { /* Aviso genérico. */ }
  const valid = typeof token === "string" && /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(token);
  event.waitUntil(self.registration.showNotification("Remindme", {
    body: "Tienes un recordatorio. Abre la app para revisarlo.",
    icon: "/pwa/icon-192.png",
    tag: valid ? token : "remindme",
    data: valid ? token : null,
  }));
});

self.addEventListener("notificationclick", event => {
  event.notification.close();
  const token = event.notification.data;
  const target = typeof token === "string" && /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(token)
    ? "/aviso/" + token : "/";
  event.waitUntil(clients.openWindow(new URL(target, origin).href));
});
