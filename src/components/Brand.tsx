import Link from "next/link";
import ShelfMark from "@/components/ShelfMark";

/** Wordmark plus an app-icon mark: notebooks on a shelf on the brand gradient. */
export default function Brand() {
  return (
    <Link href="/" className="flex items-center gap-2.5" aria-label="Raff home">
      <span className="app-icon h-8 w-8">
        <ShelfMark size={22} />
      </span>
      <span className="font-display text-[19px] font-semibold leading-none tracking-[-0.02em]">Raff</span>
    </Link>
  );
}
