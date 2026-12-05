"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Search, X } from "lucide-react";

/** Course-first search box. Submits to /search?q=… */
export default function SearchBox({
  defaultValue = "",
  autoFocus = false,
  size = "md",
}: {
  defaultValue?: string;
  autoFocus?: boolean;
  size?: "md" | "lg";
}) {
  const router = useRouter();
  const [q, setQ] = useState(defaultValue);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = q.trim();
    if (trimmed) router.push(`/search?q=${encodeURIComponent(trimmed)}`);
  }

  return (
    <form onSubmit={submit} role="search" className="flex gap-2">
      <label
        className={`flex flex-1 items-center gap-2 rounded-xl bg-[#767680]/[0.12] px-3 transition-[box-shadow,background-color] duration-150 ease-out focus-within:bg-white focus-within:ring-2 focus-within:ring-accent/50 dark:bg-[#767680]/[0.24] dark:focus-within:bg-[#1c1c1e] ${
          size === "lg" ? "py-3.5" : "py-2.5"
        }`}
      >
        <Search size={18} strokeWidth={1.75} className="shrink-0 text-[#8e8e93]" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Course code or name"
          aria-label="Search courses and files"
          autoFocus={autoFocus}
          className="w-full bg-transparent text-[16px] outline-none placeholder:text-[#8e8e93]"
          enterKeyHint="search"
        />
        {q && (
          <button type="button" onClick={() => setQ("")} aria-label="Clear search" className="text-[#6e6e73] dark:text-[#98989f] hover:text-[#000000] dark:hover:text-[#ffffff]">
            <X size={16} strokeWidth={1.5} />
          </button>
        )}
      </label>
      <button type="submit" className="btn-primary">
        Search
      </button>
    </form>
  );
}
