import "server-only";

import { cache } from "react";
import { supabasePublic } from "@/lib/supabase/public";
import { formatCode } from "@/lib/format";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type PublicCourse = {
  id: string;
  code: string;
  name: string;
  fileCount: number;
  /** "12 files shared by students…" or an invitation when the course is empty. */
  fileLine: string;
};

/** Course name and approved-file count as any visitor sees them (no cookies, anon RLS). */
export const getPublicCourse = cache(async (id: string): Promise<PublicCourse | null> => {
  const supabase = supabasePublic();
  if (!supabase || !UUID.test(id)) return null;

  const [{ data: course }, { data: count }] = await Promise.all([
    supabase.from("courses").select("id, code, name").eq("id", id).maybeSingle(),
    supabase.from("course_resource_counts").select("resource_count").eq("course_id", id).maybeSingle(),
  ]);
  if (!course) return null;

  const n = (count?.resource_count as number | undefined) ?? 0;
  return {
    id: course.id,
    code: formatCode(course.code),
    name: course.name,
    fileCount: n,
    fileLine:
      n === 0
        ? "No files yet. Share your notes and earn credits."
        : `${n} ${n === 1 ? "file" : "files"} shared by students who took this course`,
  };
});
