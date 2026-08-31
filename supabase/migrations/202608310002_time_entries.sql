create table if not exists public.time_entries (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
  work_date date not null, start_time time not null, end_time time not null, calculated_hours numeric(5,2) not null check (calculated_hours > 0),
  notes text not null default '', created_at timestamptz not null default timezone('utc', now()), updated_at timestamptz not null default timezone('utc', now()),
  constraint time_entries_user_date_unique unique (user_id, work_date), constraint time_entries_end_after_start check (end_time > start_time)
);
alter table public.time_entries enable row level security;
create policy "Users can view their own time entries" on public.time_entries for select using (auth.uid() = user_id);
create policy "Users can insert their own time entries" on public.time_entries for insert with check (auth.uid() = user_id);
create policy "Users can update their own time entries" on public.time_entries for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users can delete their own time entries" on public.time_entries for delete using (auth.uid() = user_id);
