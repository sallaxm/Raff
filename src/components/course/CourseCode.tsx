import { cn, formatCode } from "@/lib/format";

/** Raff's signature: course codes set as a call-number label. */
export default function CourseCode({ code, size = "md", className }: { code: string; size?: "md" | "lg"; className?: string }) {
  return <span className={cn(size === "lg" ? "code-tag-lg" : "code-tag", className)}>{formatCode(code)}</span>;
}
