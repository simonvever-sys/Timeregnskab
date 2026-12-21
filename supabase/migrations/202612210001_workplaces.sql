-- Several employers per login.
-- Job-specific settings move from profiles to workplaces; every time entry belongs to one workplace.
-- Additive and backfilled: the old profile columns are left in place.

create table if not exists public.workplaces (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (length(btrim(name)) > 0),
  accent_color text not null default '#4f46e5',
  manager_email text not null default '',
  weekly_hours numeric not null default 37 check (weekly_hours > 0 and weekly_hours <= 168),
  work_days smallint[] not null default '{1,2,3,4,5}',
  usual_start_time time not null default '08:00',
  usual_end_time time not null default '16:00',
  sort_order integer not null default 0,
  archived_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);
create index if not exists workplaces_user_idx on public.workplaces (user_id, sort_order);
alter table public.workplaces enable row level security;
create policy "Users can view their own workplaces" on public.workplaces for select using (auth.uid() = user_id);
create policy "Users can insert their own workplaces" on public.workplaces for insert with check (auth.uid() = user_id);
create policy "Users can update their own workplaces" on public.workplaces for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users can delete their own workplaces" on public.workplaces for delete using (auth.uid() = user_id);

-- One workplace per existing, finished profile, built from the settings the user already has.
insert into public.workplaces (user_id, name, accent_color, manager_email, weekly_hours, work_days, usual_start_time, usual_end_time)
select p.id, coalesce(nullif(btrim(p.workplace), ''), 'Mit job'), p.accent_color, p.manager_email, p.weekly_hours, p.work_days, p.usual_start_time, p.usual_end_time
from public.profiles p
where p.setup_completed
  and not exists (select 1 from public.workplaces w where w.user_id = p.id);

alter table public.time_entries add column if not exists workplace_id uuid references public.workplaces(id) on delete cascade;

update public.time_entries te
set workplace_id = (select w.id from public.workplaces w where w.user_id = te.user_id order by w.sort_order, w.created_at limit 1)
where te.workplace_id is null;

-- Safety net for a client that does not send workplace_id yet: use the user's first workplace.
create or replace function public.set_default_workplace()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.workplace_id is null then
    select w.id into new.workplace_id from public.workplaces w
    where w.user_id = new.user_id and w.archived_at is null
    order by w.sort_order, w.created_at limit 1;
  end if;
  return new;
end;
$$;
drop trigger if exists time_entries_default_workplace on public.time_entries;
create trigger time_entries_default_workplace before insert on public.time_entries
for each row execute function public.set_default_workplace();

-- One entry per day per workplace (it used to be one per day per user).
alter table public.time_entries drop constraint if exists time_entries_user_date_unique;
alter table public.time_entries add constraint time_entries_workplace_date_unique unique (workplace_id, work_date);

-- An entry may only point at one of the user's own workplaces.
drop policy if exists "Users can insert their own time entries" on public.time_entries;
create policy "Users can insert their own time entries" on public.time_entries for insert with check (
  auth.uid() = user_id
  and (workplace_id is null or exists (select 1 from public.workplaces w where w.id = workplace_id and w.user_id = auth.uid()))
);
drop policy if exists "Users can update their own time entries" on public.time_entries;
create policy "Users can update their own time entries" on public.time_entries for update using (auth.uid() = user_id) with check (
  auth.uid() = user_id
  and (workplace_id is null or exists (select 1 from public.workplaces w where w.id = workplace_id and w.user_id = auth.uid()))
);

-- Entries that exist before a user has any workplace (for instance a user who has not finished setup yet)
-- are adopted by the first workplace that user creates.
create or replace function public.adopt_orphan_entries()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  update public.time_entries set workplace_id = new.id
  where user_id = new.user_id and workplace_id is null;
  return new;
end;
$$;

drop trigger if exists workplaces_adopt_entries on public.workplaces;
create trigger workplaces_adopt_entries after insert on public.workplaces
for each row execute function public.adopt_orphan_entries();
