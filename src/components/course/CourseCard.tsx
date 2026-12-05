import Link from "next/link";
import { plural } from "@/lib/credits";
import CourseCode from "./CourseCode";
import PinButton from "./PinButton";

export default function CourseCard({
  course,
  count,
  pinned,
  showPin = true,
  meta,
}: {
  course: { id: string; code: string; name: string };
  count: number;
  pinned?: boolean;
  showPin?: boolean;
  meta?: React.ReactNode;
}) {
  return (
    <Link href={`/course/${course.id}`} className="card card-hover flex items-center gap-3 p-4">
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <CourseCode code={course.code} />
          {meta}
        </div>
        <div className="mt-1.5 truncate text-sm">{course.name}</div>
      </div>
      <span className="count shrink-0">{count > 0 ? plural(count, "file") : "No files yet"}</span>
      {showPin && <PinButton courseId={course.id} pinned={Boolean(pinned)} compact />}
    </Link>
  );
}
