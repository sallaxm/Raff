import Link from "next/link";

const LINKS = [
  { href: "/terms", label: "Terms of Use" },
  { href: "/privacy", label: "Privacy" },
  { href: "/guidelines", label: "Guidelines" },
  { href: "/about", label: "About" },
  { href: "/feedback", label: "Report a problem" },
];

/** Small footer under every page. */
export default function SiteFooter() {
  return (
    <footer className="mx-auto w-full max-w-3xl px-4 pb-10 pt-4 text-xs text-[#8e8e93] md:px-8">
      <nav aria-label="Footer" className="flex flex-wrap gap-x-4 gap-y-2">
        {LINKS.map((l) => (
          <Link key={l.href} href={l.href} className="hover:text-[#000000] hover:underline dark:hover:text-[#ffffff]">
            {l.label}
          </Link>
        ))}
      </nav>
      <p className="mt-2">Made by students, for students. Not affiliated with UDST. Credits have no cash value.</p>
    </footer>
  );
}
