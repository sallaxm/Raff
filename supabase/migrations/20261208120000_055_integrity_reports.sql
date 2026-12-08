-- 055: academic-integrity safeguards
--
-- 1. Upload declaration. Every new file must carry rights_confirmed_at, set
--    when the uploader ticks "this is my own work / I have permission / not a
--    leaked exam or paid solution". A BEFORE INSERT trigger enforces it for
--    every caller (browser, API routes, service role), and stamps the server
--    time so the client can't backdate it. Rows uploaded before this
--    migration keep NULL.
-- 2. Hidden files. New resource status 'hidden'. Everything that serves files
--    already requires status = 'approved' (RLS, course counts, the download
--    RPC and the download API), so a hidden file disappears from listings and
--    can't be bought or re-downloaded.
-- 3. Reports. Signed-in students report a file through report_resource();
--    moderators read them on /mod and resolve them with hide_resource(),
--    dismiss_report() or unhide_resource().
-- 4. Bans. profiles.banned (migration 033) only stopped the weekly refill.
--    Now a banned account also can't upload, download or report, and mods
--    can ban or unban with set_user_banned().

-- ---------------------------------------------------------------------------
-- 1. Upload declaration
-- ---------------------------------------------------------------------------

alter table public.resources
  add column if not exists rights_confirmed_at timestamptz;

comment on column public.resources.rights_confirmed_at is
  'When the uploader confirmed the file is their own work or shared with permission, and is not a leaked exam or paid solution. Required for every upload since migration 055.';

create or replace function public.require_rights_confirmation()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if exists (
    select 1 from public.profiles
    where id = new.uploader_id and coalesce(banned, false)
  ) then
    raise exception 'This account is suspended' using errcode = 'insufficient_privilege';
  end if;

  if new.rights_confirmed_at is null then
    raise exception 'Confirm this is your own work or that you have permission to share it'
      using errcode = 'check_violation';
  end if;
  -- Server time, not whatever the client sent.
  new.rights_confirmed_at := now();
  return new;
end;
$$;

drop trigger if exists trg_require_rights_confirmation on public.resources;
create trigger trg_require_rights_confirmation
  before insert on public.resources
  for each row execute function public.require_rights_confirmation();

-- ---------------------------------------------------------------------------
-- 2. Hidden status
-- ---------------------------------------------------------------------------

alter table public.resources
  add column if not exists hidden_at timestamptz,
  add column if not exists hidden_reason text;

alter table public.resources drop constraint if exists resources_status_valid;
alter table public.resources
  add constraint resources_status_valid
  check (status in ('pending', 'approved', 'rejected', 'hidden'));

-- ---------------------------------------------------------------------------
-- 3. Reports
-- ---------------------------------------------------------------------------

create table if not exists public.resource_reports (
  id uuid primary key default gen_random_uuid(),
  resource_id uuid not null references public.resources(id) on delete cascade,
  reporter_id uuid not null references auth.users(id) on delete cascade,
  reason text not null
    check (reason in ('copyright', 'leaked_exam', 'wrong_course', 'low_quality', 'other')),
  details text check (char_length(details) <= 1000),
  status text not null default 'open'
    check (status in ('open', 'hidden', 'dismissed')),
  created_at timestamptz not null default now(),
  resolved_at timestamptz,
  resolved_by uuid references auth.users(id) on delete set null
);

-- One open report per person per file.
create unique index if not exists resource_reports_one_open
  on public.resource_reports (resource_id, reporter_id)
  where status = 'open';

create index if not exists resource_reports_open_idx
  on public.resource_reports (created_at desc)
  where status = 'open';

alter table public.resource_reports enable row level security;

drop policy if exists resource_reports_select on public.resource_reports;
create policy resource_reports_select on public.resource_reports
  for select to authenticated
  using (reporter_id = (select auth.uid()) or (select public.is_mod()));

-- No direct writes: report_resource() and the mod RPCs below are the only way in.
revoke all on public.resource_reports from anon, authenticated;
grant select on public.resource_reports to authenticated;

create or replace function public.report_resource(
  p_resource_id uuid,
  p_reason text,
  p_details text default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'Sign in to report a file';
  end if;

  if exists (select 1 from public.profiles where id = v_uid and coalesce(banned, false)) then
    raise exception 'This account is suspended';
  end if;

  if p_reason is null or p_reason not in ('copyright', 'leaked_exam', 'wrong_course', 'low_quality', 'other') then
    raise exception 'Pick a reason';
  end if;

  if not exists (
    select 1 from public.resources
    where id = p_resource_id and status in ('approved', 'pending')
  ) then
    raise exception 'File not found';
  end if;

  -- Light rate limit: 20 reports a day per person.
  if (
    select count(*) from public.resource_reports
    where reporter_id = v_uid and created_at > now() - interval '1 day'
  ) >= 20 then
    raise exception 'Too many reports today. Try again tomorrow.';
  end if;

  insert into public.resource_reports (resource_id, reporter_id, reason, details)
  values (p_resource_id, v_uid, p_reason, nullif(left(btrim(coalesce(p_details, '')), 1000), ''))
  on conflict (resource_id, reporter_id) where status = 'open'
  do update set reason = excluded.reason, details = excluded.details, created_at = now();
end;
$$;

-- Hide a file and close every open report on it.
create or replace function public.hide_resource(p_resource_id uuid, p_reason text default null)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_mod() then
    raise exception 'Not authorized';
  end if;

  update public.resources
  set status = 'hidden',
      hidden_at = now(),
      hidden_reason = nullif(left(btrim(coalesce(p_reason, '')), 500), '')
  where id = p_resource_id
    and status in ('approved', 'pending');

  if not found then
    raise exception 'File not found or already hidden';
  end if;

  update public.resource_reports
  set status = 'hidden', resolved_at = now(), resolved_by = auth.uid()
  where resource_id = p_resource_id and status = 'open';
end;
$$;

-- Put a hidden file back (e.g. a report turned out to be wrong).
create or replace function public.unhide_resource(p_resource_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_mod() then
    raise exception 'Not authorized';
  end if;

  update public.resources
  set status = 'approved', hidden_at = null, hidden_reason = null
  where id = p_resource_id and status = 'hidden';

  if not found then
    raise exception 'File is not hidden';
  end if;
end;
$$;

-- Close a report without touching the file.
create or replace function public.dismiss_report(p_report_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_mod() then
    raise exception 'Not authorized';
  end if;

  update public.resource_reports
  set status = 'dismissed', resolved_at = now(), resolved_by = auth.uid()
  where id = p_report_id and status = 'open';

  if not found then
    raise exception 'Report not found or already closed';
  end if;
end;
$$;

-- ---------------------------------------------------------------------------
-- 4. Bans
-- ---------------------------------------------------------------------------

-- Every paid download inserts a downloads row (spend_credits_and_log_download),
-- so blocking that insert blocks downloads for banned accounts.
create or replace function public.block_banned_downloads()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if exists (
    select 1 from public.profiles
    where id = new.user_id and coalesce(banned, false)
  ) then
    raise exception 'This account is suspended';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_block_banned_downloads on public.downloads;
create trigger trg_block_banned_downloads
  before insert on public.downloads
  for each row execute function public.block_banned_downloads();

create or replace function public.set_user_banned(p_user_id uuid, p_banned boolean)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_mod() then
    raise exception 'Not authorized';
  end if;
  if p_user_id = auth.uid() then
    raise exception 'You can''t ban yourself';
  end if;
  if exists (select 1 from public.profiles where id = p_user_id and role in ('mod', 'admin')) then
    raise exception 'Moderators can''t be banned here';
  end if;

  update public.profiles set banned = coalesce(p_banned, false) where id = p_user_id;
  if not found then
    raise exception 'Account not found';
  end if;
end;
$$;

revoke all on function public.set_user_banned(uuid, boolean) from public, anon;
revoke all on function public.block_banned_downloads() from public, anon, authenticated;
grant execute on function public.set_user_banned(uuid, boolean) to authenticated;

revoke all on function public.report_resource(uuid, text, text) from public, anon;
revoke all on function public.hide_resource(uuid, text) from public, anon;
revoke all on function public.unhide_resource(uuid) from public, anon;
revoke all on function public.dismiss_report(uuid) from public, anon;
revoke all on function public.require_rights_confirmation() from public, anon, authenticated;

grant execute on function public.report_resource(uuid, text, text) to authenticated;
grant execute on function public.hide_resource(uuid, text) to authenticated;
grant execute on function public.unhide_resource(uuid) to authenticated;
grant execute on function public.dismiss_report(uuid) to authenticated;
