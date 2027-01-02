/* AIニュース — 通知を受け取る係（サービスワーカー）
   ページやデータは保存しない（いつも最新を読む）ので、画面を直してもここは変えなくてよい */
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));

// サーバーから届いた通知を表示する（アプリを閉じていても届く）
self.addEventListener("push", (event) => {
  let d = {};
  try { d = event.data ? event.data.json() : {}; } catch (_) { d = {}; }
  const date = /^\d{4}-\d{2}-\d{2}$/.test(d.date || "") ? d.date : "";
  event.waitUntil(Promise.all([
    self.clients.matchAll({ type: "window", includeUncontrolled: true })
      .then((list) => list.forEach((c) => c.postMessage({ type: "news-refresh" }))).catch(() => {}),
    self.registration.showNotification(d.title || "AIニュース", {
      body: d.body || "今日のニュースを更新しました",
      icon: "icon-192.png",
      badge: "icon-192.png",
      tag: d.tag || "news-update",
      data: { date },
    }),
  ]));
});

// タップしたら、その日のニュースを開く
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const date = (event.notification.data || {}).date || "";
  event.waitUntil((async () => {
    const list = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const c of list) {
      if (new URL(c.url).pathname.startsWith(new URL("./", self.location).pathname) && "focus" in c) {
        c.postMessage({ type: "news-open", date });
        return c.focus();
      }
    }
    return self.clients.openWindow(date ? "./#d-" + date : "./");
  })());
});
