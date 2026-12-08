"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { EyeOff, Flag, Loader2, RotateCcw } from "lucide-react";
import { supabaseBrowser } from "@/lib/supabase/browser";
import { one, timeAgo } from "@/lib/format";
import { REPORT_REASONS } from "@/components/course/ReportButton";

type Course = { id: string; code: string; name: string };
type Resource = {
  id: string;
  title: string;
  type: string;
  status: string;
  course_id: string | null;
  uploader_id?: string | null;
  hidden_at?: string | null;
  hidden_reason?: string | null;
  courses: Course | Course[] | null;
};
type Report = {
  id: string;
  resource_id: string;
  reason: string;
  details: string | null;
  created_at: string;
  resources: Resource | Resource[] | null;
};

const REASON_LABEL: Record<string, string> = Object.fromEntries(REPORT_REASONS.map((r) => [r.value, r.label]));

/** Open reports grouped by file, with one-click hide, plus recently hidden files. */
export default function ReportsPanel() {
  const supabase = useMemo(() => supabaseBrowser(), []);
  const [reports, setReports] = useState<Report[]>([]);
  const [hidden, setHidden] = useState<Resource[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const fetchAll = useCallback(
    () =>
      Promise.all([
        supabase
          .from("resource_reports")
          .select("id, resource_id, reason, details, created_at, resources ( id, title, type, status, course_id, uploader_id, courses ( id, code, name ) )")
          .eq("status", "open")
          .order("created_at", { ascending: false })
          .limit(200),
        supabase
          .from("resources")
          .select("id, title, type, status, course_id, hidden_at, hidden_reason, courses ( id, code, name )")
          .eq("status", "hidden")
          .order("hidden_at", { ascending: false })
          .limit(20),
      ]),
    [supabase]
  );

  const apply = useCallback(([rep, hid]: Awaited<ReturnType<typeof fetchAll>>) => {
    if (rep.error) setMsg({ ok: false, text: rep.error.message });
    setReports((rep.data ?? []) as unknown as Report[]);
    setHidden((hid.data ?? []) as unknown as Resource[]);
    setLoading(false);
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    apply(await fetchAll());
  }, [apply, fetchAll]);

  useEffect(() => {
    let cancelled = false;
    void fetchAll().then((res) => !cancelled && apply(res));
    return () => {
      cancelled = true;
    };
  }, [apply, fetchAll]);

  // Group by file so three reports on one file show as one card.
  const groups = useMemo(() => {
    const map = new Map<string, { resource: Resource | null; reports: Report[] }>();
    for (const r of reports) {
      const g = map.get(r.resource_id) ?? { resource: one(r.resources), reports: [] };
      g.reports.push(r);
      map.set(r.resource_id, g);
    }
    return [...map.entries()].sort((a, b) => b[1].reports.length - a[1].reports.length);
  }, [reports]);

  async function run(key: string, fn: () => PromiseLike<{ error: { message: string } | null }>, ok: string) {
    setBusy(key);
    setMsg(null);
    const { error } = await fn();
    setBusy(null);
    if (error) return setMsg({ ok: false, text: error.message });
    setMsg({ ok: true, text: ok });
    await load();
  }

  const hide = (resourceId: string, reasons: string[]) =>
    run(
      `hide-${resourceId}`,
      () => supabase.rpc("hide_resource", { p_resource_id: resourceId, p_reason: reasons.map((r) => REASON_LABEL[r] ?? r).join(", ") }),
      "File hidden. It no longer shows up and can't be downloaded."
    );
  const dismissAll = (ids: string[]) =>
    run(
      `dismiss-${ids[0]}`,
      async () => {
        for (const id of ids) {
          const res = await supabase.rpc("dismiss_report", { p_report_id: id });
          if (res.error) return res;
        }
        return { error: null };
      },
      "Report dismissed."
    );
  const ban = (userId: string) => {
    if (!confirm("Ban this uploader? They won't be able to upload, download or report until a mod unbans them.")) return;
    void run(`ban-${userId}`, () => supabase.rpc("set_user_banned", { p_user_id: userId, p_banned: true }), "Uploader banned.");
  };
  const unhide = (resourceId: string) =>
    run(`unhide-${resourceId}`, () => supabase.rpc("unhide_resource", { p_resource_id: resourceId }), "File restored.");

  return (
    <section className="space-y-3">
      <div className="flex items-center gap-2">
        <Flag size={18} strokeWidth={1.5} className="text-[#ff3b30] dark:text-[#ff453a]" />
        <h2 className="h2">Reports</h2>
        <span className="count">{groups.length}</span>
      </div>

      {msg && <p className={msg.ok ? "notice-success" : "notice-error"}>{msg.text}</p>}

      {loading ? (
        <p className="text-sm muted">Loading…</p>
      ) : groups.length === 0 ? (
        <p className="card text-sm muted">No open reports.</p>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {groups.map(([resourceId, g]) => {
            const course = one(g.resource?.courses ?? null);
            const reasons = [...new Set(g.reports.map((r) => r.reason))];
            return (
              <div key={resourceId} className="card space-y-3">
                <div className="min-w-0">
                  <div className="truncate font-medium">{g.resource?.title ?? "File"}</div>
                  <div className="truncate text-sm muted">
                    {course ? (
                      <Link href={`/course/${course.id}`} className="hover:underline">
                        {course.code} · {course.name}
                      </Link>
                    ) : (
                      "Whole program"
                    )}{" "}
                    · {g.resource?.type} · {g.resource?.status}
                  </div>
                </div>

                <ul className="space-y-2">
                  {g.reports.map((r) => (
                    <li key={r.id} className="rounded-[10px] bg-[#f2f2f7] px-3 py-2 text-sm dark:bg-[#2c2c2e]">
                      <span className="badge-danger mr-2">{REASON_LABEL[r.reason] ?? r.reason}</span>
                      <span className="text-xs muted">{timeAgo(r.created_at)}</span>
                      {r.details && <p className="mt-1 break-words">{r.details}</p>}
                    </li>
                  ))}
                </ul>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => hide(resourceId, reasons)}
                    disabled={busy !== null}
                    className="btn-danger"
                  >
                    {busy === `hide-${resourceId}` ? (
                      <Loader2 size={16} strokeWidth={1.5} className="animate-spin" />
                    ) : (
                      <EyeOff size={16} strokeWidth={1.5} />
                    )}
                    Hide file
                  </button>
                  <a href={`/api/resource-preview/${resourceId}?redirect=1`} target="_blank" rel="noreferrer" className="btn-secondary">
                    Preview
                  </a>
                  <button
                    type="button"
                    onClick={() => dismissAll(g.reports.map((r) => r.id))}
                    disabled={busy !== null}
                    className="btn-ghost"
                  >
                    Dismiss
                  </button>
                  {g.resource?.uploader_id && (
                    <button
                      type="button"
                      onClick={() => ban(g.resource!.uploader_id!)}
                      disabled={busy !== null}
                      className="btn-ghost text-[#ff3b30] dark:text-[#ff453a]"
                    >
                      Ban uploader
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {hidden.length > 0 && (
        <details className="card">
          <summary className="cursor-pointer text-sm font-medium">Recently hidden ({hidden.length})</summary>
          <ul className="mt-3 divide-y divide-black/[0.06] dark:divide-white/[0.06]">
            {hidden.map((h) => {
              const course = one(h.courses);
              return (
                <li key={h.id} className="flex items-center gap-3 py-2.5">
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-medium">{h.title}</div>
                    <div className="truncate text-xs muted">
                      {course?.code ?? "Program"} · {h.hidden_reason || "Hidden"}
                      {h.hidden_at ? ` · ${timeAgo(h.hidden_at)}` : ""}
                    </div>
                  </div>
                  <button type="button" onClick={() => unhide(h.id)} disabled={busy !== null} className="btn-ghost shrink-0">
                    <RotateCcw size={14} strokeWidth={1.5} /> Restore
                  </button>
                </li>
              );
            })}
          </ul>
        </details>
      )}
    </section>
  );
}
