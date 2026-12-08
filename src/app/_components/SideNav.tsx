"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import {
  BookOpen,
  Coins,
  FileText,
  FolderSearch,
  Home,
  Search,
  ScrollText,
  Info,
  MessageSquare,
  Shield,
  ShieldCheck,
  Upload,
  User,
  type LucideIcon,
} from "lucide-react";
import { supabaseBrowser } from "@/lib/supabase/browser";
import { cn } from "@/lib/format";

type Item = { href: string; label: string; icon: LucideIcon };

const SECTIONS: { title: string; items: Item[] }[] = [
  {
    title: "Main",
    items: [
      { href: "/", label: "Home", icon: Home },
      { href: "/search", label: "Search", icon: Search },
      { href: "/browse", label: "Programs", icon: FolderSearch },
      { href: "/resources", label: "All files", icon: FileText },
      { href: "/upload", label: "Upload", icon: Upload },
    ],
  },
  {
    title: "Account",
    items: [
      { href: "/credits", label: "Credits", icon: Coins },
      { href: "/profile", label: "Profile", icon: User },
    ],
  },
  {
    title: "Info",
    items: [
      { href: "/guidelines", label: "Guidelines", icon: BookOpen },
      { href: "/feedback", label: "Feedback", icon: MessageSquare },
      { href: "/terms", label: "Terms", icon: ScrollText },
      { href: "/privacy", label: "Privacy", icon: Shield },
      { href: "/about", label: "About", icon: Info },
    ],
  },
];

const MOD_ITEM: Item = { href: "/mod", label: "Moderator panel", icon: ShieldCheck };

function isActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

function NavLink({ item, active }: { item: Item; active: boolean }) {
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex h-9 items-center gap-2.5 rounded-[10px] px-3 text-[15px] transition-colors duration-150 ease-out",
        active
          ? "bg-accent font-medium text-white dark:bg-accent-ink"
          : "text-black hover:bg-black/[0.05] dark:text-white dark:hover:bg-white/[0.08]"
      )}
    >
      <Icon
        size={18}
        strokeWidth={1.75}
        className={cn("shrink-0", active ? "text-white" : "text-accent dark:text-accent-ink")}
      />
      {item.label}
    </Link>
  );
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return <div className="px-3 pb-1.5 pt-5 text-[13px] font-medium text-[#6e6e73] dark:text-[#98989f]">{children}</div>;
}

let refillClaim: Promise<void> | null = null;

export default function SideNav() {
  const supabase = useMemo(() => supabaseBrowser(), []);
  const pathname = usePathname();
  const [role, setRole] = useState<string | null>(null);
  const [credits, setCredits] = useState<number | null>(null);

  useEffect(() => {
    (async () => {
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) return;

      // Apply this week's free refill if it's due (no-op otherwise). Once per
      // page load: the sidebar and the mobile drawer both render this nav.
      refillClaim ??= supabase.rpc("claim_weekly_refill").then(() => undefined);
      await refillClaim;

      const { data: profile } = await supabase
        .from("profiles")
        .select("role, credits")
        .eq("id", auth.user.id)
        .maybeSingle();

      setRole(profile?.role ?? "user");
      setCredits(profile?.credits ?? 0);
    })();
    // Re-read on navigation so the balance stays fresh after downloads/purchases.
  }, [supabase, pathname]);

  const isMod = role === "mod" || role === "admin";

  return (
    <nav className="no-scrollbar flex-1 overflow-y-auto px-3 pb-6">
      {credits !== null && (
        <Link
          href="/credits"
          className="wallet-card mb-1 flex items-center justify-between px-4 py-3 transition-transform duration-150 ease-out active:scale-[0.98]"
        >
          <span className="text-sm font-medium text-white/85">Credits</span>
          <span className="font-display text-[22px] font-semibold tabular-nums leading-none">{credits}</span>
        </Link>
      )}

      {SECTIONS.map((section) => (
        <div key={section.title}>
          <SectionLabel>{section.title}</SectionLabel>
          <div className="space-y-0.5">
            {section.items.map((item) => (
              <NavLink key={item.href} item={item} active={isActive(pathname, item.href)} />
            ))}
          </div>
        </div>
      ))}

      {isMod && (
        <div>
          <SectionLabel>Moderator</SectionLabel>
          <NavLink item={MOD_ITEM} active={isActive(pathname, MOD_ITEM.href)} />
        </div>
      )}
    </nav>
  );
}
