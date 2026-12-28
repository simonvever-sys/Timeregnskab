-- Each job can have its own pay period, for example from the 20th to the 19th.
-- Defaults (1 and 31) mean the calendar month.
alter table public.workplaces add column if not exists pay_start_day smallint not null default 1
  check (pay_start_day between 1 and 31);
alter table public.workplaces add column if not exists pay_end_day smallint not null default 31
  check (pay_end_day between 1 and 31);
