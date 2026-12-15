import { NextResponse } from "next/server";
import { supabasePublic } from "@/lib/supabase/public";

export const dynamic = "force-dynamic";

/**
 * Health check. Vercel Cron calls it once a day (vercel.json) so the Supabase
 * free-tier project, which pauses after 7 days without requests, stays awake
 * before there's steady traffic. Also handy for an uptime monitor.
 */
export async function GET() {
  const supabase = supabasePublic();
  if (!supabase) return NextResponse.json({ ok: false, error: "Supabase env missing" }, { status: 500 });

  const started = Date.now();
  const { error } = await supabase.from("colleges").select("slug", { head: true, count: "exact" });
  const ms = Date.now() - started;

  if (error) return NextResponse.json({ ok: false, error: error.message, ms }, { status: 503 });
  return NextResponse.json({ ok: true, ms });
}
