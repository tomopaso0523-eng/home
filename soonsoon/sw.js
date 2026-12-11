/* soon soon — 最新版優先のサービスワーカー
   画面を直したら CACHE の番号を1つ上げる */
const CACHE = "soonsoon-v4";

// サーバーから届いた通知を表示する（アプリを閉じていても届く）
self.addEventListener("push", (event) => {
  let d = {};
  try { d = event.data ? event.data.json() : {}; } catch (_) { d = { body: event.data ? event.data.text() : "" }; }
  event.waitUntil(Promise.all([
    // 開いている画面があれば、すぐ新しい内容を読み直してもらう
    self.clients.matchAll({ type: "window", includeUncontrolled: true })
      .then((list) => list.forEach((c) => c.postMessage({ type: "soonsoon-refresh" }))).catch(() => {}),
    self.registration.showNotification(d.title || "soon soon", {
    body: d.body || "次の楽しみを見てみてね",
    icon: "icon-192.png",
    badge: "icon-192.png",
    tag: d.tag || "soonsoon",
    renotify: true,
    data: { url: "./" },
    }),
  ]));
});

self.addEventListener("install", () => self.skipWaiting());

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k.startsWith("soonsoon-") && k !== CACHE).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

// 同じサイトのファイルだけ「ネット優先 → 失敗したらキャッシュ」。共有データ（Supabase）には触らない
self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  event.respondWith((async () => {
    try {
      const res = await fetch(req, { cache: "no-store" });
      if (res && res.ok) {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(req.mode === "navigate" ? "./" : req, copy)).catch(() => {});
      }
      return res;
    } catch (e) {
      const c = await caches.open(CACHE);
      return (await c.match(req.mode === "navigate" ? "./" : req, { ignoreSearch: true })) || Response.error();
    }
  })());
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil((async () => {
    const list = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const c of list) { if ("focus" in c) return c.focus(); }
    return self.clients.openWindow("./");
  })());
});
