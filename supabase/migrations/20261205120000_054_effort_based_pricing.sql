-- 054_effort_based_pricing.sql
-- Price and reward by effort instead of a flat 2 credits.
--
--   Length        Price   Uploader per download   Approval (other / original work)
--   1–4 pages       2            +1                         +2 / +4
--   5–14 pages      3            +2                         +3 / +6
--   15–39 pages     4            +2                         +4 / +8
--   40+ pages       5            +3                         +5 / +10
--
-- "Original work" = types students write themselves: Notes, Study Guide,
-- Worked Examples, Summary, Cheat Sheet, Lab. Other types get the base reward.
-- Uploader share is half the price rounded up, so the rest (1–2 credits)
-- leaves circulation on every download. Moderator price and reward
-- overrides, the weekly refill (053) and the +10 first-upload bonus are unchanged.

create or replace function public.calculate_download_cost(pages integer)
returns integer
language sql
immutable
set search_path = public
as $$
  select case
    when coalesce(pages, 1) >= 40 then 5
    when coalesce(pages, 1) >= 15 then 4
    when coalesce(pages, 1) >= 5 then 3
    else 2
  end;
$$;

-- Half the price, rounded up (2→1, 3→2, 4→2, 5→3).
create or replace function public.calculate_uploader_share(cost integer)
returns integer
language sql
immutable
set search_path = public
as $$
  select case when coalesce(cost, 0) <= 0 then 0 else ceil(cost / 2.0)::integer end;
$$;

-- Approval reward: the price, doubled for original work.
create or replace function public.calculate_upload_reward(cost integer)
returns integer
language sql
immutable
set search_path = public
as $$
  select greatest(coalesce(cost, 0), 0);
$$;

create or replace function public.is_original_work(p_type text)
returns boolean
language sql
immutable
set search_path = public
as $$
  select coalesce(p_type, '') in ('Notes', 'Study Guide', 'Worked Examples', 'Summary', 'Cheat Sheet', 'Lab');
$$;

revoke execute on function public.is_original_work(text) from public, anon;

create or replace function public.approve_resource(p_resource_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uploader uuid;
  v_pages integer;
  v_type text;
  v_cost integer;
  v_cost_override integer;
  v_base_reward integer;
  v_reward integer;
  v_bonus integer := 0;
  v_quality_multiplier numeric(6, 2);
  v_reward_override integer;
begin
  if not public.is_mod() then
    raise exception 'Not authorized';
  end if;

  select uploader_id, page_count, type, cost_override, reward_override, quality_multiplier
  into v_uploader, v_pages, v_type, v_cost_override, v_reward_override, v_quality_multiplier
  from public.resources
  where id = p_resource_id
    and status = 'pending'
  for update;

  if not found then
    raise exception 'Resource not found or already reviewed';
  end if;

  v_cost := coalesce(v_cost_override, public.calculate_download_cost(v_pages));
  v_base_reward := public.calculate_upload_reward(v_cost)
                   * (case when public.is_original_work(v_type) then 2 else 1 end);
  v_reward := coalesce(
    v_reward_override,
    floor(v_base_reward * coalesce(v_quality_multiplier, 1.0))::integer
  );

  if v_uploader is not null and not exists (
    select 1 from public.resources
    where uploader_id = v_uploader and status = 'approved'
  ) then
    v_bonus := 10;
  end if;

  update public.resources
  set status = 'approved',
      cost = v_cost,
      rejected_reason = null
  where id = p_resource_id;

  if v_uploader is not null and v_reward + v_bonus > 0 then
    update public.profiles
    set credits = credits + v_reward + v_bonus
    where id = v_uploader;

    insert into public.credit_transactions (user_id, amount, kind, resource_id, note)
    values (
      v_uploader,
      v_reward + v_bonus,
      'UPLOAD_REWARD',
      p_resource_id,
      format('reward=%s, base=%s, original_work=%s, multiplier=%s, override=%s, first_upload_bonus=%s',
        v_reward, v_base_reward, public.is_original_work(v_type), coalesce(v_quality_multiplier, 1.0),
        coalesce(v_reward_override::text, 'null'), v_bonus)
    );
  end if;
end;
$$;

grant execute on function public.approve_resource(uuid) to authenticated;
revoke execute on function public.approve_resource(uuid) from public, anon;

-- Re-price existing files (moderator overrides are kept).
update public.resources
set cost = coalesce(cost_override, public.calculate_download_cost(page_count))
where cost is distinct from coalesce(cost_override, public.calculate_download_cost(page_count));
