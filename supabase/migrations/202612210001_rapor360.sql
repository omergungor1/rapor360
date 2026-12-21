create table public.recordings (
 id uuid primary key default gen_random_uuid(),
 owner uuid not null default auth.uid() references auth.users on delete cascade,
 created_at timestamptz not null default now(),
 filename text not null,
 path text not null unique,
 transcript text,
 parts jsonb not null default '[]',
 original jsonb,
 cards jsonb,
 revision int not null default 0,
 completed_at timestamptz,
 report_count int generated always as (jsonb_array_length(original)) stored,
 check (path like owner::text || '/%')
);
create index recordings_owner on public.recordings(owner,created_at desc);
alter table public.recordings enable row level security;
revoke all on public.recordings from anon,authenticated;
grant select,insert(filename,path),update(parts,transcript,original,cards,completed_at,revision) on public.recordings to authenticated;
create policy personal on public.recordings for all to authenticated
 using(owner=(select auth.uid())) with check(owner=(select auth.uid()));

create function public.protect_recording() returns trigger language plpgsql set search_path='' as $$
begin
 if old.transcript is not null and new.transcript is distinct from old.transcript
 or old.completed_at is not null and (new.original is distinct from old.original or new.completed_at is distinct from old.completed_at or new.parts is distinct from old.parts)
 then raise exception 'Immutable source'; end if;
 if new.completed_at is not null and (new.transcript is null or new.original is null or new.cards is null or jsonb_array_length(new.original) <> jsonb_array_length(new.cards)) then raise exception 'Invalid report'; end if;
 new.revision := old.revision + 1;
 return new;
end $$;
create trigger protect_source before update on public.recordings for each row execute function public.protect_recording();

create function public.daily_reports(first_day date,last_day date)
returns table(day date,files bigint,reports bigint)
language sql stable security invoker set search_path='' as $$
 select (completed_at at time zone 'Europe/Istanbul')::date,count(*),sum(report_count)
 from public.recordings where (completed_at at time zone 'Europe/Istanbul')::date between first_day and last_day
 group by 1 order by 1
$$;
revoke execute on function public.daily_reports from public,anon;
grant execute on function public.daily_reports to authenticated;
insert into storage.buckets(id,name,public) values ('dictations','dictations',false);
create policy read_audio on storage.objects for select to authenticated
 using(bucket_id='dictations' and (storage.foldername(name))[1]=(select auth.uid())::text);
create policy add_audio on storage.objects for insert to authenticated
 with check(bucket_id='dictations' and (storage.foldername(name))[1]=(select auth.uid())::text);
