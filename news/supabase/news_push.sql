-- AIニュース：更新したらスマホに通知（Web Push）
-- Supabase の SQL Editor に貼り付けて Run する。何回実行しても大丈夫。
-- 送信は soon soon の仕組み（soon_push_send と Edge Function soonsoon-push）をそのまま借りる。
do $$ begin
  if to_regprocedure('public.soon_push_send(jsonb)') is null or to_regclass('public.soon_config') is null then
    raise exception '先に soon soon の通知（push.sql）の準備が必要です';
  end if;
  if not exists (select 1 from public.soon_config where id = 1) then
    raise exception 'soon soon の通知の設定（soon_config）がまだ入っていません';
  end if;
end $$;

-- 通知を受け取る端末
create table if not exists public.news_push (
  endpoint text primary key,
  p256dh text not null,
  auth text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
-- どの日まで知らせたか（1行だけ）
create table if not exists public.news_push_state (
  id int primary key default 1 check (id = 1),
  last_date date not null,
  req_id bigint,
  req_at timestamptz
);
insert into public.news_push_state (last_date) values ('2027-01-02') on conflict (id) do nothing;
alter table public.news_push enable row level security;
alter table public.news_push_state enable row level security;
revoke all on public.news_push, public.news_push_state from anon, authenticated;

-- 通知をオン（はじめての端末には、その場で確認の通知を1回送る）
create or replace function public.news_push_save(p_endpoint text, p_p256dh text, p_auth text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare is_new boolean;
begin
  if p_endpoint is null or p_p256dh is null or p_auth is null
     or length(p_endpoint) > 1000 or length(p_p256dh) > 200 or length(p_auth) > 100
     or p_endpoint !~ '^https://([a-z0-9-]+\.)*(push\.apple\.com|fcm\.googleapis\.com|push\.services\.mozilla\.com|notify\.windows\.com)/' then
    raise exception 'bad subscription';
  end if;
  is_new := not exists (select 1 from public.news_push where endpoint = p_endpoint);
  if is_new and (select count(*) from public.news_push) >= 300 then raise exception 'full'; end if;
  insert into public.news_push (endpoint, p256dh, auth) values (p_endpoint, p_p256dh, p_auth)
  on conflict (endpoint) do update set p256dh = excluded.p256dh, auth = excluded.auth, updated_at = now();
  if is_new then
    perform public.soon_push_send(jsonb_build_array(jsonb_build_object(
      'endpoint', p_endpoint, 'p256dh', p_p256dh, 'auth', p_auth,
      'payload', jsonb_build_object('title', 'AIニュース', 'body', '通知をオンにしました。ニュースが更新されたらお知らせします。', 'tag', 'news-hello'))));
  end if;
  return jsonb_build_object('ok', true, 'new', is_new);
end $$;

-- 通知をオフ
create or replace function public.news_push_delete(p_endpoint text)
returns jsonb language plpgsql security definer set search_path = public as $$
begin
  delete from public.news_push where endpoint = p_endpoint;
  return jsonb_build_object('ok', true);
end $$;

-- 準備できているかの確認（どの日まで知らせたかだけ返す）
create or replace function public.news_push_status()
returns jsonb language sql security definer set search_path = public as $$
  select jsonb_build_object('ok', true, 'last_date', last_date) from public.news_push_state where id = 1;
$$;

-- 3分ごと：サイトの一覧を見て、新しい日が公開されていたら全員に知らせる
create or replace function public.news_push_tick()
returns text language plpgsql security definer set search_path = public as $$
declare st public.news_push_state; r record; d jsonb; nd date; body text; lt timestamp := now() at time zone 'Asia/Tokyo';
begin
  select * into st from public.news_push_state where id = 1 for update skip locked;
  if not found then return 'busy'; end if;
  if st.req_id is not null then
    select status_code, content into r from net._http_response where id = st.req_id;
    if found then
      update public.news_push_state set req_id = null, req_at = null where id = 1;
      if r.status_code = 200 then
        begin
          select e into d from jsonb_array_elements(r.content::jsonb -> 'days') e order by e ->> 'date' desc limit 1;
          nd := (d ->> 'date')::date;
        exception when others then return 'bad json'; end;
        if nd > st.last_date and nd <= lt::date then
          update public.news_push_state set last_date = nd where id = 1;
          body := coalesce(nullif(d ->> 'highlight', ''), '今日のAIニュースを更新しました');
          if length(body) > 110 then body := left(body, 109) || '…'; end if;
          perform public.soon_push_send((select coalesce(jsonb_agg(jsonb_build_object(
            'endpoint', endpoint, 'p256dh', p256dh, 'auth', auth,
            'payload', jsonb_build_object('title', to_char(nd, 'FMMM/FMDD') || 'のAIニュース', 'body', body, 'tag', 'news-update', 'date', nd)
          )), '[]'::jsonb) from public.news_push));
          delete from public.news_push where updated_at < now() - interval '180 days';
          return 'sent';
        end if;
      end if;
      return 'checked';
    elsif st.req_at > now() - interval '10 minutes' then
      return 'waiting';
    end if;
  end if;
  if st.last_date >= lt::date or lt::time < time '05:00' then return 'idle'; end if;
  update public.news_push_state set req_at = now(),
    req_id = net.http_get(url := 'https://minervalab.jp/news/data/index.json?t=' || floor(extract(epoch from now()))::text)
  where id = 1;
  return 'asked';
end $$;

revoke all on function public.news_push_tick() from public, anon, authenticated;
revoke all on function public.news_push_save(text, text, text), public.news_push_delete(text), public.news_push_status() from public;
grant execute on function public.news_push_save(text, text, text), public.news_push_delete(text), public.news_push_status() to anon, authenticated;

select cron.unschedule(jobid) from cron.job where jobname = 'news-push';
select cron.schedule('news-push', '*/3 * * * *', 'select public.news_push_tick()');
notify pgrst, 'reload schema';
select public.news_push_status() as "できました";
