-- 056: keep files behind the credit system
--
-- Found in the launch check: the `resources` storage bucket was public, and
-- anyone (even signed out) could read resources.storage_path through the API.
-- Together that let anyone download every approved file for free, forever,
-- including files a moderator had hidden. Downloads are meant to go only
-- through /api/download/[id], which checks payment and status and hands out a
-- 15-second signed URL.
--
-- 1. Make the bucket private and set the 50 MB per-file limit on the bucket
--    itself (it was relying on the project-wide default).
-- 2. Hide storage_path from anon and authenticated. Every other column stays
--    readable (RLS still limits which rows). Server routes use the service
--    role and still see it. Uploads keep working: INSERT is a separate
--    privilege and the upload form doesn't read the row back.

update storage.buckets
set public = false,
    file_size_limit = 52428800 -- 50 MB
where id = 'resources';

revoke select on public.resources from anon, authenticated;

do $$
declare
  v_cols text;
begin
  select string_agg(quote_ident(column_name), ', ' order by ordinal_position)
  into v_cols
  from information_schema.columns
  where table_schema = 'public'
    and table_name = 'resources'
    and column_name <> 'storage_path';

  execute format('grant select (%s) on public.resources to anon, authenticated', v_cols);
end;
$$;

comment on column public.resources.storage_path is
  'Private. Not readable by anon/authenticated (migration 056); files are served only through signed URLs from /api/download/[id]. New columns on this table need their own SELECT grant.';
