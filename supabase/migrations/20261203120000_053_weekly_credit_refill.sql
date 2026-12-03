-- 053_weekly_credit_refill.sql
-- Replace paid top-ups with a free weekly refill.
--
--   Weekly refill   every Sunday 00:00 (Asia/Qatar) balances below 10 go back UP TO 10
--                   (a top-up, not +10: unused free credits don't pile up, and
--                   credits earned from uploads above 10 are never touched)
--   Signup          10 credits
--   Download        2 credits (moderators can still set a different price)
--   Earning         +1 per download of your upload, +2 on approval, +10 first approval
--
-- Refills are applied two ways, both guarded by "already refilled this week":
--   * a pg_cron job at the start of each week, and
--   * lazily for the signed-in user (claim_weekly_refill(), and before every
--     download) — so nobody misses a week if the project was paused at midnight.
--
-- Also removes the unused payments table (Tap checkout was never enabled).

-- ---------------------------------------------------------------------------
-- Ledger kind for refills
-- ---------------------------------------------------------------------------
alter table public.credit_transactions
  drop constraint if exists credit_transactions_kind_valid;

alter table public.credit_transactions
  add constraint credit_transactions_kind_valid
  check (
    kind in (
      'STARTER',
      'WEEKLY_REFILL',
      'UPLOAD_REWARD',
      'UPLOAD_BONUS',
      'UPLOAD_EARNING',
      'DOWNLOAD',
      'ADJUSTMENT',
      'REFUND',
      'BOOST',
      'BOUNTY_CREATE',
      'BOUNTY_REFUND',
      'BOUNTY_PAYOUT',
      'PURCHASE'  -- historical; purchases are no longer possible
    )
  );

alter table public.profiles
  add column if not exists last_refill_at timestamptz;

-- ---------------------------------------------------------------------------
-- Settings
-- ---------------------------------------------------------------------------
create or replace function public.weekly_credit_allowance()
returns integer
language sql
immutable
set search_path = public
as $$
  select 10;
$$;

-- Start of the current refill week: the most recent Sunday 00:00 in Qatar.
create or replace function public.current_refill_week_start()
returns timestamptz
language sql
stable
set search_path = public
as $$
  select (date_trunc('week', (now() at time zone 'Asia/Qatar') + interval '1 day') - interval '1 day')
         at time zone 'Asia/Qatar';
$$;

-- ---------------------------------------------------------------------------
-- Refill one user (internal). Returns credits added (0 if none were due).
-- ---------------------------------------------------------------------------
create or replace function public.refill_user_credits(p_user uuid)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_credits integer;
  v_last timestamptz;
  v_banned boolean;
  v_delta integer := 0;
begin
  select credits, last_refill_at, coalesce(banned, false)
  into v_credits, v_last, v_banned
  from public.profiles
  where id = p_user
  for update;

  if not found or v_banned then
    return 0;
  end if;

  -- Already handled this week
  if v_last is not null and v_last >= public.current_refill_week_start() then
    return 0;
  end if;

  v_delta := greatest(public.weekly_credit_allowance() - v_credits, 0);

  update public.profiles
  set credits = credits + v_delta,
      last_refill_at = now()
  where id = p_user;

  if v_delta > 0 then
    insert into public.credit_transactions (user_id, amount, kind, note)
    values (p_user, v_delta, 'WEEKLY_REFILL',
            format('Weekly refill to %s', public.weekly_credit_allowance()));
  end if;

  return v_delta;
end;
$$;

-- Signed-in user claims this week's refill (safe to call on every page load).
create or replace function public.claim_weekly_refill()
returns integer
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    return 0;
  end if;
  return public.refill_user_credits(auth.uid());
end;
$$;

-- Everyone (run by the scheduler).
create or replace function public.refill_weekly_credits()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid;
  v_count integer := 0;
begin
  for v_user in
    select id from public.profiles
    where (last_refill_at is null or last_refill_at < public.current_refill_week_start())
      and not coalesce(banned, false)
  loop
    if public.refill_user_credits(v_user) > 0 then
      v_count := v_count + 1;
    end if;
  end loop;
  return v_count;
end;
$$;

revoke execute on function public.refill_user_credits(uuid) from public, anon, authenticated;
revoke execute on function public.refill_weekly_credits() from public, anon, authenticated;
revoke execute on function public.claim_weekly_refill() from public, anon;
grant execute on function public.claim_weekly_refill() to authenticated;

-- ---------------------------------------------------------------------------
-- Downloads: apply a due refill first, then charge and pay the uploader
-- ---------------------------------------------------------------------------
create or replace function public.spend_credits_and_log_download(p_resource_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid := auth.uid();
  v_cost integer;
  v_share integer;
  v_title text;
  v_uploader uuid;
  v_status text;
  v_have integer;
  v_inserted integer;
begin
  if v_user is null then
    raise exception 'Not authenticated';
  end if;

  perform public.refill_user_credits(v_user);

  select cost, title, uploader_id, status
  into v_cost, v_title, v_uploader, v_status
  from public.resources
  where id = p_resource_id
  for update;

  if not found then
    raise exception 'Resource not found';
  end if;
  if v_status <> 'approved' then
    raise exception 'Resource not approved';
  end if;
  if v_uploader = v_user then
    raise exception 'Cannot download your own upload';
  end if;

  select credits into v_have
  from public.profiles
  where id = v_user
  for update;

  if coalesce(v_have, 0) < v_cost then
    raise exception 'Insufficient credits';
  end if;

  insert into public.downloads (user_id, resource_id)
  values (v_user, p_resource_id)
  on conflict (user_id, resource_id) do nothing;

  get diagnostics v_inserted = row_count;
  if v_inserted = 0 then
    raise exception 'Already downloaded';
  end if;

  update public.profiles
  set credits = credits - v_cost
  where id = v_user;

  insert into public.credit_transactions (user_id, resource_id, amount, kind, note)
  values (v_user, p_resource_id, -v_cost, 'DOWNLOAD', left(v_title, 120));

  v_share := public.calculate_uploader_share(v_cost);
  if v_uploader is not null and v_share > 0 then
    update public.profiles
    set credits = credits + v_share
    where id = v_uploader;

    if found then
      insert into public.credit_transactions (user_id, resource_id, amount, kind, note)
      values (v_uploader, p_resource_id, v_share, 'UPLOAD_EARNING', left(v_title, 120));
    end if;
  end if;
end;
$$;

grant execute on function public.spend_credits_and_log_download(uuid) to authenticated;
revoke execute on function public.spend_credits_and_log_download(uuid) from public, anon;

-- ---------------------------------------------------------------------------
-- Signup: 10 credits, counts as this week's refill
-- ---------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_institution text;
  v_inserted integer;
begin
  select id into v_institution
  from public.institutions
  where status = 'active'
  order by (id = 'udst') desc, id
  limit 1;

  insert into public.profiles (id, institution_id, role, credits, last_refill_at)
  values (new.id, v_institution, 'user', public.weekly_credit_allowance(), now())
  on conflict (id) do nothing;

  get diagnostics v_inserted = row_count;
  if v_inserted > 0 then
    insert into public.credit_transactions (user_id, amount, kind, note)
    values (new.id, public.weekly_credit_allowance(), 'STARTER', 'Starter credits on signup');
  end if;

  return new;
exception
  when others then
    raise warning 'handle_new_user warning for %: %', new.id, sqlerrm;
    return new;
end;
$$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Scheduler: Saturday 21:00 UTC = Sunday 00:00 in Qatar (UTC+3, no DST)
-- ---------------------------------------------------------------------------
do $$
begin
  begin
    create extension if not exists pg_cron;
  exception when others then
    raise notice 'pg_cron unavailable (%); refills will be applied lazily on next visit', sqlerrm;
  end;

  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule(jobid) from cron.job where jobname = 'weekly-credit-refill';
    perform cron.schedule('weekly-credit-refill', '0 21 * * 6', 'select public.refill_weekly_credits()');
  end if;
end
$$;

-- ---------------------------------------------------------------------------
-- Remove the never-used payments system (only if no payment was ever recorded)
-- ---------------------------------------------------------------------------
do $$
begin
  if to_regclass('public.payments') is not null then
    if exists (select 1 from public.payments) then
      raise notice 'payments table has rows; keeping it';
    else
      drop function if exists public.fulfill_payment(uuid, jsonb);
      drop table public.payments;
    end if;
  end if;
end
$$;
