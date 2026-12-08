"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { Flag, Loader2, X } from "lucide-react";
import { supabaseBrowser } from "@/lib/supabase/browser";
import { cn } from "@/lib/format";

export const REPORT_REASONS = [
  { value: "copyright", label: "Copyright", hint: "Someone else's work shared without permission" },
  { value: "leaked_exam", label: "Leaked exam", hint: "An exam or quiz that wasn't released to students" },
  { value: "wrong_course", label: "Wrong course", hint: "Filed under the wrong course or program" },
  { value: "low_quality", label: "Low quality", hint: "Unreadable, empty, or not what the title says" },
  { value: "other", label: "Other", hint: "Something else a moderator should look at" },
] as const;

type Reason = (typeof REPORT_REASONS)[number]["value"];

/** Small flag button on a file row; opens a sheet to report the file to moderators. */
export default function ReportButton({ resourceId, title }: { resourceId: string; title: string }) {
  const supabase = useMemo(() => supabaseBrowser(), []);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<Reason | null>(null);
  const [details, setDetails] = useState("");
  const [state, setState] = useState<"idle" | "busy" | "done" | "login">("idle");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const d = dialogRef.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  async function start() {
    setError(null);
    setReason(null);
    setDetails("");
    const { data } = await supabase.auth.getUser();
    setState(data.user ? "idle" : "login");
    setOpen(true);
  }

  async function submit() {
    if (!reason) return setError("Pick a reason.");
    setState("busy");
    setError(null);
    const { error: rpcError } = await supabase.rpc("report_resource", {
      p_resource_id: resourceId,
      p_reason: reason,
      p_details: details.trim() || null,
    });
    if (rpcError) {
      setState("idle");
      setError(rpcError.message);
      return;
    }
    setState("done");
  }

  return (
    <>
      <button
        type="button"
        onClick={start}
        className="btn-ghost h-9 w-9 shrink-0 justify-center p-0 text-[#8e8e93] hover:text-[#ff3b30] dark:text-[#8e8e93] dark:hover:text-[#ff453a]"
        aria-label={`Report ${title}`}
        title="Report this file"
      >
        <Flag size={15} strokeWidth={1.5} />
      </button>

      <dialog
        ref={dialogRef}
        onClose={() => setOpen(false)}
        onClick={(e) => e.target === dialogRef.current && setOpen(false)}
        className="m-0 mt-auto w-full max-w-none rounded-t-[22px] bg-transparent p-0 backdrop:bg-black/40 backdrop:backdrop-blur-sm sm:m-auto sm:max-w-md sm:rounded-[22px]"
      >
        <div className="space-y-4 rounded-t-[22px] bg-white text-black shadow-2xl dark:bg-[#1c1c1e] dark:text-white p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:rounded-[22px]">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 className="text-lg font-semibold">Report this file</h2>
              <p className="truncate text-sm muted">{title}</p>
            </div>
            <button type="button" onClick={() => setOpen(false)} className="btn-ghost h-9 w-9 justify-center p-0" aria-label="Close">
              <X size={18} strokeWidth={1.5} />
            </button>
          </div>

          {state === "login" ? (
            <div className="space-y-3">
              <p className="text-sm muted">Sign in with your UDST email to report a file. Reports go to the moderators, not the uploader.</p>
              <Link href="/profile" className="btn-primary w-full justify-center">
                Sign in
              </Link>
            </div>
          ) : state === "done" ? (
            <div className="space-y-3">
              <p className="notice-success">Thanks. A moderator will review it, and files that break the rules are taken down.</p>
              <button type="button" onClick={() => setOpen(false)} className="btn-secondary w-full justify-center">
                Done
              </button>
            </div>
          ) : (
            <>
              <fieldset className="space-y-2">
                <legend className="label">What&apos;s wrong?</legend>
                {REPORT_REASONS.map((r) => (
                  <label
                    key={r.value}
                    className={cn(
                      "flex cursor-pointer items-start gap-3 rounded-[12px] border px-3.5 py-2.5 transition-colors duration-150 ease-out",
                      reason === r.value
                        ? "border-accent bg-accent-soft dark:border-accent-ink dark:bg-accent-ink/[0.12]"
                        : "border-black/[0.08] dark:border-white/[0.1]"
                    )}
                  >
                    <input
                      type="radio"
                      name={`reason-${resourceId}`}
                      value={r.value}
                      checked={reason === r.value}
                      onChange={() => setReason(r.value)}
                      className="mt-1 accent-accent"
                    />
                    <span>
                      <span className="block text-sm font-medium">{r.label}</span>
                      <span className="block text-xs muted">{r.hint}</span>
                    </span>
                  </label>
                ))}
              </fieldset>

              <div>
                <label className="label" htmlFor={`details-${resourceId}`}>
                  Details (optional)
                </label>
                <textarea
                  id={`details-${resourceId}`}
                  value={details}
                  onChange={(e) => setDetails(e.target.value)}
                  maxLength={1000}
                  rows={3}
                  placeholder="e.g. This is the Fall 2025 final, it was never released"
                  className="input resize-none"
                />
              </div>

              {error && <p className="notice-error">{error}</p>}

              <button type="button" onClick={submit} disabled={state === "busy" || !reason} className="btn-danger w-full justify-center">
                {state === "busy" && <Loader2 size={16} strokeWidth={1.5} className="animate-spin" />}
                Send report
              </button>
              <p className="text-center text-xs muted">
                See how takedowns work in the{" "}
                <Link href="/terms#takedown" className="underline underline-offset-4">
                  Terms of Use
                </Link>
                .
              </p>
            </>
          )}
        </div>
      </dialog>
    </>
  );
}
