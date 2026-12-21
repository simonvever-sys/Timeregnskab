-- A day can be a normal workday, a sick day or a day off. Sick and off days carry no times and no hours.
alter table public.time_entries add column if not exists day_type text not null default 'work'
  check (day_type in ('work', 'sick', 'off'));

alter table public.time_entries drop constraint if exists time_entries_end_after_start;
alter table public.time_entries add constraint time_entries_end_after_start
  check (day_type <> 'work' or end_time > start_time);
