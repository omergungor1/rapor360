alter table public.recordings add column transcription_model text
  not null default 'gpt-4o-mini-transcribe'
  check (transcription_model in ('gpt-transcribe','gpt-4o-transcribe','gpt-4o-mini-transcribe'));
grant insert (transcription_model) on public.recordings to authenticated;
