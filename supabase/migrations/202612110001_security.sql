-- Campus Helpdesk trusted identity and authorization schema.
-- Deploy to Supabase only after configuring project URL/auth redirect URLs.

create extension if not exists pgcrypto;

create type public.app_role as enum ('student', 'staff', 'admin');

create table public.departments (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

insert into public.departments(name) values
  ('Network Services'),
  ('Facilities & Hostel'),
  ('Accounts Office'),
  ('Student Services'),
  ('Lab Support'),
  ('Exam Cell')
on conflict (name) do nothing;

create table public.allowed_email_domains (
  domain text primary key check (domain = lower(domain) and domain <> ''),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.allowed_email_domains enable row level security;
create policy "only admins manage allowed domains" on public.allowed_email_domains
  for all using (public.is_admin()) with check (public.is_admin());
revoke all on public.allowed_email_domains from anon, authenticated;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role public.app_role not null default 'student',
  enrollment_number text unique,
  display_name text not null,
  college_email text not null unique,
  department_id uuid references public.departments(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint enrollment_required_for_student check (
    role <> 'student' or nullif(btrim(enrollment_number), '') is not null
  )
);

create table public.complaints (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique default ('REQ-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8))),
  student_id uuid not null references public.profiles(id),
  subject text not null check (char_length(subject) between 3 and 100),
  location text check (char_length(location) <= 120),
  description text not null check (char_length(description) between 3 and 2400),
  category text not null default 'other' check (category in ('network','residence','accounts','student','lab','exams','other')),
  priority text not null default 'low' check (priority in ('low','medium','high')),
  status text not null default 'new' check (status in ('new','assigned','active','waiting','resolved')),
  department_id uuid references public.departments(id),
  assigned_staff_id uuid references public.profiles(id),
  handoff text check (char_length(handoff) <= 600),
  ai_suggestion jsonb,
  ai_review_required boolean not null default true,
  ai_approved_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.complaint_updates (
  id uuid primary key default gen_random_uuid(),
  complaint_id uuid not null references public.complaints(id) on delete cascade,
  author_id uuid not null references public.profiles(id),
  body text not null check (char_length(body) between 1 and 1200),
  created_at timestamptz not null default now()
);

create table public.audit_logs (
  id bigint generated always as identity primary key,
  event_type text not null,
  actor_id uuid references public.profiles(id),
  target_id text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create or replace function public.current_role()
returns public.app_role language sql stable security definer set search_path = public as $$
  select role from public.profiles where id = auth.uid()
$$;

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select public.current_role() = 'admin'
$$;

create or replace function public.is_staff()
returns boolean language sql stable security definer set search_path = public as $$
  select public.current_role() in ('staff', 'admin')
$$;

create or replace function public.auth_email_verified()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1
    from auth.users
    where id = auth.uid()
      and (email_confirmed_at is not null or phone_confirmed_at is not null)
  )
$$;

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if exists (select 1 from public.allowed_email_domains where active) then
    if not exists (
      select 1 from public.allowed_email_domains
      where active and lower(new.email) like '%@' || domain
    ) then
      raise exception 'email is not an authorized college email domain';
    end if;
  end if;

  insert into public.profiles (id, role, enrollment_number, display_name, college_email)
  values (
    new.id,
    'student',
    nullif(btrim(new.raw_user_meta_data ->> 'enrollment_number'), ''),
    coalesce(nullif(btrim(new.raw_user_meta_data ->> 'display_name'), ''), split_part(new.email, '@', 1)),
    lower(new.email)
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.prevent_profile_escalation()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() and new.role is distinct from old.role then
    raise exception 'only admins may change roles';
  end;
  if not public.is_admin() and new.department_id is distinct from old.department_id then
    raise exception 'only admins may change departments';
  end;
  if auth.uid() is distinct from old.id and not public.is_admin() then
    raise exception 'users may only edit their own profile';
  end;
  return new;
end;
$$;

drop trigger if exists prevent_profile_escalation on public.profiles;
create trigger prevent_profile_escalation
  before update on public.profiles
  for each row execute function public.prevent_profile_escalation();

create or replace function public.touch_updated_at()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists touch_complaint_updated_at on public.complaints;
create trigger touch_complaint_updated_at
  before update on public.complaints
  for each row execute function public.touch_updated_at();

create or replace function public.audit_changes()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  event text;
begin
  event := case tg_table_name
    when 'complaints' then 'complaint_changed'
    when 'complaint_updates' then 'complaint_update'
    when 'profiles' then 'profile_changed'
    else 'record_changed'
  end;
  insert into public.audit_logs(event_type, actor_id, target_id, metadata)
  values (event, auth.uid(), coalesce(new.id::text, old.id::text),
          jsonb_build_object('table', tg_table_name, 'operation', tg_op));
  return coalesce(new, old);
end;
$$;

drop trigger if exists audit_complaint_changes on public.complaints;
create trigger audit_complaint_changes after insert or update or delete on public.complaints
  for each row execute function public.audit_changes();

drop trigger if exists audit_update_changes on public.complaint_updates;
create trigger audit_update_changes after insert or update or delete on public.complaint_updates
  for each row execute function public.audit_changes();

drop trigger if exists audit_profile_changes on public.profiles;
create trigger audit_profile_changes after update or delete on public.profiles
  for each row execute function public.audit_changes();

alter table public.departments enable row level security;
alter table public.profiles enable row level security;
alter table public.complaints enable row level security;
alter table public.complaint_updates enable row level security;
alter table public.audit_logs enable row level security;

create policy "verified users can read own profile" on public.profiles
  for select using (id = auth.uid() or public.is_admin() or public.is_staff());

create policy "users can update own non-privileged profile" on public.profiles
  for update using (id = auth.uid())
  with check (id = auth.uid());

create policy "admin manages profiles" on public.profiles
  for all using (public.is_admin()) with check (public.is_admin());

create policy "everyone can read active departments" on public.departments
  for select using (active or public.is_admin());

create policy "admin manages departments" on public.departments
  for all using (public.is_admin()) with check (public.is_admin());

create policy "students read their own complaints" on public.complaints
  for select using (
    student_id = auth.uid()
    or public.is_admin()
    or (
      public.current_role() = 'staff'
      and (department_id = (select department_id from public.profiles where id = auth.uid())
           or assigned_staff_id = auth.uid())
    )
  );

create policy "verified students create complaints" on public.complaints
  for insert with check (
    student_id = auth.uid()
    and public.current_role() = 'student'
    and public.auth_email_verified()
  );

create policy "staff triage authorized complaints" on public.complaints
  for update using (
    public.is_admin()
    or (
      public.current_role() = 'staff'
      and (department_id = (select department_id from public.profiles where id = auth.uid())
           or assigned_staff_id = auth.uid())
    )
  ) with check (
    public.is_admin()
    or (
      public.current_role() = 'staff'
      and (department_id = (select department_id from public.profiles where id = auth.uid())
           or assigned_staff_id = auth.uid())
    )
  );

create policy "student update visibility" on public.complaint_updates
  for select using (
    exists (
      select 1 from public.complaints c
      where c.id = complaint_id
      and (
        c.student_id = auth.uid()
        or public.is_admin()
        or (public.current_role() = 'staff'
            and (c.department_id = (select department_id from public.profiles where id = auth.uid())
                 or c.assigned_staff_id = auth.uid()))
      )
    )
  );

create policy "authorized staff add updates" on public.complaint_updates
  for insert with check (
    author_id = auth.uid()
    and exists (
      select 1 from public.complaints c
      where c.id = complaint_id
      and (
        public.is_admin()
        or (public.current_role() = 'staff'
            and (c.department_id = (select department_id from public.profiles where id = auth.uid())
                 or c.assigned_staff_id = auth.uid()))
      )
    )
  );

create policy "admin reads audit logs" on public.audit_logs
  for select using (public.is_admin());

-- Blocks direct inserts/updates/deletes by clients; trigger and server functions can write audit records.
revoke all on public.audit_logs from anon, authenticated;
grant select on public.audit_logs to authenticated;
grant select on public.departments to anon, authenticated;
grant select, insert, update on public.profiles to authenticated;
grant select, insert, update on public.complaints to authenticated;
grant select, insert on public.complaint_updates to authenticated;

create or replace function public.resolve_student_login_email(p_enrollment_number text)
returns table(college_email text)
language sql
security definer
set search_path = public
as $$
  select p.college_email
  from public.profiles p
  join auth.users u on u.id = p.id
  where p.role = 'student'
    and p.enrollment_number = btrim(p_enrollment_number)
    and u.email_confirmed_at is not null
  limit 1;
$$;

revoke all on function public.resolve_student_login_email(text) from public;
grant execute on function public.resolve_student_login_email(text) to anon, authenticated;

create or replace function public.log_auth_event(p_event_type text, p_metadata jsonb default '{}'::jsonb)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_event_type not in ('login_success', 'login_failed', 'logout', 'password_changed', 'reset_requested') then
    raise exception 'unsupported auth event';
  end;
  if p_event_type not in ('login_failed', 'reset_requested') and auth.uid() is null then
    raise exception 'authentication required';
  end;
  insert into public.audit_logs(event_type, actor_id, target_id, metadata)
  values (p_event_type, auth.uid(), null,
          p_metadata - 'password' - 'token' - 'api_key' - 'secret');
end;
$$;

revoke all on function public.log_auth_event(text, jsonb) from public;
grant execute on function public.log_auth_event(text, jsonb) to anon, authenticated;
