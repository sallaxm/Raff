import { NextResponse } from "next/server";
import { supabasePublic } from "@/lib/supabase/public";
import { supabaseAdmin } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

/**
 * Health check. Vercel Cron calls it once a day (vercel.json) so the Supabase
 * free-tier project, which pauses after 7 days without requests, stays awake
 * before there's steady traffic. Also handy for an uptime monitor.
 *
 * `admin` says whether the server-only service key works (uploads, downloads
 * and moderation depend on it). Reading the private bucket's settings needs
 * that key, so a missing or wrong key shows up here. Never returns the key.
 */
export async function GET() {
  const supabase = supabasePublic();
  if (!supabase) return NextResponse.json({ ok: false, error: "Supabase env missing" }, { status: 500 });

  const started = Date.now();
  const { error } = await supabase.from("colleges").select("slug", { head: true, count: "exact" });
  const ms = Date.now() - started;

  let admin = false;
  try {
    const { data, error: bucketErr } = await supabaseAdmin().storage.getBucket("resources");
    admin = !bucketErr && data?.public === false;
  } catch {
    admin = false;
  }

  const ok = !error && admin;
  return NextResponse.json(
    { ok, ms, db: error ? error.message : "ok", admin: admin ? "ok" : "service key not working" },
    { status: ok ? 200 : 503 },
  );
}
