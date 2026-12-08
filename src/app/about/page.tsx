import Link from "next/link";
import PricingTable from "@/components/course/PricingTable";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "About",
  description: "How Raff works: share your own notes, study guides and worked examples, earn credits, and download what you need.",
};


const steps = [
  {
    title: "Upload",
    body: "Share notes, study guides and worked examples you wrote yourself, filed under the right course.",
  },
  {
    title: "Get reviewed",
    body: "A moderator checks every upload against the guidelines before it goes public. Anyone can report a file later.",
  },
  {
    title: "Earn credits",
    body: "You earn credits when it's approved, then again every time someone downloads it.",
  },
  {
    title: "Download",
    body: "Spend credits to download what other students have shared.",
  },
];

export default function AboutPage() {
  return (
    <main className="page-narrow">
      <div className="card">
        <h1 className="h1">About Raff</h1>
        <p className="mt-3 prose-body">
          Raff is where UDST students share what they wrote while studying: lecture notes, study
          guides, worked examples and summaries, organised by college, major and course, so you can
          find help for the module you’re actually taking.
        </p>
        <p className="mt-3 prose-body">
          It runs on a simple idea: students who share good material should get something back.
          Uploading earns credits, and credits are what you spend to download.
        </p>
      </div>

      <div className="card">
        <h2 className="h2">How it works</h2>
        <ol className="mt-4 grid gap-3 sm:grid-cols-2">
          {steps.map((s, i) => (
            <li
              key={s.title}
              className="rounded-[10px] bg-[#f2f2f7] p-4 dark:bg-[#2c2c2e]"
            >
              <div className="count">{i + 1}</div>
              <div className="mt-1 font-medium">{s.title}</div>
              <p className="mt-1 text-sm muted">{s.body}</p>
            </li>
          ))}
        </ol>
      </div>

      <div className="card">
        <h2 className="h2">Credits</h2>
        <ul className="mt-3 space-y-2 prose-body">
          <li>
            • Everyone gets <strong>10 free credits every week</strong>: each Sunday your balance is
            topped back up to 10.
          </li>
          <li>
            • A file costs <strong>2 to 5 credits depending on its length</strong>. You only pay
            once, and re-opening it is free.
          </li>
          <li>
            • Every time someone downloads your file, <strong>you earn about half its price</strong>.
            Good uploads keep paying.
          </li>
          <li>
            • When a moderator approves your upload you earn its price, <strong>doubled for your own
            notes, study guides, worked examples, summaries and labs</strong>, plus a <strong>+10 bonus</strong> on
            your first approved upload.
          </li>
          <li>
            • Credits you earn above 10 are <strong>never reset</strong>, so sharing is how you get
            more files each week.
          </li>
        </ul>
        <div className="mt-4">
          <PricingTable />
        </div>
        <p className="mt-3 text-sm prose-body">
          You can see every credit you’ve earned or spent on the{" "}
          <Link href="/credits" className="underline underline-offset-4">
            Credits
          </Link>{" "}
          page.
        </p>
      </div>

      <div className="card">
        <h2 className="h2">Fair use</h2>
        <p className="mt-3 prose-body">
          Raff is for studying, not cheating. Every upload must be your own work or shared with
          permission. Leaked exams, paid solutions, copyrighted textbooks and instructor-only
          material aren’t allowed, and anything reported is reviewed and taken down if it breaks
          the rules. Read the{" "}
          <Link href="/guidelines" className="underline underline-offset-4">
            upload guidelines
          </Link>{" "}
          and{" "}
          <Link href="/terms" className="underline underline-offset-4">
            Terms of Use
          </Link>{" "}
          before sharing anything. Uploads are limited to 10 per day and 50&nbsp;MB per file.
        </p>
        <p className="mt-3 prose-body">
          Questions or ideas?{" "}
          <Link href="/feedback" className="underline underline-offset-4">
            Send us feedback
          </Link>
          .
        </p>
      </div>
    </main>
  );
}
