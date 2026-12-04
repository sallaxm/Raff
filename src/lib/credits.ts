/**
 * Client-side mirrors of the credit rules in Postgres
 * (see supabase/migrations/*_052_credit_economy_v2.sql and *_053_weekly_credit_refill.sql). The database is the
 * source of truth — these are only for showing numbers in the UI.
 */

/** Balances below this are topped back up to it every Sunday 00:00 (Qatar). */
export const WEEKLY_ALLOWANCE = 10;
/** Credits every new account starts with. */
export const STARTER_CREDITS = WEEKLY_ALLOWANCE;
/** Default price of a file (moderators can override per file). */
export const DEFAULT_DOWNLOAD_COST = 2;
/** Paid to the uploader when a moderator approves their file. */
export const APPROVAL_REWARD = 2;
/** One-time bonus on a student's first approved upload. */
export const FIRST_UPLOAD_BONUS = 10;

/** Mirrors public.calculate_download_cost(): flat price per file, whatever its length. */
export function downloadCost() {
  return DEFAULT_DOWNLOAD_COST;
}

/** Mirrors public.calculate_uploader_share(cost): earned per download. */
export function uploaderShare(cost: number = DEFAULT_DOWNLOAD_COST) {
  return cost <= 0 ? 0 : Math.max(1, Math.floor(cost * 0.5));
}

export function plural(n: number, word: string) {
  return `${n} ${word}${n === 1 ? "" : "s"}`;
}

/** Next refill: the coming Sunday 00:00 in Qatar (UTC+3, no daylight saving). */
export function nextRefillDate(now = new Date()) {
  const qatar = new Date(now.getTime() + 3 * 3600_000); // shift to Qatar wall-clock
  const daysUntilSunday = (7 - qatar.getUTCDay()) % 7 || 7;
  const next = Date.UTC(qatar.getUTCFullYear(), qatar.getUTCMonth(), qatar.getUTCDate() + daysUntilSunday);
  return new Date(next - 3 * 3600_000);
}

export function refillLabel(now = new Date()) {
  const days = Math.ceil((nextRefillDate(now).getTime() - now.getTime()) / 86_400_000);
  if (days <= 1) return "tonight at midnight";
  return `Sunday (in ${days} days)`;
}
