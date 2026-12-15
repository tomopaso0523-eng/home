-- soon soon：思い出カレンダー（デートの記録）用
-- Supabase の SQL Editor に貼り付けて Run する。何回実行しても大丈夫。
-- 合言葉が正しいかは既存の soon_get、パスコードは既存の soon_verify で確かめる。

create table if not exists public.soon_history (
  id bigint generated always as identity primary key,
  room_key text not null,
  day date not null,
  title text not null default '',
  memo text not null default '',
  photo text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists soon_history_room_idx on public.soon_history (room_key, day);
alter table public.soon_history enable row level security;
revoke all on public.soon_history from anon, authenticated;

-- 合言葉の確認（部屋がなければことわる）
create or replace function public.soon_history_check(p_key text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if to_jsonb(public.soon_get(p_key => p_key)) is null then
    raise exception 'forbidden' using errcode = '42501';
  end if;
end $$;

-- パスコードの確認（{ok, locked} を返す）
create or replace function public.soon_history_auth(p_key text, p_pass text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare r jsonb;
begin
  r := to_jsonb(public.soon_verify(p_key => p_key, p_pass => p_pass));
  return coalesce(r, '{"ok":false}'::jsonb);
end $$;

create or replace function public.soon_history_list(p_key text) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  perform public.soon_history_check(p_key);
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', id, 'date', day, 'title', title, 'memo', memo,
      'has_photo', photo is not null, 'v', floor(extract(epoch from updated_at))
    ) order by day desc, id desc)
    from public.soon_history where room_key = p_key
  ), '[]'::jsonb);
end $$;

create or replace function public.soon_history_photo(p_key text, p_id bigint) returns text
language plpgsql security definer set search_path = public as $$
begin
  perform public.soon_history_check(p_key);
  return (select photo from public.soon_history where room_key = p_key and id = p_id);
end $$;

drop function if exists public.soon_history_save(text, text, bigint, date, text, text, text, text);
create or replace function public.soon_history_save(
  p_key text, p_pass text, p_id bigint, p_date date, p_title text, p_memo text, p_photo_mode text, p_photo text,
  p_device text default null
) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v jsonb; nid bigint;
begin
  v := public.soon_history_auth(p_key, p_pass);
  if not coalesce((v->>'ok')::boolean, false) then
    return jsonb_build_object('ok', false, 'locked', coalesce((v->>'locked')::boolean, false));
  end if;
  if p_date is null then raise exception 'date required'; end if;
  if length(coalesce(p_title, '')) > 80 or length(coalesce(p_memo, '')) > 1000 then raise exception 'too long'; end if;
  if p_photo_mode = 'set' and (p_photo is null or length(p_photo) > 2000000 or p_photo not like 'data:image/%') then
    raise exception 'bad photo';
  end if;
  if p_id is null then
    if (select count(*) from public.soon_history where room_key = p_key) >= 3000 then raise exception 'too many'; end if;
    insert into public.soon_history (room_key, day, title, memo, photo)
    values (p_key, p_date, coalesce(p_title, ''), coalesce(p_memo, ''), case when p_photo_mode = 'set' then p_photo end)
    returning id into nid;
    begin
      perform public.soon_push_notify(p_key, p_device, '思い出が増えたよ',
        coalesce(nullif(trim(p_title), ''), 'ふたりの思い出') || '（' || to_char(p_date, 'FMMM月FMDD日') || '）');
    exception when others then null;
    end;
  else
    update public.soon_history set
      day = p_date, title = coalesce(p_title, ''), memo = coalesce(p_memo, ''),
      photo = case p_photo_mode when 'set' then p_photo when 'clear' then null else photo end,
      updated_at = now()
    where room_key = p_key and id = p_id
    returning id into nid;
    if nid is null then return jsonb_build_object('ok', false, 'missing', true); end if;
  end if;
  return jsonb_build_object('ok', true, 'id', nid);
end $$;

create or replace function public.soon_history_delete(p_key text, p_pass text, p_id bigint) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v jsonb;
begin
  v := public.soon_history_auth(p_key, p_pass);
  if not coalesce((v->>'ok')::boolean, false) then
    return jsonb_build_object('ok', false, 'locked', coalesce((v->>'locked')::boolean, false));
  end if;
  delete from public.soon_history where room_key = p_key and id = p_id;
  return jsonb_build_object('ok', true);
end $$;

-- 呼び出せるのはアプリが使う4つだけ（確認用の2つは外から呼べないようにする）
revoke all on function public.soon_history_check(text) from public, anon, authenticated;
revoke all on function public.soon_history_auth(text, text) from public, anon, authenticated;
grant execute on function public.soon_history_list(text) to anon, authenticated;
grant execute on function public.soon_history_photo(text, bigint) to anon, authenticated;
grant execute on function public.soon_history_save(text, text, bigint, date, text, text, text, text, text) to anon, authenticated;
grant execute on function public.soon_history_delete(text, text, bigint) to anon, authenticated;
notify pgrst, 'reload schema';
