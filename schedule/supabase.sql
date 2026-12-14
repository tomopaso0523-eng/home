-- きょうあした予定帳：端末どうしで予定を共有するためのデータベース準備
-- Supabase の「SQL Editor」にこのファイルの中身を全部貼り付けて「Run」を押すだけ（1回でOK）。
-- 読み書きは「合言葉」付きの関数経由のみ。テーブルを直接読むことはできません。

create table if not exists public.sched_days (
  k          text        not null,               -- 合言葉
  day        date        not null,               -- 日付
  items      jsonb       not null default '[]',  -- その日の予定
  updated_at timestamptz not null default now(),
  primary key (k, day)
);
alter table public.sched_days enable row level security;
revoke all on public.sched_days from anon, authenticated;

-- 指定した日以降の予定を読む
create or replace function public.sched_list(p_key text, p_from date)
returns table (day date, items jsonb, updated_at timestamptz)
language plpgsql security definer set search_path = public as $$
begin
  if p_key is null or p_key !~ '^[A-Za-z0-9_-]{16,64}$' then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  return query
    select d.day, d.items, d.updated_at from public.sched_days d
    where d.k = p_key and d.day >= p_from;
end $$;

-- 1日分の予定を保存する（古い日の予定は自動で片付ける）
create or replace function public.sched_put(p_key text, p_day date, p_items jsonb)
returns void
language plpgsql security definer set search_path = public as $$
begin
  if p_key is null or p_key !~ '^[A-Za-z0-9_-]{16,64}$' then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if p_items is null or jsonb_typeof(p_items) <> 'array' or length(p_items::text) > 200000 then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  insert into public.sched_days (k, day, items, updated_at)
  values (p_key, p_day, p_items, now())
  on conflict (k, day) do update set items = excluded.items, updated_at = now();
  delete from public.sched_days where k = p_key and day < current_date - 60;
end $$;

revoke all on function public.sched_list(text, date) from public;
revoke all on function public.sched_put(text, date, jsonb) from public;
grant execute on function public.sched_list(text, date) to anon, authenticated;
grant execute on function public.sched_put(text, date, jsonb) to anon, authenticated;
