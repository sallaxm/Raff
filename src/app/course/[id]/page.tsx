import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FileText, Sparkles, Upload } from "lucide-react";
import { supabaseServer } from "@/lib/supabase/server";
import { getPublicCourse } from "@/lib/publicCourse";
import { RESOURCE_TYPES } from "@/lib/courses";
import { formatCode, one, timeAgo } from "@/lib/format";
import { FIRST_UPLOAD_BONUS, PRICE_TIERS, approvalReward, plural, uploaderShare } from "@/lib/credits";
import DownloadButton from "@/components/course/DownloadButton";
import ReportButton from "@/components/course/ReportButton";
import PinButton from "@/components/course/PinButton";
import CourseCode from "@/components/course/CourseCode";
import TypeFilter from "./TypeFilter";

type Params = { params: Promise<{ id: string }>; searchParams: Promise<{ type?: string }> };

type Program = { id: string; name: string; short_name: string | null };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { id } = await params;
  const course = await getPublicCourse(id);
  if (!course) return { title: "Course" };

  const title = `${course.code} ${course.name}`;
  const description =
    course.fileCount === 0
      ? `Notes, study guides and worked examples for ${title} at UDST. Be the first to share yours on Raff.`
      : `${course.fileCount} ${course.fileCount === 1 ? "file" : "files"} for ${title} at UDST: notes, study guides and worked examples shared by students on Raff.`;

  return {
    title,
    description,
    alternates: { canonical: `/course/${course.id}` },
    openGraph: { type: "website", siteName: "Raff", title, description, url: `/course/${course.id}` },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default async function CoursePage({ params, searchParams }: Params) {
  const { id } = await params;
  const { type } = await searchParams;
  const supabase = await supabaseServer();

  const [{ data: course }, { data: auth }] = await Promise.all([
    supabase.from("courses").select("id, code, name, credits").eq("id", id).maybeSingle(),
    supabase.auth.getUser(),
  ]);
  if (!course) notFound();
  const user = auth.user;

  const [{ data: resources }, { data: programs }, pinRes, ownedRes] = await Promise.all([
    supabase
      .from("resources")
      .select("id, title, type, cost, page_count, created_at, uploader_id")
      .eq("course_id", id)
      .eq("status", "approved")
      .order("created_at", { ascending: false }),
    supabase
      .from("major_courses")
      .select("year, semester, is_elective, majors ( id, name, short_name )")
      .eq("course_id", id),
    user
      ? supabase.from("user_courses").select("course_id").eq("user_id", user.id).eq("course_id", id).maybeSingle()
      : Promise.resolve({ data: null }),
    user
      ? supabase.from("downloads").select("resource_id").eq("user_id", user.id)
      : Promise.resolve({ data: [] as { resource_id: string }[] }),
  ]);

  const files = resources ?? [];
  const owned = new Set((ownedRes.data ?? []).map((d) => d.resource_id));
  const typesPresent = RESOURCE_TYPES.filter((t) => files.some((f) => f.type === t));
  const extraTypes = [...new Set(files.map((f) => f.type))].filter((t) => !typesPresent.includes(t as never));
  const allTypes = [...typesPresent, ...extraTypes];
  const active = type && allTypes.includes(type) ? type : null;
  const shown = active ? files.filter((f) => f.type === active) : files;

  const programList = ((programs ?? []) as {
    year: number;
    semester: number;
    is_elective: boolean;
    majors: Program | Program[] | null;
  }[])
    .map((p) => ({ ...p, major: one(p.majors) }))
    .filter((p) => p.major)
    .sort((a, b) => a.year - b.year || a.major!.name.localeCompare(b.major!.name));

  return (
    <main className="page-narrow">
      <section className="card-hero space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <CourseCode code={course.code} size="lg" />
            <h1 className="h1 mt-3">{course.name}</h1>
            <p className="mt-2 text-sm muted">
              {plural(files.length, "file")}
              {course.credits ? ` · ${plural(course.credits, "credit hour")}` : ""}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <PinButton courseId={course.id} pinned={Boolean(pinRes.data)} />
            <Link href={`/upload?course=${course.id}`} className="btn-secondary">
              <Upload size={16} strokeWidth={1.5} /> Upload
            </Link>
          </div>
        </div>

        {programList.length > 0 && (
          <div className="flex flex-wrap gap-1.5 border-t border-black/[0.06] pt-4 dark:border-white/[0.06]">
            {programList.slice(0, 8).map((p) => (
              <Link
                key={p.major!.id}
                href={`/browse/major/${p.major!.id}`}
                className="badge-neutral transition-colors duration-150 ease-out hover:bg-[#e5e5ea] dark:hover:bg-[#3a3a3c]"
                title={p.major!.name}
              >
                {p.major!.short_name ?? p.major!.name} · Year {p.year}
                {p.is_elective ? " · elective" : ""}
              </Link>
            ))}
            {programList.length > 8 && <span className="badge-neutral">+{programList.length - 8} more programs</span>}
          </div>
        )}
      </section>

      {files.length === 0 ? (
        <section className="card space-y-5">
          <div className="flex items-start gap-4">
            <span className="app-icon h-12 w-12">
              <Sparkles size={22} strokeWidth={1.75} />
            </span>
            <div className="min-w-0">
              <h2 className="text-lg font-semibold">Be the first to share for {formatCode(course.code)}</h2>
              <p className="mt-1 text-sm muted">
                Nobody has shared anything for this course yet. Your notes from this class could help the next group
                taking it, and they pay you back.
              </p>
            </div>
          </div>

          <ul className="grid gap-2 sm:grid-cols-3">
            <li className="rounded-[12px] bg-[#f2f2f7] px-4 py-3 dark:bg-[#2c2c2e]">
              <div className="text-xl font-semibold tabular-nums">
                +{approvalReward(PRICE_TIERS[0].price, "Notes")} to +{approvalReward(PRICE_TIERS[PRICE_TIERS.length - 1].price, "Notes")}
              </div>
              <div className="text-xs muted">when your notes are approved, more for longer files</div>
            </li>
            <li className="rounded-[12px] bg-[#f2f2f7] px-4 py-3 dark:bg-[#2c2c2e]">
              <div className="text-xl font-semibold tabular-nums">+{FIRST_UPLOAD_BONUS}</div>
              <div className="text-xs muted">bonus on your first approved upload</div>
            </li>
            <li className="rounded-[12px] bg-[#f2f2f7] px-4 py-3 dark:bg-[#2c2c2e]">
              <div className="text-xl font-semibold tabular-nums">
                +{uploaderShare(PRICE_TIERS[0].price)} to +{uploaderShare(PRICE_TIERS[PRICE_TIERS.length - 1].price)}
              </div>
              <div className="text-xs muted">every time someone downloads it</div>
            </li>
          </ul>

          <p className="text-sm muted">
            Good first uploads: your lecture notes, a study guide for the midterm, or worked examples from the problem
            sets. Only share your own work.{" "}
            <Link href="/guidelines" className="underline underline-offset-4">
              What&apos;s allowed
            </Link>
          </p>

          <Link href={`/upload?course=${course.id}`} className="btn-primary btn-lg w-full justify-center sm:w-auto">
            <Upload size={16} strokeWidth={1.5} /> Upload the first file
          </Link>
        </section>
      ) : (
        <section className="space-y-3">
          {allTypes.length > 1 && (
            <TypeFilter
              types={allTypes.map((t) => ({ type: t, count: files.filter((f) => f.type === t).length }))}
              active={active}
              total={files.length}
            />
          )}

          <ul className="card divide-y divide-black/[0.06] p-0 dark:divide-white/[0.06]">
            {shown.map((r) => (
              <li key={r.id} className="flex items-center gap-2 px-4 py-3.5 sm:gap-3 sm:px-5">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-[#f2f2f7] text-[#6e6e73] dark:bg-[#2c2c2e] dark:text-[#98989f]">
                  <FileText size={16} strokeWidth={1.5} />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="truncate font-medium">{r.title}</div>
                  <div className="truncate text-sm muted">
                    {r.type}
                    {typeof r.page_count === "number" ? ` · ${plural(r.page_count, "page")}` : ""} · {timeAgo(r.created_at)}
                  </div>
                </div>
                {user && r.uploader_id === user.id ? (
                  <span className="badge-neutral shrink-0">Your upload</span>
                ) : (
                  <DownloadButton resourceId={r.id} cost={r.cost} owned={owned.has(r.id)} />
                )}
                <ReportButton resourceId={r.id} title={r.title} />
              </li>
            ))}
          </ul>
          <p className="text-xs muted">
            You pay once per file, by length, and re-opening is free. About half goes to the student who shared it.
            Free credits refill every Sunday;{" "}
            <Link href={`/upload?course=${course.id}`} className="underline underline-offset-4">
              upload
            </Link>{" "}
            to{" "}
            <Link href="/credits" className="underline underline-offset-4">
              earn more
            </Link>
            .
          </p>
        </section>
      )}
    </main>
  );
}
