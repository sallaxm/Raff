import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Guidelines",
  description: "What you can share on Raff: your own notes, study guides and worked examples. What you can't: leaked exams and paid solutions.",
};

export default function GuidelinesPage() {
  return (
    <main className="page-narrow">
      <div className="card">
        <h1 className="h1">Upload guidelines</h1>

        <p className="mt-3 prose-body">
          Raff is for sharing what you wrote while studying, so other students can learn from it. It
          isn&apos;t a place to pass around exams or answers. Read this before you upload.
        </p>

        <div className="mt-6 space-y-6">
          <div>
            <h2 className="h2">Best things to share</h2>
            <ul className="mt-2 space-y-1 prose-body">
              <li>• Your own lecture notes and summaries</li>
              <li>• Study guides and revision sheets you made</li>
              <li>• Worked examples: problems you solved step by step, in your own words</li>
              <li>• Cheat sheets and formula sheets you put together</li>
            </ul>
            <p className="mt-2 text-sm muted">These earn double credits when they&apos;re approved.</p>
          </div>

          <div>
            <h2 className="h2">Also allowed</h2>
            <ul className="mt-2 space-y-1 prose-body">
              <li>• Your own lab reports and assignments, once they&apos;ve been graded, as a study reference</li>
              <li>• Practice questions and past papers your instructor or department released to students</li>
            </ul>
          </div>

          <div>
            <h2 className="h2">Not allowed</h2>
            <ul className="mt-2 space-y-1 prose-body">
              <li>• Leaked exams, quizzes or answer keys that weren&apos;t released to students</li>
              <li>• Paid solutions, solution manuals, or answers from homework-help sites</li>
              <li>• Copyrighted textbooks or slides you don&apos;t have the rights to share</li>
              <li>• Instructor-only documents, or anything from a system you weren&apos;t meant to access</li>
              <li>• Work for an assignment that is still open</li>
              <li>• Someone else&apos;s work posted as your own</li>
            </ul>
          </div>

          <div>
            <h2 className="h2">Every upload is checked</h2>
            <p className="mt-2 prose-body">
              When you upload you confirm the file is your own work or shared with permission. A moderator reviews
              it before it goes public, and anyone can report it afterwards with the flag next to the file.
              Files that break the rules are taken down, and accounts that keep breaking them are banned. The{" "}
              <Link href="/terms" className="underline underline-offset-4">
                Terms of Use
              </Link>{" "}
              explain the takedown process.
            </p>
          </div>

          <div>
            <h2 className="h2">When in doubt, don&apos;t upload</h2>
            <p className="mt-2 prose-body">
              If you&apos;re not sure something is allowed, it probably isn&apos;t. Ask us through{" "}
              <Link href="/feedback" className="underline underline-offset-4">
                Feedback
              </Link>{" "}
              first.
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}
