create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  workplace text not null default '',
  email text not null default '',
  accent_color text not null default '#4f46e5',
  theme text not null default 'system' check (theme in ('light', 'dark', 'system')),
  setup_completed boolean not null default false,
  usual_start_time time not null default '08:00',
  usual_end_time time not null default '16:00',
  weekly_hours numeric(5,2) not null default 37 check (weekly_hours > 0 and weekly_hours <= 168),
  work_days smallint[] not null default '{1,2,3,4,5}',
  manager_email text not null default '',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

alter table public.profiles enable row level security;
create policy "Users can view their own profile" on public.profiles for select using (auth.uid() = id);
create policy "Users can insert their own profile" on public.profiles for insert with check (auth.uid() = id);
create policy "Users can update their own profile" on public.profiles for update using (auth.uid() = id) with check (auth.uid() = id);

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name, workplace, email)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', ''), coalesce(new.raw_user_meta_data->>'workplace', ''), coalesce(new.email, ''));
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute procedure public.handle_new_user();
