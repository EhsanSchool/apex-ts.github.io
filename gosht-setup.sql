-- Gosht Messenger isolated schema objects in public namespace.
-- Only gosht_* tables/functions/policies are created; existing school tables are untouched.
create extension if not exists pgcrypto;

create table if not exists public.gosht_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null unique check (username ~ '^[a-z0-9_]{3,24}$'),
  display_name text not null default 'کاربر گوشت',
  avatar_url text,
  created_at timestamptz not null default now()
);

create table if not exists public.gosht_conversations (
  id uuid primary key default gen_random_uuid(),
  user_a uuid not null references auth.users(id) on delete cascade,
  user_b uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint gosht_conversations_distinct_users check (user_a <> user_b),
  constraint gosht_conversations_pair_order check (user_a < user_b),
  constraint gosht_conversations_unique_pair unique (user_a, user_b)
);

create table if not exists public.gosht_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.gosht_conversations(id) on delete cascade,
  sender_id uuid not null references auth.users(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 6000),
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists gosht_conversations_user_a_idx on public.gosht_conversations(user_a);
create index if not exists gosht_conversations_user_b_idx on public.gosht_conversations(user_b);
create index if not exists gosht_messages_conversation_created_idx on public.gosht_messages(conversation_id, created_at);

-- Keep conversation ordering current without granting clients update access to participants.
create or replace function public.gosht_touch_conversation()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.gosht_conversations
  set updated_at = pg_catalog.now()
  where id = new.conversation_id;
  return new;
end;
$$;
revoke all on function public.gosht_touch_conversation() from public, anon, authenticated;
drop trigger if exists gosht_touch_conversation_after_message on public.gosht_messages;
create trigger gosht_touch_conversation_after_message
after insert on public.gosht_messages
for each row execute function public.gosht_touch_conversation();

-- Find or create a private direct conversation for the authenticated user.
create or replace function public.gosht_get_or_create_dm(target_username text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  target_id uuid;
  a_id uuid;
  b_id uuid;
  result_id uuid;
begin
  if auth.uid() is null then
    raise exception 'برای شروع گفتگو باید وارد حساب شوی.';
  end if;
  select id into target_id
  from public.gosht_profiles
  where username = lower(pg_catalog.trim(target_username));
  if target_id is null then
    raise exception 'این نام کاربری پیدا نشد.';
  end if;
  if target_id = auth.uid() then
    raise exception 'نمی‌توانی با خودت گفتگو بسازی.';
  end if;
  if auth.uid() < target_id then a_id := auth.uid(); b_id := target_id;
  else a_id := target_id; b_id := auth.uid(); end if;
  insert into public.gosht_conversations (user_a, user_b)
  values (a_id, b_id)
  on conflict (user_a, user_b) do nothing
  returning id into result_id;
  if result_id is null then
    select id into result_id from public.gosht_conversations where user_a = a_id and user_b = b_id;
  end if;
  return result_id;
end;
$$;
revoke all on function public.gosht_get_or_create_dm(text) from public, anon;
grant execute on function public.gosht_get_or_create_dm(text) to authenticated;

-- Mark only messages in a conversation the caller belongs to as read.
create or replace function public.gosht_mark_messages_read(target_conversation uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null or not exists (
    select 1 from public.gosht_conversations c
    where c.id = target_conversation and (c.user_a = auth.uid() or c.user_b = auth.uid())
  ) then
    raise exception 'اجازه دسترسی به این گفتگو را نداری.';
  end if;
  update public.gosht_messages
  set read_at = pg_catalog.now()
  where conversation_id = target_conversation
    and sender_id <> auth.uid()
    and read_at is null;
end;
$$;
revoke all on function public.gosht_mark_messages_read(uuid) from public, anon;
grant execute on function public.gosht_mark_messages_read(uuid) to authenticated;

alter table public.gosht_profiles enable row level security;
alter table public.gosht_conversations enable row level security;
alter table public.gosht_messages enable row level security;

drop policy if exists gosht_profiles_authenticated_read on public.gosht_profiles;
create policy gosht_profiles_authenticated_read
on public.gosht_profiles for select to authenticated using (true);
drop policy if exists gosht_profiles_insert_own on public.gosht_profiles;
create policy gosht_profiles_insert_own
on public.gosht_profiles for insert to authenticated with check (auth.uid() = id);
drop policy if exists gosht_profiles_update_own on public.gosht_profiles;
create policy gosht_profiles_update_own
on public.gosht_profiles for update to authenticated using (auth.uid() = id) with check (auth.uid() = id);

drop policy if exists gosht_conversations_read_participant on public.gosht_conversations;
create policy gosht_conversations_read_participant
on public.gosht_conversations for select to authenticated using (auth.uid() = user_a or auth.uid() = user_b);

drop policy if exists gosht_messages_read_participant on public.gosht_messages;
create policy gosht_messages_read_participant
on public.gosht_messages for select to authenticated using (
  exists (select 1 from public.gosht_conversations c
          where c.id = conversation_id and (c.user_a = auth.uid() or c.user_b = auth.uid()))
);
drop policy if exists gosht_messages_insert_as_participant on public.gosht_messages;
create policy gosht_messages_insert_as_participant
on public.gosht_messages for insert to authenticated with check (
  sender_id = auth.uid() and
  exists (select 1 from public.gosht_conversations c
          where c.id = conversation_id and (c.user_a = auth.uid() or c.user_b = auth.uid()))
);

grant select, insert, update on public.gosht_profiles to authenticated;
grant select on public.gosht_conversations to authenticated;
grant select, insert on public.gosht_messages to authenticated;

-- Enable live message updates.
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'gosht_messages'
  ) then
    alter publication supabase_realtime add table public.gosht_messages;
  end if;
end $$;

-- Private Realtime Broadcast authorization for call signaling topics: gosht-calls:<conversation UUID>
drop policy if exists gosht_calls_receive_member_signals on realtime.messages;
create policy gosht_calls_receive_member_signals
on realtime.messages for select to authenticated using (
  realtime.topic() ~ '^gosht-calls:[0-9a-fA-F-]{36}$'
  and exists (
    select 1 from public.gosht_conversations c
    where c.id = substring(realtime.topic() from 13)::uuid
      and (c.user_a = auth.uid() or c.user_b = auth.uid())
  )
);
drop policy if exists gosht_calls_send_member_signals on realtime.messages;
create policy gosht_calls_send_member_signals
on realtime.messages for insert to authenticated with check (
  realtime.topic() ~ '^gosht-calls:[0-9a-fA-F-]{36}$'
  and exists (
    select 1 from public.gosht_conversations c
    where c.id = substring(realtime.topic() from 13)::uuid
      and (c.user_a = auth.uid() or c.user_b = auth.uid())
  )
);
grant select, insert on realtime.messages to authenticated;
