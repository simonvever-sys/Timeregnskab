-- The reminder job runs on the server, so it needs to know which time zone "after work" refers to.
alter table public.profiles add column if not exists timezone text not null default 'Europe/Copenhagen';
