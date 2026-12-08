import type { Metadata } from "next";
import Link from "next/link";
import { supabaseServer } from "@/lib/supabase/server";
import UploadForm, { type CourseOption, type ProgramOption } from "./UploadForm";

export const metadata: Metadata = { title: "Upload" };

export default async function UploadPage({ searchParams }: { searchParams: Promise<{ course?: string }> }) {
  const { course: courseId } = await searchParams;
  const supabase = await supabaseServer();
  const { data: auth } = await supabase.auth.getUser();

  const [courseRes, programsRes, profileRes] = await Promise.all([
    courseId
      ? supabase.from("courses").select("id, code, name, institution_id").eq("id", courseId).maybeSingle()
      : Promise.resolve({ data: null }),
    supabase.from("majors").select("id, name, short_name, institution_id").order("name"),
    auth.user
      ? supabase.from("profiles").select("major_id").eq("id", auth.user.id).maybeSingle()
      : Promise.resolve({ data: null }),
  ]);

  return (
    <main className="page-narrow">
      <section className="card-hero">
        <h1 className="h1">Upload a file</h1>
        <p className="mt-1 text-sm muted">
          Share notes, study guides or worked examples you made yourself. You earn credits once a
          moderator approves them. Only upload your own work or material you have permission to share. Read the{" "}
          <Link href="/guidelines" className="underline underline-offset-4">
            guidelines
          </Link>{" "}
          and{" "}
          <Link href="/terms" className="underline underline-offset-4">
            Terms of Use
          </Link>
          .
        </p>
      </section>

      <UploadForm
        initialCourse={(courseRes.data as CourseOption | null) ?? null}
        programs={(programsRes.data ?? []) as ProgramOption[]}
        defaultProgramId={(profileRes.data?.major_id as string | null) ?? null}
      />
    </main>
  );
}
