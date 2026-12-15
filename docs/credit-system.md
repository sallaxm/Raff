# Credit System

Ledger-backed credits in Supabase. Every balance change happens inside a
`security definer` function and is logged in `credit_transactions`.
Rules live in `supabase/migrations/*_053_weekly_credit_refill.sql` and
`*_054_effort_based_pricing.sql`; the UI mirrors
them in `src/lib/credits.ts`.

## Rules

| Event | Credits | Ledger kind |
| --- | --- | --- |
| Sign up | +10 | `STARTER` |
| Every Sunday 00:00 (Qatar) | balance topped back **up to** 10 (no change if already ≥ 10) | `WEEKLY_REFILL` |
| Download a file (once per file; re-opening is free) | −2 to −5 by length (or the moderator's price) | `DOWNLOAD` |
| Someone downloads your file | +half the price, rounded up | `UPLOAD_EARNING` |
| Moderator approves your upload | +the price, doubled for Notes/Study Guide/Worked Examples/Summary/Cheat Sheet/Lab (× quality multiplier, or an exact override) | `UPLOAD_REWARD` |
| First approved upload | +10 one-time bonus (included in `UPLOAD_REWARD`) | `UPLOAD_REWARD` |

### Price by length

| File length | Price | Uploader per download | Approval (other / original work) |
| --- | --- | --- | --- |
| 1–4 pages | 2 | +1 | +2 / +4 |
| 5–14 pages | 3 | +2 | +3 / +6 |
| 15–39 pages | 4 | +2 | +4 / +8 |
| 40+ pages | 5 | +3 | +5 / +10 |

Longer files take more effort, so they cost more and pay their uploader more, and
writing your own notes earns double on approval. Each download moves about half
the price to the uploader and removes the rest, so credits circulate without inflating. New credits come only from the weekly
refill, signup and approvals. The refill tops up rather than adds, so unused
free credits don't pile up and throwaway accounts can't stockpile them; credits
earned above 10 are never reset. There are no paid credits.

## Weekly refill

- `refill_weekly_credits()` runs from pg_cron (`weekly-credit-refill`, `0 21 * * 6`
  UTC = Sunday 00:00 Qatar).
- `claim_weekly_refill()` applies a due refill for the signed-in user; the sidebar
  and Credits page call it, and every download applies it first. This covers weeks
  where the project was paused when the cron job should have run.
- Both use `profiles.last_refill_at` against `current_refill_week_start()`, so a user
  is refilled at most once per week. Banned users are skipped.

## Why these numbers

The previous version priced files by page count (1 credit per 5 pages) and paid
uploaders 60% of that once, at approval. Short files — the most useful past
papers — earned their uploaders 0 credits, popular files earned no more than
unused ones, and 20 free credits per new account made throwaway accounts the
cheapest way to download. See migration 052 for details.

## Functions

- `calculate_download_cost(pages)` — 2 / 3 / 4 / 5 for 1–4 / 5–14 / 15–39 / 40+ pages.
- `calculate_uploader_share(cost)` — `ceil(cost / 2)`, 0 for free files.
- `calculate_upload_reward(cost)` — the price; `approve_resource` doubles it when `is_original_work(type)`.
- `approve_resource(id)` / `approve_resource_with_reward(id, override)` — moderator
  approval; applies `reward_override` or `quality_multiplier`, plus first-upload bonus.
- `spend_credits_and_log_download(id)` — charges the stored `resources.cost`,
  records the download, pays the uploader their share.

## Moderator controls (per resource)

- `cost_override` — custom price (set by entering a cost in the moderator panel).
- `reward_override` — exact approval reward.
- `quality_multiplier` — multiplies the approval reward (0–5).

## Views

- `course_resource_counts` — approved files per course.
- `my_upload_stats` — downloads and credits earned per upload, for the signed-in user.

## Also available (no UI yet)

- Boosts (`create_boost`) and bounties (`create_bounty`, `award_bounty`).

## Integrity safeguards (migration 055)

- Every new upload must carry `resources.rights_confirmed_at` (the uploader ticked "my own work / permission to share / not a leaked exam or paid solution"). A `BEFORE INSERT` trigger rejects uploads without it, for every caller, and stamps the server time.
- Files can be reported (`report_resource`, reasons: copyright, leaked_exam, wrong_course, low_quality, other). Mods resolve reports on `/mod` with `hide_resource`, `dismiss_report` and `unhide_resource`.
- A hidden file has `status = 'hidden'`: it drops out of every listing and count, and both the download RPC and `/api/download/[id]` refuse it, including for people who already bought it.
- `profiles.banned` now blocks uploads, downloads (a trigger on `downloads`) and reports, as well as the weekly refill. Mods ban with `set_user_banned`.

## Private files (migration 056)

- The `resources` storage bucket is private, with a 50 MB per-file limit set on the bucket.
- `resources.storage_path` isn't readable by `anon` or `authenticated`. Files are only served as 15-second signed URLs from `/api/download/[id]` (after payment) and `/api/resource-preview/[id]`.
- New columns on `public.resources` need their own `grant select (column) ... to anon, authenticated`, because table-wide SELECT was replaced by column grants.
