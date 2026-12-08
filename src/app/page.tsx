import Link from "next/link";
import { ArrowRight, FileText, GraduationCap, Upload } from "lucide-react";
import SearchBox from "./_components/SearchBox";
import CourseCard from "@/components/course/CourseCard";
import CourseCode from "@/components/course/CourseCode";
import { supabaseServer } from "@/lib/supabase/server";
import { getCourseCounts, getStudentContext } from "@/lib/courses";
import { one, timeAgo } from "@/lib/format";
import type { Metadata } from "next";
import { SITE_DESCRIPTION, SITE_NAME, SITE_TAGLINE } from "@/lib/site";

export const metadata: Metadata = {
  title: { absolute: `${SITE_NAME}: ${SITE_TAGLINE}` },
  description: SITE_DESCRIPTION,
  alternates: { canonical: "/" },
};

type Course = { id: string; code: string; name: string };

type LatestRow = {
  id: string;
  title: string;
  type: string;
  created_at: string;
  courses: Course | Course[] | null;
};

export default async function HomePage() {
  const supabase = await supabaseServer();
  const { data: auth } = await supabase.auth.getUser();
  const user = auth.user ?? null;

  const [profileRes, latestRes, popularRes, ctx] = await Promise.all([
    user
      ? supabase.from("profiles").select("credits, majors ( id, name, short_name )").eq("id", user.id).maybeSingle()
      : Promise.resolve({ data: null }),
    supabase
      .from("resources")
      .select("id, title, type, created_at, courses ( id, code, name )")
      .eq("status", "approved")
      .order("created_at", { ascending: false })
      .limit(6),
    supabase
      .from("course_resource_counts")
      .select("course_id, resource_count")
      .order("resource_count", { ascending: false })
      .limit(6),
    getStudentContext(supabase, user?.id ?? null),
  ]);

  const credits = user ? (profileRes.data?.credits ?? 0) : null;
  const major = one(
    (profileRes.data as { majors?: { id: string; name: string; short_name: string | null } | null } | null)?.majors ?? null
  );
  const pinnedCounts = await getCourseCounts(supabase, ctx.pinned.map((c) => c.id));
  const latest = ((latestRes.data ?? []) as LatestRow[]).map(({ courses, ...r }) => ({ ...r, course: one(courses) }));
  const popularRows = (popularRes.data ?? []) as { course_id: string; resource_count: number }[];
  const { data: popularCourses } = popularRows.length
    ? await supabase.from("courses").select("id, code, name").in("id", popularRows.map((p) => p.course_id))
    : { data: [] as Course[] };
  const popular = popularRows
    .map((p) => ({ course: (popularCourses ?? []).find((c) => c.id === p.course_id), count: p.resource_count }))
    .filter((p): p is { course: Course; count: number } => Boolean(p.course));
  const pinnedIds = new Set(ctx.pinned.map((c) => c.id));

  return (
    <main className="page">
      {/* Hero: pastel gradient sheet, the search, and the balance as a wallet pass */}
      <section className="card-hero grid gap-8 md:grid-cols-[minmax(0,1fr)_260px] md:items-center">
        <div className="space-y-4">
          <h1 className="max-w-xl font-display text-[34px] font-bold leading-[1.08] tracking-[-0.02em] md:text-[46px] md:tracking-[-0.03em]">
            Notes, study guides and worked examples for every UDST course
          </h1>
          <p className="max-w-lg text-[17px] leading-[26px] prose-body">
            Made by students who took the course, filed by course code. Search yours to see what&apos;s been shared.
          </p>
          <div className="max-w-xl pt-1">
            <SearchBox size="lg" />
          </div>
        </div>

        <Link href={user ? "/credits" : "/profile"} className="wallet-card block transition-transform duration-150 ease-out active:scale-[0.98]">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-white/90">Raff credits</span>
            <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-xs font-semibold">Weekly</span>
          </div>
          <div className="mt-6 font-display text-[44px] font-semibold leading-none tabular-nums tracking-[-0.02em]">
            {user ? credits : 10}
          </div>
          <div className="mt-2 text-sm text-white/85">
            {user ? "Refills to 10 every Sunday" : "Free every week · from 2 per file"}
          </div>
        </Link>
      </section>

      {/* My courses */}
      {user && (
        <section className="space-y-3">
          <div className="flex items-end justify-between gap-3">
            <div>
              <h2 className="h2">My courses</h2>
              <p className="text-sm muted">
                {major ? (
                  <>
                    {major.short_name ?? major.name} ·{" "}
                    <Link href={`/browse/major/${major.id}`} className="underline underline-offset-4">
                      study plan
                    </Link>
                  </>
                ) : (
                  "Pin the courses you're taking to keep them here"
                )}
              </p>
            </div>
            {ctx.pinned.length > 0 && (
              <Link href={major ? `/browse/major/${major.id}` : "/browse"} className="btn-ghost">
                Edit <ArrowRight size={16} strokeWidth={1.5} />
              </Link>
            )}
          </div>

          {ctx.pinned.length > 0 ? (
            <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
              {ctx.pinned.map((c) => (
                <CourseCard key={c.id} course={c} count={pinnedCounts.get(c.id) ?? 0} pinned />
              ))}
            </div>
          ) : (
            <Link
              href={major ? `/browse/major/${major.id}` : "/browse"}
              className="card card-hover flex items-center gap-4 border-dashed"
            >
              <GraduationCap size={18} strokeWidth={1.5} className="shrink-0 text-[#6e6e73] dark:text-[#98989f]" />
              <span className="min-w-0 flex-1">
                <span className="block font-medium">
                  {major ? "Pick this semester's courses" : "Choose your program"}
                </span>
                <span className="block text-sm muted">
                  {major
                    ? "Open your study plan and bookmark each course you're taking"
                    : "Your study plan, year by year, so you can pin your courses"}
                </span>
              </span>
              <ArrowRight size={16} strokeWidth={1.5} className="shrink-0 text-[#6e6e73]" />
            </Link>
          )}
        </section>
      )}

      {!user && (
        <section className="card grid grid-cols-1 divide-y divide-black/[0.08] p-0 dark:divide-white/[0.08] md:grid-cols-3 md:divide-x md:divide-y-0">
          {[
            { href: "/browse", icon: GraduationCap, title: "Find your program", text: "Every UDST bachelor, diploma and master's study plan, year by year" },
            { href: "/search", icon: FileText, title: "Open a course", text: "Every note, study guide and worked example for that course in one list" },
            { href: "/profile", icon: Upload, title: "Share and earn", text: "Earn credits when your notes are approved, and again each time they are downloaded" },
          ].map(({ href, icon: Icon, title, text }) => (
            <Link key={title} href={href} className="p-5 transition-colors duration-150 ease-out hover:bg-[#fbfbfd] dark:hover:bg-[#2c2c2e]">
              <div className="flex items-center gap-2.5">
                <Icon size={18} strokeWidth={1.75} className="text-accent dark:text-accent-ink" />
                <span className="font-medium">{title}</span>
              </div>
              <p className="mt-1.5 text-sm muted">{text}</p>
            </Link>
          ))}
        </section>
      )}

      {/* Popular courses */}
      {popular.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-end justify-between">
            <div>
              <h2 className="h2">Courses with the most files</h2>
              <p className="text-sm muted">Where students are sharing the most</p>
            </div>
            <Link href="/browse" className="btn-ghost">
              All programs <ArrowRight size={16} strokeWidth={1.5} />
            </Link>
          </div>
          <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
            {popular.map((p) => (
              <CourseCard
                key={p.course.id}
                course={p.course}
                count={p.count}
                pinned={pinnedIds.has(p.course.id)}
                showPin={Boolean(user)}
              />
            ))}
          </div>
        </section>
      )}

      {/* Latest */}
      <section className="space-y-3">
        <div className="flex items-end justify-between">
          <div>
            <h2 className="h2">Latest uploads</h2>
            <p className="text-sm muted">Newly approved files</p>
          </div>
          <Link href="/resources" className="btn-ghost">
            All files <ArrowRight size={16} strokeWidth={1.5} />
          </Link>
        </div>

        {latest.length === 0 ? (
          <div className="card flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="font-medium">No files shared yet</p>
              <p className="text-sm muted">
                Upload your notes or a study guide and earn credits once it&apos;s approved, plus a +10 bonus on your first.
              </p>
            </div>
            <Link href="/upload" className="btn-primary shrink-0">
              <Upload size={16} strokeWidth={1.5} /> Upload
            </Link>
          </div>
        ) : (
          <ul className="card divide-y divide-black/[0.06] p-0 dark:divide-white/[0.06]">
            {latest.map((r) => (
              <li key={r.id}>
                <Link
                  href={r.course ? `/course/${r.course.id}` : "/resources"}
                  className="flex items-center gap-3 px-5 py-3.5 transition-colors duration-150 ease-out hover:bg-[#fbfbfd] dark:hover:bg-[#2c2c2e]"
                >
                  {r.course ? (
                    <CourseCode code={r.course.code} className="shrink-0" />
                  ) : (
                    <FileText size={16} strokeWidth={1.5} className="shrink-0 text-[#6e6e73]" />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-medium">{r.title}</div>
                    <div className="truncate text-sm muted">
                      {r.course ? r.course.name : "Whole program"} · {r.type} · {timeAgo(r.created_at)}
                    </div>
                  </div>
                  <ArrowRight size={16} strokeWidth={1.5} className="shrink-0 text-[#aeaeb2]" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
