/**
 * Client-side mirrors of the credit rules in Postgres
 * (see supabase/migrations/*_053_weekly_credit_refill.sql and *_054_effort_based_pricing.sql). The database is the
 * source of truth — these are only for showing numbers in the UI.
 */

/** Balances below this are topped back up to it every Sunday 00:00 (Qatar). */
export const WEEKLY_ALLOWANCE = 10;
/** Credits every new account starts with. */
export const STARTER_CREDITS = WEEKLY_ALLOWANCE;
/** One-time bonus on a student's first approved upload. */
export const FIRST_UPLOAD_BONUS = 10;

/** Length tiers. Mirrors public.calculate_download_cost(pages). */
export const PRICE_TIERS = [
  { label: "1–4 pages", minPages: 1, price: 2 },
  { label: "5–14 pages", minPages: 5, price: 3 },
  { label: "15–39 pages", minPages: 15, price: 4 },
  { label: "40+ pages", minPages: 40, price: 5 },
] as const;

/** Types students write themselves; approval pays double. Mirrors public.is_original_work(). */
export const ORIGINAL_WORK_TYPES = ["Notes", "Study Guide", "Worked Examples", "Summary", "Cheat Sheet", "Lab"];

/** Cheapest price (a short file). */
export const MIN_DOWNLOAD_COST = PRICE_TIERS[0].price;

/** Mirrors public.calculate_download_cost(pages). */
export function downloadCost(pages?: number | null) {
  const p = Math.max(pages ?? 1, 1);
  let price: number = PRICE_TIERS[0].price;
  for (const tier of PRICE_TIERS) if (p >= tier.minPages) price = tier.price;
  return price;
}

/** Mirrors public.calculate_uploader_share(cost): half the price, rounded up. */
export function uploaderShare(cost: number) {
  return cost <= 0 ? 0 : Math.ceil(cost / 2);
}

export function isOriginalWork(type: string) {
  return ORIGINAL_WORK_TYPES.includes(type);
}

/** Approval reward before moderator multiplier/override: the price, doubled for original work. */
export function approvalReward(cost: number, type: string) {
  return cost * (isOriginalWork(type) ? 2 : 1);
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
