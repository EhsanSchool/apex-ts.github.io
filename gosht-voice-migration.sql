-- Private voice-note storage for Gosht Messenger.
-- Run after gosht-setup.sql in Supabase SQL Editor.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('gosht-voice', 'gosht-voice', false, 12582912,
        array['audio/webm','audio/webm;codecs=opus','audio/mp4','audio/m4a','audio/aac','audio/ogg'])
on conflict (id) do update set public=false, file_size_limit=12582912,
  allowed_mime_types=excluded.allowed_mime_types;

drop policy if exists gosht_voice_upload_member on storage.objects;
create policy gosht_voice_upload_member on storage.objects
for insert to authenticated
with check (
  bucket_id = 'gosht-voice'
  and array_length(storage.foldername(name), 1) >= 3
  and exists (
    select 1 from public.gosht_conversations c
    where c.id::text = (storage.foldername(name))[1]
      and (c.user_a = auth.uid() or c.user_b = auth.uid())
      and (storage.foldername(name))[2] = auth.uid()::text
  )
);

drop policy if exists gosht_voice_read_member on storage.objects;
create policy gosht_voice_read_member on storage.objects
for select to authenticated
using (
  bucket_id = 'gosht-voice'
  and exists (
    select 1 from public.gosht_conversations c
    where c.id::text = (storage.foldername(name))[1]
      and (c.user_a = auth.uid() or c.user_b = auth.uid())
  )
);
