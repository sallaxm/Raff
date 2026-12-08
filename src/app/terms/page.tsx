import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Terms of Use",
  description: "The rules for using Raff: credits, what you can upload, how takedowns work and when accounts are banned.",
  alternates: { canonical: "/terms" },
};

function Section({ id, title, children }: { id?: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} className="mt-6 scroll-mt-24">
      <h2 className="h2">{title}</h2>
      <div className="mt-2 space-y-2 prose-body">{children}</div>
    </section>
  );
}

export default function TermsPage() {
  return (
    <main className="page-narrow">
      <div className="card">
        <h1 className="h1">Terms of Use</h1>
        <p className="mt-1 text-sm muted">Last updated 8 December 2026</p>
        <p className="mt-3 prose-body">
          Raff is a student-run place for UDST students to share their own notes, study guides and worked
          examples, filed by course. By making an account or using the site you agree to these terms. They&apos;re
          short on purpose. Please read them.
        </p>

        <Section title="1. Who can use Raff">
          <p>
            You need a UDST email address to make an account. One account per person. You&apos;re responsible for
            what happens on your account, so keep your password to yourself.
          </p>
          <p>
            Raff isn&apos;t run by or affiliated with UDST. Using it doesn&apos;t change your obligations under the
            university&apos;s academic integrity policy, and nothing here is permission to break it.
          </p>
        </Section>

        <Section id="credits" title="2. Credits have no cash value">
          <ul className="space-y-1">
            <li>• Credits are points for using Raff. They aren&apos;t money and have no cash value.</li>
            <li>• Credits can&apos;t be bought, sold, traded for money, or exchanged for anything outside Raff.</li>
            <li>• You can&apos;t transfer credits to another account, and they can&apos;t be cashed out.</li>
            <li>
              • You get free credits every week and earn more when your uploads are approved and downloaded. See{" "}
              <Link href="/credits" className="underline underline-offset-4">
                Credits
              </Link>
              .
            </li>
            <li>
              • We can change how many credits things cost or earn, and we can remove credits gained through
              cheating, duplicate accounts or files that are later taken down.
            </li>
          </ul>
        </Section>

        <Section id="uploads" title="3. What you can upload">
          <p>Only share work you made yourself or have clear permission to share. That includes:</p>
          <ul className="space-y-1">
            <li>• Your own lecture notes, summaries and cheat sheets</li>
            <li>• Study guides and worked examples you wrote</li>
            <li>• Your own lab reports and graded assignments, as study references</li>
            <li>• Practice material and past papers your instructor or department released to students</li>
          </ul>
          <p>Every upload asks you to confirm this, and we record when you did.</p>
        </Section>

        <Section id="not-allowed" title="4. What you can't upload">
          <ul className="space-y-1">
            <li>• Leaked exams, quizzes or answer keys that weren&apos;t released to students</li>
            <li>• Paid solutions, solution manuals, or answers from homework-help sites</li>
            <li>• Textbooks, slides or other copyrighted material you don&apos;t have the rights to share</li>
            <li>• Instructor-only material, or anything taken from a system you weren&apos;t meant to access</li>
            <li>• Work for an assignment or exam that is still open, so others can copy it</li>
            <li>• Someone else&apos;s work posted as your own</li>
            <li>• Personal information about other people, malware, or anything illegal or abusive</li>
          </ul>
          <p>
            When in doubt, don&apos;t upload it. The{" "}
            <Link href="/guidelines" className="underline underline-offset-4">
              upload guidelines
            </Link>{" "}
            have examples.
          </p>
        </Section>

        <Section id="takedown" title="5. Reports and takedowns">
          <ol className="space-y-1">
            <li>
              1. Anyone signed in can tap the <strong>flag</strong> next to a file and pick a reason: copyright,
              leaked exam, wrong course, low quality, or other.
            </li>
            <li>2. Moderators review open reports. If a file breaks these terms, it&apos;s hidden straight away.</li>
            <li>
              3. A hidden file disappears from the site and can&apos;t be downloaded, even by people who already got
              it. Moderators can delete it completely.
            </li>
            <li>4. The uploader sees that the file was taken down on their profile.</li>
            <li>
              5. If you own the rights to something on Raff, or you think a takedown was a mistake, contact us through{" "}
              <Link href="/feedback" className="underline underline-offset-4">
                Feedback
              </Link>{" "}
              with the course and file name. We aim to act on rights-holder requests within 2 working days.
            </li>
          </ol>
        </Section>

        <Section id="bans" title="6. Accounts can be banned">
          <p>
            We can suspend or ban an account, without warning, for uploading material that isn&apos;t allowed,
            repeated low-effort uploads, using more than one account, trying to game the credit system, abusing
            reports, or harassing anyone. A banned account can&apos;t upload, download or report, and loses its credits.
          </p>
        </Section>

        <Section title="7. Your content">
          <p>
            You keep ownership of what you upload. By uploading, you give Raff permission to store it, show it to
            moderators, and let other signed-in students download it. You can ask us to remove your uploads at any
            time.
          </p>
        </Section>

        <Section title="8. No guarantees">
          <p>
            Files are shared by students and checked by volunteer moderators. They can contain mistakes. Raff is
            provided as is, and we can change, pause or shut down any part of it.
          </p>
        </Section>

        <Section title="9. Changes and contact">
          <p>
            If we change these terms we&apos;ll update this page and the date above. Questions go through{" "}
            <Link href="/feedback" className="underline underline-offset-4">
              Feedback
            </Link>
            . How we handle your data is on the{" "}
            <Link href="/privacy" className="underline underline-offset-4">
              Privacy
            </Link>{" "}
            page.
          </p>
        </Section>
      </div>
    </main>
  );
}
