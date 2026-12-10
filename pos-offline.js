"use strict";

const posShellCache = "tiago-pos-shell-20261208-tallas-infantiles";
const posShellFiles = ["./index.html", "./styles.css?v=20261208-panel-ventas", "./xlsx-0.20.3.full.min.js",
  "./pos-sync.js?v=20261208-ficha", "./pos-staff.js?v=20261208-ficha", "./order-roster.js?v=20261208-tallas-infantiles",
  "./order-production.js?v=20261208-ficha", "./app.js?v=20261208-ficha"];
const posCachePaths = new Set(posShellFiles.map((path) => new URL(path, self.registration.scope).href));
const posIndex = new URL("./index.html", self.registration.scope).href;

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(posShellCache).then((cache) => cache.addAll(posShellFiles)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(keys
    .filter((key) => key.startsWith("tiago-pos-shell-") && key !== posShellCache).map((key) => caches.delete(key))))
    .then(() => self.clients.claim()));
});
self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== new URL(self.registration.scope).origin) return;
  const navigation = request.mode === "navigate" && (url.pathname === new URL(self.registration.scope).pathname
    || url.pathname === new URL(posIndex).pathname);
  if (!navigation && !posCachePaths.has(request.url)) return;

  event.respondWith(fetch(request).catch(async () => {
    const cache = await caches.open(posShellCache);
    return (await cache.match(navigation ? posIndex : request)) || Response.error();
  }));
});
