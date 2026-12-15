-- soon soon：通知（Web Push）
-- Supabase の SQL Editor に貼り付けて Run する。何回実行しても大丈夫。
-- 実際に通知を届けるのは Edge Function「soonsoon-push」（../functions/soonsoon-push/index.ts）。
-- 秘密の値（VAPID 秘密鍵・合図用の secret）は soon_config に入れる。リポジトリには書かない。

create extension if not exists pg_net;
create extension if not exists pg_cron;

-- 秘密の設定（1行だけ）。外からは読めない
create table if not exists public.soon_config (
  id int primary key default 1 check (id = 1),
  vapid_public text not null,
  vapid_private text not null,
  secret text not null,
  project_url text not null,
  apikey text not null
);
alter table public.soon_config enable row level security;
revoke all on public.soon_config from anon, authenticated;

-- 通知を受け取るスマホの一覧
create table if not exists public.soon_push (
  endpoint text primary key,
  room_key text not null references public.soon_rooms (room_key) on delete cascade,
  p256dh text not null,
  auth text not null,
  device text,
  daily boolean not null default false,
  on_update boolean not null default false,
  notify_time text not null default '08:00',
  tz text not null default 'Asia/Tokyo',
  last_daily date,
  updated_at timestamptz not null default now()
);
create index if not exists soon_push_room_idx on public.soon_push (room_key);
alter table public.soon_push enable row level security;
revoke all on public.soon_push from anon, authenticated;

-- 登録・更新（合言葉があれば誰でも。見るだけの人も通知を受け取れる）
create or replace function public.soon_push_save(
  p_key text, p_endpoint text, p_p256dh text, p_auth text, p_device text,
  p_daily boolean, p_on_update boolean, p_time text, p_tz text
) returns jsonb
language plpgsql security definer set search_path = public as $$
declare tz text := coalesce(nullif(p_tz, ''), 'Asia/Tokyo'); lt timestamp; t text; old public.soon_push;
begin
  if not exists (select 1 from public.soon_rooms where room_key = p_key) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if p_endpoint !~ '^https://' or length(p_endpoint) > 1000 or length(p_p256dh) > 200 or length(p_auth) > 100 then
    raise exception 'bad subscription';
  end if;
  begin lt := now() at time zone tz; exception when others then tz := 'Asia/Tokyo'; lt := now() at time zone tz; end;
  t := case when p_time ~ '^[0-2][0-9]:[0-5][0-9]$' then p_time else '08:00' end;
  select * into old from public.soon_push where endpoint = p_endpoint;
  insert into public.soon_push as s (endpoint, room_key, p256dh, auth, device, daily, on_update, notify_time, tz, last_daily, updated_at)
  values (p_endpoint, p_key, p_p256dh, p_auth, p_device, coalesce(p_daily, false), coalesce(p_on_update, false), t, tz,
          case when to_char(lt, 'HH24:MI') >= t then lt::date else lt::date - 1 end, now())
  on conflict (endpoint) do update set
    room_key = excluded.room_key, p256dh = excluded.p256dh, auth = excluded.auth, device = excluded.device,
    daily = excluded.daily, on_update = excluded.on_update, notify_time = excluded.notify_time, tz = excluded.tz,
    -- 時刻を変えた・毎日をオンにしたときは「今日の分がもう過ぎていれば明日から」
    last_daily = case when old.notify_time is distinct from excluded.notify_time or not coalesce(old.daily, false)
                      then excluded.last_daily else s.last_daily end,
    updated_at = now();
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.soon_push_delete(p_key text, p_endpoint text) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  delete from public.soon_push where endpoint = p_endpoint and room_key = p_key;
  return jsonb_build_object('ok', true);
end $$;

-- Edge Function から「届かなくなったスマホ」を消してもらう
create or replace function public.soon_push_gone(p_secret text, p_endpoints text[]) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from public.soon_config where secret = p_secret) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  delete from public.soon_push where endpoint = any (p_endpoints);
  return jsonb_build_object('ok', true);
end $$;

-- まとめて Edge Function に渡す（中で使うだけ）
create or replace function public.soon_push_send(p_messages jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare c public.soon_config; i int := 0; n int := coalesce(jsonb_array_length(p_messages), 0);
begin
  if n = 0 then return; end if;
  select * into c from public.soon_config where id = 1;
  if not found then return; end if;
  while i < n loop
    perform net.http_post(
      url := c.project_url || '/functions/v1/soonsoon-push',
      body := jsonb_build_object(
        'vapid', jsonb_build_object('publicKey', c.vapid_public, 'privateKey', c.vapid_private, 'subject', 'https://minervalab.jp/soonsoon/'),
        'messages', (select coalesce(jsonb_agg(m), '[]'::jsonb) from (
          select m from jsonb_array_elements(p_messages) with ordinality as e(m, k) where k > i and k <= i + 100) x),
        'callback', jsonb_build_object('url', c.project_url, 'apikey', c.apikey, 'secret', c.secret)
      ),
      headers := jsonb_build_object('Content-Type', 'application/json'),
      timeout_milliseconds := 15000
    );
    i := i + 100;
  end loop;
end $$;

-- 予定や思い出が変わったとき：変えた本人のスマホ以外に知らせる
create or replace function public.soon_push_notify(p_key text, p_device text, p_title text, p_body text) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform public.soon_push_send((
    select coalesce(jsonb_agg(jsonb_build_object(
      'endpoint', endpoint, 'p256dh', p256dh, 'auth', auth,
      'payload', jsonb_build_object('title', p_title, 'body', p_body, 'tag', 'soonsoon-update')
    )), '[]'::jsonb)
    from public.soon_push
    where room_key = p_key and on_update and coalesce(device, '') <> coalesce(p_device, '-')
  ));
end $$;

-- 毎日のお知らせ（5分ごとに見て、決めた時刻を過ぎた人に1日1回）
create or replace function public.soon_push_daily() returns int
language plpgsql security definer set search_path = public as $$
declare r record; d int; msgs jsonb := '[]'::jsonb; lt timestamp;
begin
  for r in
    select p.*, s.event_name, s.event_date from public.soon_push p join public.soon_rooms s on s.room_key = p.room_key
    where p.daily
  loop
    lt := now() at time zone r.tz;
    if lt::date > coalesce(r.last_daily, date '1900-01-01') and to_char(lt, 'HH24:MI') >= r.notify_time then
      update public.soon_push set last_daily = lt::date where endpoint = r.endpoint;
      d := r.event_date - lt::date;
      if d >= 0 then
        msgs := msgs || jsonb_build_array(jsonb_build_object(
          'endpoint', r.endpoint, 'p256dh', r.p256dh, 'auth', r.auth,
          'payload', jsonb_build_object('title', 'soon soon', 'tag', 'soonsoon-daily',
            'body', case when d = 0 then '今日は' || r.event_name || 'の日だよ！' else r.event_name || 'まで あと' || d || '日だよ！' end)
        ));
      end if;
    end if;
  end loop;
  perform public.soon_push_send(msgs);
  return jsonb_array_length(msgs);
end $$;

revoke all on function public.soon_push_send(jsonb) from public, anon, authenticated;
revoke all on function public.soon_push_notify(text, text, text, text) from public, anon, authenticated;
revoke all on function public.soon_push_daily() from public, anon, authenticated;
grant execute on function public.soon_push_save(text, text, text, text, text, boolean, boolean, text, text) to anon, authenticated;
grant execute on function public.soon_push_delete(text, text) to anon, authenticated;
grant execute on function public.soon_push_gone(text, text[]) to anon, authenticated;

-- 5分ごとに毎日のお知らせを確認
select cron.unschedule(jobid) from cron.job where jobname = 'soonsoon-daily';
select cron.schedule('soonsoon-daily', '*/5 * * * *', 'select public.soon_push_daily()');
notify pgrst, 'reload schema';
