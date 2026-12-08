import type { Metadata } from "next";
import Link from "next/link";
import { MailCheck } from "lucide-react";
import { WEEKLY_ALLOWANCE } from "@/lib/credits";

export const metadata: Metadata = {
  title: "Check your inbox",
  robots: { index: false },
};

/** Shown right after sign-up. Also how sign-ups are counted in Vercel Analytics (page views of /welcome). */
export default function WelcomePage() {
  return (
    <main className="mx-auto w-full max-w-md px-4 py-10">
      <section className="card-hero space-y-4 text-center">
        <span className="app-icon mx-auto grid h-14 w-14 place-items-center">
          <MailCheck size={26} strokeWidth={1.75} className="text-white" />
        </span>
        <h1 className="h1">Check your inbox</h1>
        <p className="text-sm muted">
          We sent a confirmation link to your email. Tap it, then log in. Look in spam or junk if it isn&apos;t there
          in a minute.
        </p>
        <p className="text-sm">
          You&apos;ll start with <strong>{WEEKLY_ALLOWANCE} free credits</strong>, topped up every Sunday.
        </p>
        <Link href="/profile" className="btn-primary btn-lg w-full justify-center">
          Go to log in
        </Link>
      </section>
    </main>
  );
}
