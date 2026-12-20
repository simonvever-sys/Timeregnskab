-- Web Push: one row per device that has enabled push notifications.
create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  endpoint text not null,
  p256dh text not null,
  auth text not null,
  user_agent text not null default '',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint push_subscriptions_user_endpoint_unique unique (user_id, endpoint)
);
alter table public.push_subscriptions enable row level security;
create policy "Users can view their own push subscriptions" on public.push_subscriptions for select using (auth.uid() = user_id);
create policy "Users can insert their own push subscriptions" on public.push_subscriptions for insert with check (auth.uid() = user_id);
create policy "Users can update their own push subscriptions" on public.push_subscriptions for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users can delete their own push subscriptions" on public.push_subscriptions for delete using (auth.uid() = user_id);

-- Bookkeeping for the reminder job, so the same reminder is never sent twice.
-- Row Level Security is on and there are no user policies: only the Edge Function (service role) touches it.
create table if not exists public.reminder_log (
  user_id uuid not null references auth.users(id) on delete cascade,
  work_date date not null,
  sent_count integer not null default 0,
  last_sent_at timestamptz,
  primary key (user_id, work_date)
);
alter table public.reminder_log enable row level security;
