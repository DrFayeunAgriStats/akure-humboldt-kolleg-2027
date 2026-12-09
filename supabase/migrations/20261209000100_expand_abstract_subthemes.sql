-- The original track IDs are retained for existing abstracts.
alter table public.abstracts
  drop constraint abstracts_track_check,
  add constraint abstracts_track_check check (track between 1 and 9);
