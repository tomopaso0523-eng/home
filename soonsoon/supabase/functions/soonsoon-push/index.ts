// soon soon の通知を送る係（Supabase Edge Function「soonsoon-push」）
// データベースから「誰に・何を送るか」を受け取って、スマホに通知を届けるだけ。
import webpush from "npm:web-push@3.6.7";

// このアプリ専用（ほかの鍵での送信はことわる）
const APP_PUBLIC_KEY = "BFSMIMrY7FA1nJEAop1QajkxCsmXB7IoMZMPNODx34AQpH57PmhhE7h1-Pm6ij-zeb3EhH1_xeQOnZ9w1YHJUqM";

type Msg = { endpoint: string; p256dh: string; auth: string; payload: unknown };

Deno.serve(async (req) => {
  if (req.method !== "POST") return new Response("soonsoon-push ok");
  let body: any;
  try { body = await req.json(); } catch { return new Response("bad json", { status: 400 }); }
  const vapid = body?.vapid;
  const messages: Msg[] = Array.isArray(body?.messages) ? body.messages.slice(0, 200) : [];
  if (!vapid?.publicKey || !vapid?.privateKey) return new Response("missing vapid", { status: 400 });
  if (vapid.publicKey !== APP_PUBLIC_KEY) return new Response("forbidden", { status: 403 });
  webpush.setVapidDetails(vapid.subject || "https://minervalab.jp/soonsoon/", vapid.publicKey, vapid.privateKey);

  const gone: string[] = [];
  let sent = 0;
  await Promise.all(messages.map(async (m) => {
    try {
      await webpush.sendNotification(
        { endpoint: m.endpoint, keys: { p256dh: m.p256dh, auth: m.auth } },
        JSON.stringify(m.payload ?? {}),
        { TTL: 60 * 60 * 12, urgency: "normal" },
      );
      sent++;
    } catch (e: any) {
      if (e?.statusCode === 404 || e?.statusCode === 410) gone.push(m.endpoint);
      else console.error("push failed", e?.statusCode, e?.body ?? String(e));
    }
  }));

  // 届かなくなった端末はデータベースから消す
  const cb = body?.callback;
  if (gone.length && cb?.url && cb?.apikey && cb?.secret) {
    try {
      await fetch(`${cb.url}/rest/v1/rpc/soon_push_gone`, {
        method: "POST",
        headers: { apikey: cb.apikey, "Content-Type": "application/json" },
        body: JSON.stringify({ p_secret: cb.secret, p_endpoints: gone }),
      });
    } catch (_) { /* 次回また試す */ }
  }
  return Response.json({ sent, gone: gone.length });
});
