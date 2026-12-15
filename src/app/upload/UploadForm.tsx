"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { PDFDocument } from "pdf-lib";
import { BookOpen, Search, UploadCloud, X } from "lucide-react";
import { supabaseBrowser } from "@/lib/supabase/browser";
import CourseCode from "@/components/course/CourseCode";
import { approvalReward, downloadCost, FIRST_UPLOAD_BONUS, isOriginalWork, plural, uploaderShare } from "@/lib/credits";
import { cn } from "@/lib/format";
import { RESOURCE_TYPES } from "@/lib/resourceTypes";

export type CourseOption = { id: string; code: string; name: string; institution_id: string };
export type ProgramOption = { id: string; name: string; short_name: string | null; institution_id: string };

const CATEGORIES = RESOURCE_TYPES;

// Page counting is attempted for PDF and DOCX only.
/** Matches the storage bucket limit. */
const MAX_FILE_MB = 50;
const MAX_FILE_BYTES = MAX_FILE_MB * 1024 * 1024;

function formatMb(bytes: number) {
  return `${(bytes / (1024 * 1024)).toFixed(bytes < 10 * 1024 * 1024 ? 1 : 0)} MB`;
}

const ACCEPT = ".pdf,.docx,.pptx,.xlsx,.txt,.md,.zip,.rar,.7z,.png,.jpg,.jpeg,.webp";

type Target = "course" | "program";

async function countPdfPages(file: File): Promise<number | null> {
  try {
    const buf = await file.arrayBuffer();
    const pdf = await PDFDocument.load(buf, { ignoreEncryption: true });
    const pageCount = pdf.getPageCount();
    return pageCount > 0 ? pageCount : null;
  } catch {
    return null;
  }
}

async function countDocxPages(file: File): Promise<number | null> {
  try {
    // Mammoth doesn't reliably give "pages" (Word pages are layout-dependent),
    // so we use a heuristic: estimate pages based on word count.
    // If you later want, we can move this to server for better parsing.
    const mammoth = await import("mammoth/mammoth.browser");

    const buf = await file.arrayBuffer();
    const { value } = await mammoth.extractRawText({ arrayBuffer: buf });
    const words = String(value || "")
      .trim()
      .split(/\s+/)
      .filter(Boolean).length;

    if (!words) return null;

    // Heuristic: ~350 words/page (rough). Clamp min 1.
    return Math.max(1, Math.round(words / 350));
  } catch {
    return null;
  }
}

async function detectPages(file: File): Promise<number | null> {
  const name = file.name.toLowerCase();

  if (name.endsWith(".pdf")) return await countPdfPages(file);
  if (name.endsWith(".docx")) return await countDocxPages(file);

  // Could add pptx/xlsx heuristics later if you want.
  return null;
}/** Type-ahead course picker (code or name). */
function CoursePicker({
  value,
  onChange,
}: {
  value: CourseOption | null;
  onChange: (c: CourseOption | null) => void;
}) {
  const supabase = useMemo(() => supabaseBrowser(), []);
  const [q, setQ] = useState("");
  const [found, setResults] = useState<CourseOption[]>([]);
  const results = q.trim().length >= 2 ? found : [];

  useEffect(() => {
    const needle = q.trim();
    if (needle.length < 2) return;
    let cancelled = false;
    const t = setTimeout(async () => {
      const code = needle.replace(/\s+/g, "").toUpperCase().replace(/[\\%_,()]/g, "");
      const name = needle.replace(/[\\%_,()]/g, "");
      const { data } = await supabase
        .from("courses")
        .select("id, code, name, institution_id")
        .or(`code.ilike.${code}%,name.ilike.%${name}%`)
        .order("code")
        .limit(12);
      if (!cancelled) setResults((data ?? []) as CourseOption[]);
    }, 200);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [q, supabase]);

  if (value) {
    return (
      <div className="flex items-center gap-3 rounded-[10px] border border-black/[0.08] bg-[#f2f2f7] px-4 py-3 dark:border-white/[0.08] dark:bg-[#2c2c2e]">
        <BookOpen size={18} strokeWidth={1.5} className="shrink-0 text-[#6e6e73] dark:text-[#98989f]" />
        <div className="min-w-0 flex-1">
          <CourseCode code={value.code} />
          <div className="truncate text-sm muted">{value.name}</div>
        </div>
        <button type="button" onClick={() => onChange(null)} className="btn-ghost px-2" aria-label="Change course">
          <X size={16} strokeWidth={1.5} /> Change
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <label className="input flex items-center gap-2">
        <Search size={16} strokeWidth={1.5} className="shrink-0 text-[#6e6e73] dark:text-[#98989f]" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Type a course code or name, e.g. MATH1030"
          aria-label="Find your course"
          className="w-full bg-transparent outline-none"
          autoComplete="off"
        />
      </label>
      {results.length > 0 && (
        <ul className="max-h-72 overflow-y-auto rounded-lg border border-black/[0.08] dark:border-white/[0.08]">
          {results.map((c) => (
            <li key={c.id}>
              <button
                type="button"
                onClick={() => onChange(c)}
                className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm transition-colors duration-150 ease-out hover:bg-[#f2f2f7] dark:hover:bg-[#2c2c2e]"
              >
                <span className="w-[96px] shrink-0"><CourseCode code={c.code} /></span>
                <span className="truncate">{c.name}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {q.trim().length >= 2 && results.length === 0 && (
        <p className="px-1 text-xs muted">No courses found. Check the code on your timetable.</p>
      )}
    </div>
  );
}

export default function UploadForm({
  initialCourse,
  programs,
  defaultProgramId,
}: {
  initialCourse: CourseOption | null;
  programs: ProgramOption[];
  defaultProgramId: string | null;
}) {
  const supabase = useMemo(() => supabaseBrowser(), []);

  const [target, setTarget] = useState<Target>("course");
  const [course, setCourse] = useState<CourseOption | null>(initialCourse);
  const [programId, setProgramId] = useState(defaultProgramId ?? programs[0]?.id ?? "");
  const [type, setType] = useState<string>("Notes");
  const [confirmed, setConfirmed] = useState(false);
  const [title, setTitle] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [detectedPages, setDetectedPages] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [done, setDone] = useState<{ courseId: string | null; reward: number; share: number } | null>(null);

  // Live estimate: price follows length, approval pays double for original work
  const pages = detectedPages ?? 1;
  const price = downloadCost(pages);
  const reward = approvalReward(price, type);
  const share = uploaderShare(price);

  useEffect(() => {
    let cancelled = false;
    setDetectedPages(null);
    // Skip counting pages of oversized files: parsing them can freeze a phone.
    if (file && file.size <= MAX_FILE_BYTES) void detectPages(file).then((p) => !cancelled && setDetectedPages(p));
    return () => {
      cancelled = true;
    };
  }, [file]);

  async function upload() {
    setMsg(null);
    const fail = (text: string) => setMsg({ ok: false, text });

    if (!file) return fail("Choose a file to upload.");
    if (file.size > MAX_FILE_BYTES) {
      return fail(
        `This file is ${formatMb(file.size)}. The limit is ${MAX_FILE_MB} MB, so compress the PDF first (see the tip under the file box) and try again.`
      );
    }
    if (target === "course" && !course) return fail("Pick the course this file is for.");
    const program = programs.find((p) => p.id === programId);
    if (target === "program" && !program) return fail("Pick a program.");
    if (!confirmed) return fail("Tick the box to confirm you have the right to share this file.");

    setBusy(true);
    try {
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) return fail("Please log in first.");

      const path = `${auth.user.id}/${crypto.randomUUID()}-${file.name}`;
      const { error: uploadError } = await supabase.storage.from("resources").upload(path, file, { upsert: false });
      if (uploadError) return fail(uploadError.message);

      const pageCount = detectedPages ?? 1;
      const cost = downloadCost(pageCount); // the database recomputes this too

      const { error: insertError } = await supabase.from("resources").insert({
        institution_id: target === "course" ? course!.institution_id : program!.institution_id,
        uploader_id: auth.user.id,
        title: title.trim() || file.name,
        type,
        cost,
        page_count: pageCount,
        storage_path: path,
        status: "pending",
        course_id: target === "course" ? course!.id : null,
        major_id: target === "program" ? program!.id : null,
        // Required by the database; it stamps its own server time.
        rights_confirmed_at: new Date().toISOString(),
      });

      if (insertError) {
        await supabase.storage.from("resources").remove([path]);
        return fail(insertError.message);
      }

      setDone({ courseId: target === "course" ? course!.id : null, reward: approvalReward(cost, type), share: uploaderShare(cost) });
      setTitle("");
      setFile(null);
      setConfirmed(false);
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    return (
      <section className="card space-y-3 text-center">
        <p className="text-lg font-medium">Uploaded for review</p>
        <p className="text-sm muted">
          A moderator will review it soon. Once it&apos;s approved you get +{done.reward} credits (+
          {FIRST_UPLOAD_BONUS} more if it&apos;s your first), then +{done.share} every time someone downloads it.
        </p>
        <div className="flex flex-wrap justify-center gap-2">
          <button type="button" onClick={() => setDone(null)} className="btn-primary">
            Upload another
          </button>
          {done.courseId && (
            <Link href={`/course/${done.courseId}`} className="btn-secondary">
              Back to the course
            </Link>
          )}
        </div>
      </section>
    );
  }

  return (
    <section className="card min-w-0 space-y-5">
      <div>
        <span className="label">This file is for</span>
        <div className="segmented">
          <button type="button" onClick={() => setTarget("course")} className={cn("segment", target === "course" && "segment-active")}>
            One course
          </button>
          <button type="button" onClick={() => setTarget("program")} className={cn("segment", target === "program" && "segment-active")}>
            A whole program
          </button>
        </div>
      </div>

      {target === "course" ? (
        <div>
          <span className="label">Course</span>
          <CoursePicker value={course} onChange={setCourse} />
        </div>
      ) : (
        <div>
          <label className="label" htmlFor="program">Program</label>
          <select id="program" value={programId} onChange={(e) => setProgramId(e.target.value)}>
            {programs.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>
      )}

      <div>
        <span className="label">Type</span>
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((cat) => (
            <button key={cat} type="button" onClick={() => setType(cat)} className={cn("pill", type === cat && "pill-active")}>
              {cat}
            </button>
          ))}
        </div>
      </div>

      <div>
        <span className="label">File</span>
        <label
          htmlFor="file"
          className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-black/[0.16] px-4 py-8 text-center transition-colors duration-150 ease-out hover:border-accent/40 hover:bg-[#fbfbfd] dark:border-white/[0.16] dark:hover:border-accent-ink/40 dark:hover:bg-[#2c2c2e]"
        >
          <UploadCloud size={24} strokeWidth={1.5} className="text-[#6e6e73] dark:text-[#98989f]" />
          {file ? (
            <>
              <span className="max-w-full truncate text-sm font-medium">{file.name}</span>
              <span className={cn("text-xs", file.size > MAX_FILE_BYTES ? "text-[#ff3b30] dark:text-[#ff453a]" : "muted")}>
                {formatMb(file.size)}
                {file.size > MAX_FILE_BYTES ? ` · over the ${MAX_FILE_MB} MB limit` : ""}
              </span>
            </>
          ) : (
            <span className="text-sm muted">Tap to choose a file · PDF, DOCX, slides, images… (max {MAX_FILE_MB} MB)</span>
          )}
        </label>
        <input id="file" type="file" accept={ACCEPT} onChange={(e) => setFile(e.target.files?.[0] ?? null)} className="sr-only" />
        <p className="mt-2 text-xs muted">
          <strong className="font-medium text-[#3c3c43] dark:text-[#ebebf5]">Tip:</strong> compress large PDFs before
          uploading. Scanned notes are often 20 MB or more and shrink to 2–5 MB with any free &ldquo;compress PDF&rdquo;
          tool. Smaller files upload faster and are easier to open on mobile data.
        </p>
      </div>

      <div>
        <label className="label" htmlFor="title">Title</label>
        <input
          id="title"
          placeholder={file ? file.name : "e.g. Week 3 notes: limits and continuity"}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="input"
        />
      </div>

      <div className="rounded-[10px] bg-[#f2f2f7] px-4 py-3 text-sm dark:bg-[#2c2c2e]">
        {file && file.size > MAX_FILE_BYTES ? (
          <span className="muted">Compress this file below {MAX_FILE_MB} MB to see what you&apos;ll earn.</span>
        ) : file ? (
          <>
            <div className="font-medium">
              You earn +{reward} when approved, then +{share} every time someone downloads it
            </div>
            <div className="mt-1 muted">
              {plural(pages, "page")} {detectedPages == null ? "(couldn’t count, a moderator will check)" : ""} · costs{" "}
              {plural(price, "credit")} to download
              {isOriginalWork(type) ? " · double reward for your own notes" : ""} · +{FIRST_UPLOAD_BONUS} bonus on your first approved upload
            </div>
          </>
        ) : (
          <span className="muted">
            Longer files earn more, and your own notes, study guides and worked examples earn double
          </span>
        )}
      </div>

      <label className="flex cursor-pointer items-start gap-3 rounded-[10px] border border-black/[0.08] px-4 py-3 text-sm dark:border-white/[0.1]">
        <input
          type="checkbox"
          checked={confirmed}
          onChange={(e) => setConfirmed(e.target.checked)}
          required
          className="mt-0.5 h-5 w-5 shrink-0 accent-accent"
        />
        <span>
          This is my own work, or I have permission to share it, and it isn&apos;t a leaked exam or paid solution.{" "}
          <Link href="/terms" className="text-accent underline underline-offset-4 dark:text-accent-ink" target="_blank">
            Terms of Use
          </Link>
        </span>
      </label>

      {msg && <p className={msg.ok ? "notice-success" : "notice-error"}>{msg.text}</p>}

      <button type="button" onClick={upload} disabled={busy || !confirmed} className="btn-primary btn-lg w-full">
        {busy ? "Uploading…" : "Upload"}
      </button>
    </section>
  );
}
