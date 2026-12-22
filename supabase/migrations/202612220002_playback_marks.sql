create table public.playback_marks (
  recording_id uuid primary key references public.recordings on delete cascade,
  starts jsonb not null check (jsonb_typeof(starts)='array')
);
alter table public.playback_marks enable row level security;
revoke all on public.playback_marks from public, anon, authenticated;
grant select,insert on public.playback_marks to authenticated;
create policy own_playback on public.playback_marks for all to authenticated
using (exists (select 1 from public.recordings r where r.id=recording_id and r.owner=(select auth.uid()) and r.completed_at is not null));
