# Credit System

Ledger-backed credits in Supabase. Every balance change happens inside a
`security definer` function and is logged in `credit_transactions`.
Rules live in `supabase/migrations/*_052_credit_economy_v2.sql` and
`*_053_weekly_credit_refill.sql`; the UI mirrors
them in `src/lib/credits.ts`.

## Rules

| Event | Credits | Ledger kind |
| --- | --- | --- |
| Sign up | +10 | `STARTER` |
| Every Sunday 00:00 (Qatar) | balance topped back **up to** 10 (no change if already ≥ 10) | `WEEKLY_REFILL` |
| Download a file (once per file; re-opening is free) | −2 (or the moderator's price) | `DOWNLOAD` |
| Someone downloads your file | +half the price, min 1 (normally +1) | `UPLOAD_EARNING` |
| Moderator approves your upload | +2 (× quality multiplier, or an exact override) | `UPLOAD_REWARD` |
| First approved upload | +10 one-time bonus (included in `UPLOAD_REWARD`) | `UPLOAD_REWARD` |

At the default price each download moves 1 credit to the uploader and removes 1,
so credits circulate without inflating. New credits come only from the weekly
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

- `calculate_download_cost(pages)` — flat 2 (argument kept for compatibility).
- `calculate_uploader_share(cost)` — `max(1, floor(cost / 2))`, 0 for free files.
- `calculate_upload_reward(cost)` — 2.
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
