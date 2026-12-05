import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowDownLeft, ArrowUpRight, CalendarClock, Download, Upload } from "lucide-react";
import { supabaseServer } from "@/lib/supabase/server";
import { cn } from "@/lib/format";
import {
  APPROVAL_REWARD,
  DEFAULT_DOWNLOAD_COST,
  FIRST_UPLOAD_BONUS,
  WEEKLY_ALLOWANCE,
  refillLabel,
  uploaderShare,
} from "@/lib/credits";

export const metadata: Metadata = { title: "Credits" };

type Tx = {
  id: string;
  amount: number;
  kind: string;
  note: string | null;
  created_at: string;
};

const KIND_LABELS: Record<string, string> = {
  STARTER: "Welcome credits",
  WEEKLY_REFILL: "Weekly refill",
  UPLOAD_REWARD: "Upload approved",
  UPLOAD_BONUS: "Upload bonus",
  UPLOAD_EARNING: "Someone downloaded your upload",
  DOWNLOAD: "Downloaded a file",
  PURCHASE: "Bought credits",
  REFUND: "Refund",
  ADJUSTMENT: "Adjustment by Raff",
  BOOST: "Boosted an upload",
  BOUNTY_CREATE: "Posted a bounty",
  BOUNTY_REFUND: "Bounty refunded",
  BOUNTY_PAYOUT: "Won a bounty",
};

// Approval notes are internal debug strings ("reward=…, base=…"); hide those.
function txDetail(tx: Tx) {
  if (!tx.note || tx.kind === "UPLOAD_REWARD" || tx.kind === "WEEKLY_REFILL") return null;
  return tx.note;
}

export default async function CreditsPage() {
  const supabase = await supabaseServer();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) redirect("/profile?next=/credits");

  // Apply this week's refill if it hasn't happened yet (no-op otherwise).
  await supabase.rpc("claim_weekly_refill");

  const [{ data: profile }, { data: txs, error: txErr }] = await Promise.all([
    supabase.from("profiles").select("credits").eq("id", auth.user.id).maybeSingle(),
    supabase
      .from("credit_transactions")
      .select("id, amount, kind, note, created_at")
      .eq("user_id", auth.user.id)
      .order("created_at", { ascending: false })
      .limit(50),
  ]);

  const rows = (txs ?? []) as Tx[];
  const balance = profile?.credits ?? 0;

  return (
    <main className="page-narrow">
      <section className="wallet-card max-w-md p-6">
        <div className="flex items-center justify-between">
          <span className="text-sm font-semibold text-white/90">Raff credits</span>
          <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-xs font-semibold">Weekly</span>
        </div>
        <p className="mt-8 font-display text-[56px] font-semibold leading-none tabular-nums tracking-[-0.03em]">{balance}</p>
        <p className="mt-3 flex items-center gap-2 text-sm text-white/85">
          <CalendarClock size={16} strokeWidth={1.75} className="shrink-0" />
          {balance < WEEKLY_ALLOWANCE
            ? `Refills to ${WEEKLY_ALLOWANCE} ${refillLabel()}`
            : `Refills to ${WEEKLY_ALLOWANCE} every Sunday · earned credits are yours to keep`}
        </p>
      </section>

      <section className="card space-y-4">
        <h2 className="h2">How credits work</h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-lg bg-[#f2f2f7] p-4 dark:bg-[#2c2c2e]">
            <CalendarClock size={18} strokeWidth={1.5} className="text-[#6e6e73] dark:text-[#98989f]" />
            <div className="mt-2 font-medium">{WEEKLY_ALLOWANCE} free every week</div>
            <p className="mt-1 text-sm muted">
              Every Sunday your balance is topped back up to {WEEKLY_ALLOWANCE} — enough for{" "}
              {WEEKLY_ALLOWANCE / DEFAULT_DOWNLOAD_COST} files.
            </p>
          </div>
          <div className="rounded-lg bg-[#f2f2f7] p-4 dark:bg-[#2c2c2e]">
            <Download size={18} strokeWidth={1.5} className="text-[#6e6e73] dark:text-[#98989f]" />
            <div className="mt-2 font-medium">{DEFAULT_DOWNLOAD_COST} credits per file</div>
            <p className="mt-1 text-sm muted">You pay once; opening it again later is free.</p>
          </div>
          <div className="rounded-lg bg-[#f2f2f7] p-4 dark:bg-[#2c2c2e]">
            <Upload size={18} strokeWidth={1.5} className="text-[#6e6e73] dark:text-[#98989f]" />
            <div className="mt-2 font-medium">Upload to earn more</div>
            <p className="mt-1 text-sm muted">
              +{APPROVAL_REWARD} when approved (+{FIRST_UPLOAD_BONUS} on your first), then +{uploaderShare()} every
              time someone downloads it. Earned credits never reset.
            </p>
          </div>
        </div>
        <Link href="/upload" className="btn-primary">
          <Upload size={16} strokeWidth={1.5} /> Upload a file
        </Link>
      </section>

      <section className="space-y-3">
        <h2 className="h2">History</h2>

        {txErr && <p className="notice-error">{txErr.message}</p>}

        {rows.length === 0 ? (
          <p className="card text-sm muted">No transactions yet.</p>
        ) : (
          <ul className="card divide-y divide-black/[0.06] p-0 dark:divide-white/[0.06]">
            {rows.map((tx) => {
              const positive = tx.amount > 0;
              const detail = txDetail(tx);
              return (
                <li key={tx.id} className="flex items-center gap-3 px-5 py-4">
                  <span
                    className={cn(
                      "grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-[#f2f2f7] dark:bg-[#2c2c2e]",
                      positive ? "text-[#248a3d] dark:text-[#30d158]" : "text-[#6e6e73] dark:text-[#98989f]"
                    )}
                  >
                    {positive ? <ArrowDownLeft size={16} strokeWidth={1.5} /> : <ArrowUpRight size={16} strokeWidth={1.5} />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{KIND_LABELS[tx.kind] ?? tx.kind}</p>
                    <p className="truncate text-xs muted">
                      {new Date(tx.created_at).toLocaleString("en-GB", {
                        dateStyle: "medium",
                        timeStyle: "short",
                        timeZone: "Asia/Qatar",
                      })}
                      {detail ? ` · ${detail}` : ""}
                    </p>
                  </div>
                  <span
                    className={cn(
                      "shrink-0 font-medium tabular-nums",
                      positive ? "text-[#248a3d] dark:text-[#30d158]" : "text-[#3c3c43] dark:text-[#aeaeb2]"
                    )}
                  >
                    {positive ? "+" : ""}
                    {tx.amount}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </main>
  );
}
