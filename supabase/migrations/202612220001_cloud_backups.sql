-- Automatic backup of a user's hours to their own cloud storage (Google Drive first).
-- cloud_backups: what the app may show. cloud_backup_tokens: the secret refresh token, never readable from the app.

create table if not exists public.cloud_backups (
  user_id uuid primary key references auth.users(id) on delete cascade,
  provider text not null default 'google_drive' check (provider in ('google_drive')),
  frequency_days smallint not null default 7 check (frequency_days in (1, 7, 14)),
  drive_file_id text,
  last_synced_at timestamptz,
  last_error text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

alter table public.cloud_backups enable row level security;
-- The app may only read its own row. Everything is written by the Edge Function with the service role.
create policy "Users can view their own cloud backup" on public.cloud_backups
  for select using (auth.uid() = user_id);

create table if not exists public.cloud_backup_tokens (
  user_id uuid primary key references auth.users(id) on delete cascade,
  refresh_token text not null,
  created_at timestamptz not null default timezone('utc', now())
);

-- RLS on with no policies: no client can read or write this table. Only the service role can.
alter table public.cloud_backup_tokens enable row level security;
