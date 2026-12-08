import { OG_SIZE, ogCard } from "@/lib/og";
import { getPublicCourse } from "@/lib/publicCourse";

export const alt = "Course on Raff";
export const size = OG_SIZE;
export const contentType = "image/png";
export const revalidate = 3600;

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const course = await getPublicCourse(id);

  if (!course) {
    return ogCard({ title: "Course not found", subtitle: "Search for your course on Raff." });
  }

  return ogCard({
    code: course.code,
    title: course.name,
    subtitle: course.fileLine,
  });
}
