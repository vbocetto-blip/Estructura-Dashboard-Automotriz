/* Service worker de Pulso Motor: app instalable, apertura rápida y notificaciones push.
   La API (/api) nunca se guarda: los datos siempre vienen del servidor con la sesión de cada persona. */
const VER = "pm-2026-12-28-ansar";
const SHELL = ["/", "/piso", "/claude-shim.js", "/manifest.webmanifest", "/icon-192.png", "/icon-512.png", "/badge-96.png", "/js/catalogo-autos.js", "/js/perfil-consigna.js"];
self.addEventListener("install", e => { e.waitUntil(caches.open(VER).then(c => c.addAll(SHELL)).catch(() => {})); self.skipWaiting(); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VER).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== "GET" || u.origin !== location.origin || u.pathname.startsWith("/api/")) return;
  /* Páginas: primero la red (siempre la versión nueva); sin señal, la última guardada. */
  if (r.mode === "navigate") {
    e.respondWith(fetch(r).then(res => { if (res.ok && u.pathname === "/piso") { const cp = res.clone(); caches.open(VER).then(c => c.put("/piso", cp)); } else if (res.ok && (u.pathname === "/" || u.pathname === "/index.html")) { const cp = res.clone(); caches.open(VER).then(c => c.put("/", cp)); } return res; })
      .catch(() => (u.pathname === "/piso" ? caches.match("/piso") : caches.match(u.pathname === "/" || u.pathname === "/index.html" ? "/" : r)).then(x => x || caches.match("/"))));
    return;
  }
  /* Código (js) y manifest: primero la red para que cada actualización llegue al tiro; sin señal, lo guardado. */
  if (/\.(js|webmanifest)$/.test(u.pathname)) {
    e.respondWith(fetch(r).then(res => { if (res.ok) { const cp = res.clone(); caches.open(VER).then(c => c.put(r, cp)); } return res; }).catch(() => caches.match(r)));
    return;
  }
  /* Imágenes e íconos: responde al tiro con lo guardado y actualiza por detrás. */
  e.respondWith(caches.match(r).then(hit => {
    const net = fetch(r).then(res => { if (res.ok && res.type === "basic") { const cp = res.clone(); caches.open(VER).then(c => c.put(r, cp)); } return res; }).catch(() => hit);
    return hit || net;
  }));
});
self.addEventListener("push", e => {
  let m = {}; try { m = e.data ? e.data.json() : {}; } catch { m = { title: "Ansar Automotriz", body: e.data ? e.data.text() : "" }; }
  e.waitUntil(self.registration.showNotification(m.title || "Ansar Automotriz", {
    body: m.body || "", icon: "/icon-192.png", badge: "/badge-96.png", tag: m.tag || undefined, renotify: !!m.tag,
    vibrate: [120, 60, 120], data: { url: m.url || "/" }, lang: "es-CL" }));
});
self.addEventListener("notificationclick", e => {
  e.notification.close();
  const dest = new URL((e.notification.data && e.notification.data.url) || "/", location.origin).href;
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(ws => {
    const w = ws.find(x => new URL(x.url).origin === location.origin);
    if (w) { w.postMessage({ tipo: "ir", url: dest }); return w.focus(); }
    return self.clients.openWindow(dest);
  }));
});
