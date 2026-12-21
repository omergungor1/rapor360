-- Count only named cards, including names supplied during manual review.
alter table public.recordings drop column report_count;
alter table public.recordings add column report_count int generated always as
(jsonb_array_length(jsonb_path_query_array(cards, '$[*] ? (@.name like_regex "[^[:space:]]")'))) stored;
