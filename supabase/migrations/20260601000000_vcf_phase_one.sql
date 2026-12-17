begin;

create type public.vcf_role as enum ('member', 'department_leader', 'youth_leader', 'admin');
create type public.vcf_content_status as enum ('draft', 'published', 'cancelled');

create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  full_name text not null check (char_length(btrim(full_name)) between 2 and 100),
  interests text not null default '' check (char_length(interests) <= 240),
  talents text not null default '' check (char_length(talents) <= 240),
  preferred_activities text not null default '' check (char_length(preferred_activities) <= 240),
  adult_attested_at timestamptz not null,
  created_at timestamptz not null default now()
);
create table public.user_roles (
  user_id uuid primary key references auth.users on delete cascade,
  role public.vcf_role not null default 'member'
);
create table public.departments (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (char_length(btrim(name)) between 2 and 100),
  description text not null check (char_length(description) <= 500)
);
create table public.department_members (
  department_id uuid references public.departments on delete cascade,
  user_id uuid references public.profiles on delete cascade,
  is_leader boolean not null default false,
  primary key (department_id, user_id)
);
create table public.events (
  id uuid primary key default gen_random_uuid(),
  department_id uuid not null references public.departments on delete restrict,
  title text not null check (char_length(btrim(title)) between 2 and 100),
  category text not null check (category in ('Worship','Sports','Outreach','Fellowship','Learning')),
  description text not null check (char_length(btrim(description)) between 2 and 600),
  venue text not null check (char_length(btrim(venue)) between 2 and 120),
  starts_at timestamptz not null,
  deadline timestamptz check (deadline <= starts_at),
  capacity integer check (capacity between 1 and 5000),
  image_key text not null default 'worship' check (image_key in ('worship','sports','impact')),
  status public.vcf_content_status not null default 'draft'
);
create table public.event_registrations (
  event_id uuid references public.events on delete restrict,
  user_id uuid references public.profiles on delete cascade,
  created_at timestamptz not null default now(),
  primary key (event_id, user_id)
);
create table public.attendance (
  event_id uuid not null,
  user_id uuid not null,
  checked_in_at timestamptz not null default now(),
  checked_in_by uuid references auth.users on delete set null,
  primary key (event_id, user_id),
  foreign key (event_id,user_id) references public.event_registrations on delete cascade
);
create table public.announcements (
  id uuid primary key default gen_random_uuid(),
  department_id uuid not null references public.departments on delete restrict,
  title text not null check (char_length(btrim(title)) between 2 and 100),
  body text not null check (char_length(btrim(body)) between 2 and 700),
  status public.vcf_content_status not null default 'draft',
  created_at timestamptz not null default now()
);
create table public.activities (
  id uuid primary key default gen_random_uuid(),
  department_id uuid not null references public.departments on delete restrict,
  title text not null check (char_length(btrim(title)) between 2 and 100),
  description text not null check (char_length(btrim(description)) between 2 and 600),
  status public.vcf_content_status not null default 'draft'
);
create table public.activity_participation (
  activity_id uuid references public.activities on delete restrict,
  user_id uuid references public.profiles on delete cascade,
  primary key (activity_id,user_id)
);
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles on delete cascade,
  message text not null check (char_length(message) <= 240),
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references auth.users on delete set null,
  action text not null,
  target text not null,
  created_at timestamptz not null default now()
);

create index on public.events (status, starts_at);
create index on public.events (department_id);
create index on public.event_registrations (user_id);
create index on public.department_members (user_id);
create index on public.notifications (user_id, created_at desc);
create index on public.activity_participation (user_id);

create function public.vcf_staff() returns boolean
language sql stable security definer set search_path = ''
as $$ select exists(select 1 from public.user_roles where user_id = auth.uid() and role in ('admin','youth_leader')) $$;
create function public.vcf_admin() returns boolean
language sql stable security definer set search_path = ''
as $$ select exists(select 1 from public.user_roles where user_id = auth.uid() and role = 'admin') $$;
create function public.vcf_scope(department_key uuid) returns boolean
language sql stable security definer set search_path = ''
as $$ select public.vcf_staff() or exists(
  select 1 from public.department_members m join public.user_roles r on r.user_id=m.user_id
  where m.department_id=department_key and m.user_id=auth.uid() and m.is_leader and r.role='department_leader'
) $$;
create function public.vcf_event_scope(event_key uuid) returns boolean
language sql stable security definer set search_path = ''
as $$ select exists(select 1 from public.events e where e.id=event_key and public.vcf_scope(e.department_id)) $$;

alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;
alter table public.departments enable row level security;
alter table public.department_members enable row level security;
alter table public.events enable row level security;
alter table public.event_registrations enable row level security;
alter table public.attendance enable row level security;
alter table public.announcements enable row level security;
alter table public.activities enable row level security;
alter table public.activity_participation enable row level security;
alter table public.notifications enable row level security;
alter table public.audit_logs enable row level security;

revoke all on public.profiles, public.user_roles, public.departments, public.department_members, public.events, public.event_registrations, public.attendance, public.announcements, public.activities, public.activity_participation, public.notifications, public.audit_logs from anon, authenticated;
grant select on public.departments, public.events, public.announcements, public.activities to anon, authenticated;
grant select on public.profiles, public.user_roles, public.department_members, public.event_registrations, public.attendance, public.activity_participation, public.notifications, public.audit_logs to authenticated;
grant insert, update on public.departments, public.events, public.announcements, public.activities, public.department_members to authenticated;
grant delete on public.department_members to authenticated;
create policy profile_read on public.profiles for select to authenticated using (id = auth.uid() or public.vcf_staff());
create policy roles_read on public.user_roles for select to authenticated using (user_id = auth.uid() or public.vcf_admin());
create policy departments_read on public.departments for select to anon, authenticated using (true);
create policy departments_create on public.departments for insert to authenticated with check (public.vcf_staff());
create policy departments_edit on public.departments for update to authenticated using (public.vcf_staff()) with check (public.vcf_staff());
create policy assignments_read on public.department_members for select to authenticated using (user_id=auth.uid() or public.vcf_scope(department_id));
create policy assignments_write on public.department_members for all to authenticated using (public.vcf_staff()) with check (public.vcf_staff());

create policy published_events on public.events for select to anon, authenticated using (status = 'published');
create policy staff_events on public.events for select to authenticated using (public.vcf_scope(department_id));
create policy create_events on public.events for insert to authenticated with check (public.vcf_scope(department_id) and (status='draft' or public.vcf_staff()));
create policy edit_events on public.events for update to authenticated using (public.vcf_scope(department_id) and (status='draft' or public.vcf_staff())) with check (public.vcf_scope(department_id) and (status='draft' or public.vcf_staff()));
create policy registration_read on public.event_registrations for select to authenticated using (user_id = auth.uid() or public.vcf_event_scope(event_id));
create policy attendance_read on public.attendance for select to authenticated using (user_id = auth.uid() or public.vcf_event_scope(event_id));

create policy published_notes on public.announcements for select to authenticated using (status='published');
create policy staff_notes on public.announcements for select to authenticated using (public.vcf_scope(department_id));
create policy create_notes on public.announcements for insert to authenticated with check (public.vcf_scope(department_id) and (status='draft' or public.vcf_staff()));
create policy edit_notes on public.announcements for update to authenticated using (public.vcf_scope(department_id) and (status='draft' or public.vcf_staff())) with check (public.vcf_scope(department_id) and (status='draft' or public.vcf_staff()));

create policy published_activities on public.activities for select to authenticated using (status='published');
create policy staff_activities on public.activities for select to authenticated using (public.vcf_scope(department_id));
create policy create_activities on public.activities for insert to authenticated with check (public.vcf_scope(department_id) and (status='draft' or public.vcf_staff()));
create policy edit_activities on public.activities for update to authenticated using (public.vcf_scope(department_id) and (status='draft' or public.vcf_staff())) with check (public.vcf_scope(department_id) and (status='draft' or public.vcf_staff()));
create policy activity_interest_read on public.activity_participation for select to authenticated using (user_id = auth.uid());
create policy notification_read on public.notifications for select to authenticated using (user_id = auth.uid());
create policy audit_read on public.audit_logs for select to authenticated using (public.vcf_admin());

create function public.save_member_profile(p_name text, p_interests text, p_talents text, p_activities text, p_adult boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Sign in first.'; end if;
  update public.profiles set full_name=btrim(p_name), interests=p_interests, talents=p_talents, preferred_activities=p_activities where id=auth.uid();
  if not found then
    if p_adult is distinct from true then raise exception 'Youth onboarding is not open.'; end if;
    insert into public.profiles(id,full_name,interests,talents,preferred_activities,adult_attested_at)
    values (auth.uid(),btrim(p_name),p_interests,p_talents,p_activities,now());
  end if;
end $$;

create function public.register_for_event(event_key uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare item public.events%rowtype;
begin
  if not exists(select 1 from public.profiles where id=auth.uid()) then raise exception 'Complete onboarding first.'; end if;
  select * into item from public.events where id=event_key for update;
  if not found or item.status <> 'published' or coalesce(item.deadline,item.starts_at) <= clock_timestamp() then raise exception 'Registration is closed.'; end if;
  if exists(select 1 from public.event_registrations where event_id=event_key and user_id=auth.uid()) then return; end if;
  if item.capacity is not null and (select count(*) from public.event_registrations where event_id=event_key) >= item.capacity then raise exception 'This event is full.'; end if;
  insert into public.event_registrations(event_id,user_id) values (event_key,auth.uid());
  insert into public.notifications(user_id,message) values (auth.uid(),'Registration confirmed: ' || item.title);
end $$;

create function public.cancel_event_registration(event_key uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Sign in first.'; end if;
  perform 1 from public.events where id=event_key for update;
  if exists(select 1 from public.attendance where event_id=event_key and user_id=auth.uid()) then raise exception 'Checked-in registrations cannot be cancelled.'; end if;
  delete from public.event_registrations where event_id=event_key and user_id=auth.uid();
end $$;

create function public.set_activity_interest(activity_key uuid, interested boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not exists(select 1 from public.profiles where id=auth.uid()) then raise exception 'Complete onboarding first.'; end if;
  if interested then
    if not exists(select 1 from public.activities where id=activity_key and status='published') then raise exception 'Activity is not available.'; end if;
    insert into public.activity_participation(activity_id,user_id) values (activity_key,auth.uid()) on conflict do nothing;
  else delete from public.activity_participation where activity_id=activity_key and user_id=auth.uid(); end if;
end $$;

create function public.mark_notification_read(notification_key uuid) returns void
language sql security definer set search_path = ''
as $$ update public.notifications set read_at=coalesce(read_at,now()) where id=notification_key and user_id=auth.uid() $$;

create function public.event_roster(event_key uuid) returns table (user_id uuid, full_name text, checked_in boolean)
language plpgsql security definer set search_path = '' as $$
begin
  if not public.vcf_event_scope(event_key) then raise exception 'Not authorised.'; end if;
  return query select r.user_id,p.full_name,a.user_id is not null from public.event_registrations r
    join public.profiles p on p.id=r.user_id
    left join public.attendance a on a.event_id=r.event_id and a.user_id=r.user_id
    where r.event_id=event_key order by p.full_name;
end $$;

create function public.set_attendance(event_key uuid, member_key uuid, present boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.vcf_event_scope(event_key) then raise exception 'Not authorised.'; end if;
  perform 1 from public.events where id=event_key and status='published' for update;
  if not found then raise exception 'Attendance is available for published events.'; end if;
  if not public.vcf_event_scope(event_key) then raise exception 'Not authorised.'; end if;
  if present then
    insert into public.attendance(event_id,user_id,checked_in_by) values(event_key,member_key,auth.uid()) on conflict do nothing;
  else delete from public.attendance where event_id=event_key and user_id=member_key; end if;
  insert into public.audit_logs(actor_id, action, target) values(auth.uid(),case when present then 'check_in' else 'undo_check_in' end,event_key::text);
end $$;

create function public.assign_vcf_role(member_key uuid, new_role public.vcf_role) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.vcf_admin() or member_key=auth.uid() then raise exception 'Not authorised.'; end if;
  insert into public.user_roles(user_id,role) values(member_key,new_role)
    on conflict(user_id) do update set role=excluded.role;
  insert into public.audit_logs(actor_id,action,target) values(auth.uid(),'assign_role:' || new_role::text,member_key::text);
end $$;

create function public.vcf_content_audit() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.audit_logs(actor_id,action,target) values(auth.uid(),tg_table_name || ':' || lower(tg_op) || ':' || new.status::text,new.id::text);
  if tg_table_name = 'events' and tg_op = 'UPDATE' then
    if old.status='published' and (new.status='cancelled' or (new.status='published' and (old.starts_at,old.venue) is distinct from (new.starts_at,new.venue))) then
      insert into public.notifications(user_id,message)
        select user_id,case when new.status='cancelled' then 'Event cancelled: ' else 'Event details changed: ' end || new.title from public.event_registrations where event_id=new.id;
    end if;
  end if;
  return new;
end $$;
create trigger audit_events after insert or update on public.events for each row execute function public.vcf_content_audit();
create trigger audit_announcements after insert or update on public.announcements for each row execute function public.vcf_content_audit();
create trigger audit_activities after insert or update on public.activities for each row execute function public.vcf_content_audit();

revoke execute on function public.vcf_staff(), public.vcf_admin(), public.vcf_scope(uuid), public.vcf_event_scope(uuid), public.save_member_profile(text,text,text,text,boolean), public.register_for_event(uuid), public.cancel_event_registration(uuid), public.set_activity_interest(uuid,boolean), public.mark_notification_read(uuid), public.event_roster(uuid), public.set_attendance(uuid,uuid,boolean), public.assign_vcf_role(uuid,public.vcf_role), public.vcf_content_audit() from public, anon, authenticated;
grant execute on function public.vcf_staff(), public.vcf_admin(), public.vcf_scope(uuid), public.vcf_event_scope(uuid), public.save_member_profile(text,text,text,text,boolean), public.register_for_event(uuid), public.cancel_event_registration(uuid), public.set_activity_interest(uuid,boolean), public.mark_notification_read(uuid), public.event_roster(uuid), public.set_attendance(uuid,uuid,boolean), public.assign_vcf_role(uuid,public.vcf_role) to authenticated;

insert into public.departments(name,description) values
('Youth Leadership','Support youth ministry planning and coordination.'),
('Media and Communications','Tell stories through media, design and communications.'),
('Worship and Creative Arts','Make space for worship and creativity.'),
('Spiritual Development','Grow in faith through study and reflection.'),
('Outreach and Evangelism','Serve and welcome the wider community.'),
('Career and Entrepreneurship','Explore careers, skills and entrepreneurship.'),
('Events and Fellowship','Bring people together through youth events.');

commit;
