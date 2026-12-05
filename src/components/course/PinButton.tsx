"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { BookmarkCheck, BookmarkPlus } from "lucide-react";
import { supabaseBrowser } from "@/lib/supabase/browser";
import { cn } from "@/lib/format";

/** Add/remove a course from the student's "My courses". */
export default function PinButton({
  courseId,
  pinned: initial,
  compact = false,
}: {
  courseId: string;
  pinned: boolean;
  compact?: boolean;
}) {
  const supabase = useMemo(() => supabaseBrowser(), []);
  const router = useRouter();
  const [pinned, setPinned] = useState(initial);
  const [busy, setBusy] = useState(false);

  async function toggle(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    setBusy(true);

    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) {
      router.push("/profile");
      return;
    }

    const next = !pinned;
    setPinned(next);
    const { error } = next
      ? await supabase.from("user_courses").insert({ user_id: auth.user.id, course_id: courseId })
      : await supabase.from("user_courses").delete().eq("user_id", auth.user.id).eq("course_id", courseId);

    if (error && !error.message.includes("duplicate")) setPinned(!next);
    setBusy(false);
    router.refresh();
  }

  const Icon = pinned ? BookmarkCheck : BookmarkPlus;
  const label = pinned ? "In My courses" : "Add to My courses";

  if (compact) {
    return (
      <button
        type="button"
        onClick={toggle}
        disabled={busy}
        aria-label={label}
        title={label}
        className={cn(
          "grid h-8 w-8 shrink-0 place-items-center rounded-lg transition-colors duration-150 ease-out",
          pinned
            ? "text-accent hover:bg-accent-soft dark:text-accent-ink dark:hover:bg-accent/20"
            : "text-[#6e6e73] hover:bg-[#f2f2f7] hover:text-[#000000] dark:text-[#98989f] dark:hover:bg-[#2c2c2e] dark:hover:text-[#ffffff]"
        )}
      >
        <Icon size={16} strokeWidth={1.5} />
      </button>
    );
  }

  return (
    <button type="button" onClick={toggle} disabled={busy} className={pinned ? "btn-secondary" : "btn-primary"}>
      <Icon size={16} strokeWidth={1.5} />
      {label}
    </button>
  );
}
