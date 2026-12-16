-- soon soon：ふたりの部屋（予定・写真・パスコード）
-- Supabase の SQL Editor に貼り付けて Run する。何回実行しても大丈夫。
-- 部屋そのもの（合言葉）は、このあとに別で1行足す（合言葉はリポジトリに書かない）。

create extension if not exists pgcrypto with schema extensions;

create table if not exists public.soon_rooms (
  room_key text primary key,
  pass_hash text not null,
  event_name text not null default 'ふたりのカフェ時間',
  event_date date not null default (current_date + 9),
  image_data text,
  image_version int not null default 0,
  pos_x int not null default 50,
  pos_y int not null default 50,
  is_initial boolean not null default true,
  fail_count int not null default 0,
  locked_until timestamptz,
  updated_at timestamptz not null default now()
);
alter table public.soon_rooms enable row level security;
revoke all on public.soon_rooms from anon, authenticated;

-- 予定を読む（合言葉がちがえばことわる）
create or replace function public.soon_get(p_key text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare r public.soon_rooms;
begin
  select * into r from public.soon_rooms where room_key = p_key;
  if not found then raise exception 'forbidden' using errcode = '42501'; end if;
  return jsonb_build_object(
    'event_name', r.event_name, 'event_date', r.event_date, 'image_version', r.image_version,
    'has_image', r.image_data is not null, 'pos_x', r.pos_x, 'pos_y', r.pos_y, 'is_initial', r.is_initial
  );
end $$;

-- 写真を読む
create or replace function public.soon_image(p_key text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare r public.soon_rooms;
begin
  select * into r from public.soon_rooms where room_key = p_key;
  if not found then raise exception 'forbidden' using errcode = '42501'; end if;
  return jsonb_build_object('version', r.image_version, 'data', r.image_data);
end $$;

-- パスコードの確認（5回まちがえると5分お休み）
create or replace function public.soon_verify(p_key text, p_pass text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare r public.soon_rooms;
begin
  select * into r from public.soon_rooms where room_key = p_key for update;
  if not found then raise exception 'forbidden' using errcode = '42501'; end if;
  if r.locked_until is not null and r.locked_until > now() then
    return jsonb_build_object('ok', false, 'locked', true);
  end if;
  if r.pass_hash = extensions.crypt(coalesce(p_pass, ''), r.pass_hash) then
    update public.soon_rooms set fail_count = 0, locked_until = null where room_key = p_key;
    return jsonb_build_object('ok', true, 'locked', false);
  end if;
  update public.soon_rooms set
    fail_count = case when r.fail_count + 1 >= 5 then 0 else r.fail_count + 1 end,
    locked_until = case when r.fail_count + 1 >= 5 then now() + interval '5 minutes' else null end
  where room_key = p_key;
  return jsonb_build_object('ok', false, 'locked', false);
end $$;

-- 予定・写真・パスコードを変える
create or replace function public.soon_update(
  p_key text, p_pass text, p_name text, p_date date, p_image_mode text, p_image text,
  p_pos_x int, p_pos_y int, p_new_pass text, p_device text default null
) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v jsonb; old_date date;
begin
  v := public.soon_verify(p_key, p_pass);
  if not (v->>'ok')::boolean then return v; end if;
  select event_date into old_date from public.soon_rooms where room_key = p_key;
  if coalesce(trim(p_name), '') = '' or length(p_name) > 160 then raise exception 'bad name'; end if;
  if p_date is null then raise exception 'bad date'; end if;
  if p_image_mode = 'set' and (p_image is null or length(p_image) > 2500000 or p_image not like 'data:image/%') then
    raise exception 'bad image';
  end if;
  if p_new_pass is not null and p_new_pass !~ '^[0-9]{4}$' then raise exception 'bad passcode'; end if;
  update public.soon_rooms set
    event_name = trim(p_name), event_date = p_date,
    pos_x = least(100, greatest(0, coalesce(p_pos_x, 50))), pos_y = least(100, greatest(0, coalesce(p_pos_y, 50))),
    image_data = case p_image_mode when 'set' then p_image when 'clear' then null else image_data end,
    image_version = image_version + case when p_image_mode in ('set', 'clear') then 1 else 0 end,
    pass_hash = case when p_new_pass is not null then extensions.crypt(p_new_pass, extensions.gen_salt('bf')) else pass_hash end,
    is_initial = false, updated_at = now()
  where room_key = p_key;
  -- カウントダウンを思い出カレンダーにも残す（しくみがまだ無くても、保存は成功させる）
  begin
    perform public.soon_history_from_room(p_key, old_date);
  exception when others then null;
  end;
  -- 相手のスマホに「更新したよ」の通知（通知のしくみがまだ無くても、保存は成功させる）
  begin
    perform public.soon_push_notify(p_key, p_device, '予定が更新されたよ',
      trim(p_name) || '（' || to_char(p_date, 'FMMM月FMDD日') || '）' ||
      case when p_image_mode in ('set', 'clear') then '・写真も変わったよ' else '' end);
  exception when others then null;
  end;
  return jsonb_build_object('ok', true, 'locked', false);
end $$;

grant execute on function public.soon_get(text) to anon, authenticated;
grant execute on function public.soon_image(text) to anon, authenticated;
grant execute on function public.soon_verify(text, text) to anon, authenticated;
grant execute on function public.soon_update(text, text, text, date, text, text, int, int, text, text) to anon, authenticated;
notify pgrst, 'reload schema';
