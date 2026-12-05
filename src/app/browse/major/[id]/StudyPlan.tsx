"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ChevronDown, Search, X } from "lucide-react";
import PinButton from "@/components/course/PinButton";
import CourseCode from "@/components/course/CourseCode";
import { cn } from "@/lib/format";
import { plural } from "@/lib/credits";

export type PlanRow = {
  year: number;
  term: number;
  elective: boolean;
  group: string | null;
  count: number;
  course: { id: string; code: string; name: string; credits: number | null };
};

const TERM_LABEL = ["", "Term 1", "Term 2", "Term 3"];

function CourseRow({ row, pinned, signedIn }: { row: PlanRow; pinned: boolean; signedIn: boolean }) {
  return (
    <div className="flex items-center gap-2">
      <Link
        href={`/course/${row.course.id}`}
        className="flex h-10 min-w-0 flex-1 items-center gap-3 rounded-lg px-3 transition-colors duration-150 ease-out hover:bg-[#f2f2f7] dark:hover:bg-[#2c2c2e]"
      >
        <span className="w-[96px] shrink-0">
          <CourseCode code={row.course.code} />
        </span>
        <span className="min-w-0 flex-1 truncate text-sm">{row.course.name}</span>
        <span className={cn("count shrink-0", row.count > 0 && "text-[#000000] dark:text-[#ffffff]")}>
          {row.count > 0 ? plural(row.count, "file") : <span className="hidden sm:inline">no files</span>}
        </span>
      </Link>
      {signedIn && <PinButton courseId={row.course.id} pinned={pinned} compact />}
    </div>
  );
}

export default function StudyPlan({
  rows,
  pinnedIds,
  signedIn,
}: {
  rows: PlanRow[];
  pinnedIds: string[];
  signedIn: boolean;
}) {
  const [q, setQ] = useState("");
  const pinned = useMemo(() => new Set(pinnedIds), [pinnedIds]);

  const years = useMemo(() => {
    const needle = q.trim().toLowerCase().replace(/\s+/g, "");
    const filtered = needle
      ? rows.filter(
          (r) =>
            r.course.code.toLowerCase().includes(needle) ||
            r.course.name.toLowerCase().replace(/\s+/g, "").includes(needle)
        )
      : rows;

    const byYear = new Map<number, Map<number, { required: PlanRow[]; pools: Map<string, PlanRow[]> }>>();
    for (const r of filtered) {
      const terms = byYear.get(r.year) ?? new Map();
      byYear.set(r.year, terms);
      const term = terms.get(r.term) ?? { required: [], pools: new Map() };
      terms.set(r.term, term);
      if (r.elective) {
        const key = r.group ?? "Electives";
        term.pools.set(key, [...(term.pools.get(key) ?? []), r]);
      } else {
        term.required.push(r);
      }
    }

    return [...byYear.entries()]
      .sort(([a], [b]) => a - b)
      .map(([year, terms]) => ({
        year,
        terms: [...terms.entries()].sort(([a], [b]) => a - b),
      }));
  }, [q, rows]);

  return (
    <div className="space-y-4">
      <label className="input flex items-center gap-2">
        <Search size={16} strokeWidth={1.5} className="shrink-0 text-[#6e6e73]" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={`Filter ${rows.length} courses`}
          aria-label="Filter courses"
          className="w-full bg-transparent outline-none"
        />
        {q && (
          <button type="button" onClick={() => setQ("")} aria-label="Clear filter" className="text-[#6e6e73] dark:text-[#98989f] hover:text-[#000000] dark:hover:text-[#ffffff]">
            <X size={16} strokeWidth={1.5} />
          </button>
        )}
      </label>

      {signedIn && (
        <p className="text-sm muted">Bookmark the courses you&apos;re taking to keep them on your home page</p>
      )}

      {years.map(({ year, terms }) => (
        <details key={year} open className="card group p-0">
          <summary className="flex cursor-pointer list-none items-center justify-between px-5 py-4">
            <span className="text-lg font-medium">Year {year}</span>
            <ChevronDown size={18} strokeWidth={1.5} className="text-[#6e6e73] transition-transform duration-200 ease-out group-open:rotate-180" />
          </summary>

          <div className="space-y-4 px-2 pb-4 sm:px-3">
            {terms.map(([term, { required, pools }]) => (
              <div key={term}>
                <div className="px-3 pb-2 text-sm font-medium text-[#6e6e73] dark:text-[#98989f]">
                  {TERM_LABEL[term] ?? `Term ${term}`}
                </div>
                {required.map((r) => (
                  <CourseRow key={r.course.id} row={r} pinned={pinned.has(r.course.id)} signedIn={signedIn} />
                ))}
                {[...pools.entries()].map(([label, options]) => (
                  <details key={label} className="group/pool mt-1 rounded-[10px] border border-dashed border-black/[0.12] dark:border-white/[0.12]" open={Boolean(q)}>
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-3 py-2.5 text-sm">
                      <span className="min-w-0">
                        <span className="font-medium">{label.replace(/:.*$/, "")}</span>
                        <span className="muted">
                          {" "}
                          · {label.includes(":") ? label.split(":").slice(1).join(":").trim() : plural(options.length, "option")}
                        </span>
                      </span>
                      <span className="flex shrink-0 items-center gap-2">
                        {options.some((o) => o.count > 0) && (
                          <span className="count">{plural(options.reduce((n, o) => n + o.count, 0), "file")}</span>
                        )}
                        <ChevronDown size={16} strokeWidth={1.5} className="text-[#6e6e73] transition-transform duration-200 ease-out group-open/pool:rotate-180" />
                      </span>
                    </summary>
                    <div className="pb-1">
                      {options.map((r) => (
                        <CourseRow key={r.course.id} row={r} pinned={pinned.has(r.course.id)} signedIn={signedIn} />
                      ))}
                    </div>
                  </details>
                ))}
              </div>
            ))}
          </div>
        </details>
      ))}

      {years.length === 0 && <p className="card text-sm muted">No courses match “{q}”.</p>}
    </div>
  );
}
