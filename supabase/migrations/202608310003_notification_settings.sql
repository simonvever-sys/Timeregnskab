create table if not exists public.notification_settings (
  user_id uuid primary key references auth.users(id) on delete cascade,
  enabled boolean not null default false,
  first_reminder_minutes integer not null default 15 check (first_reminder_minutes between 1 and 720),
  repeat_interval_minutes integer not null default 60 check (repeat_interval_minutes between 1 and 1440),
  max_reminders integer not null default 3 check (max_reminders between 1 and 10),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);
alter table public.notification_settings enable row level security;
create policy "Users can view their own notification settings" on public.notification_settings for select using (auth.uid() = user_id);
create policy "Users can insert their own notification settings" on public.notification_settings for insert with check (auth.uid() = user_id);
create policy "Users can update their own notification settings" on public.notification_settings for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users can delete their own notification settings" on public.notification_settings for delete using (auth.uid() = user_id);
