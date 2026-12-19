import Link from "next/link";
import { ArrowUpRight, BookOpen, FileCheck, Scale } from "lucide-react";
import Layout from "@/components/Layout";

export default function TermsPage() {
  return (
    <Layout currentPage="/terms">
      <div className="py-12 md:py-16">
        <div className="container max-w-3xl">
          <div className="pb-8 border-b border-[rgba(31,27,22,0.1)]">
            <h1 className="text-[36px] md:text-[42px] leading-[1.1] font-medium tracking-[-0.02em] text-[#1f1b16]">
              Terms of Service
            </h1>
            <p className="mt-3 text-[16px] leading-[1.6] text-[#5e554a]">
              Plain terms governing use of the SQLSense workbench, examples, and
              optional account features.
            </p>
          </div>

          <div className="space-y-8 mt-8">
            <section className="surface-card p-6">
              <div className="flex items-center gap-2.5 mb-3">
                <BookOpen
                  className="w-4 h-4 text-[#1d4ed8]"
                  strokeWidth={1.5}
                />
                <h2 className="text-[18px] font-medium text-[#1f1b16]">
                  1. Educational SQL analysis tool
                </h2>
              </div>
              <p className="text-[15px] leading-[1.65] text-[#5e554a]">
                SQLSense parses read-only{" "}
                <code className="font-mono text-[13px] text-[#1f1b16]">
                  SELECT
                </code>{" "}
                statements to generate plain-English breakdowns, conceptual
                execution stages, and general optimization heuristics. It does{" "}
                <strong className="font-medium text-[#1f1b16]">not</strong>{" "}
                execute queries against a live database. Always validate query
                plans and index recommendations with{" "}
                <code className="font-mono text-[13px] text-[#1f1b16]">
                  EXPLAIN ANALYZE
                </code>{" "}
                on your target database engine before applying production
                changes.
              </p>
            </section>

            <section className="surface-card p-6">
              <div className="flex items-center gap-2.5 mb-3">
                <FileCheck
                  className="w-4 h-4 text-[#1d4ed8]"
                  strokeWidth={1.5}
                />
                <h2 className="text-[18px] font-medium text-[#1f1b16]">
                  2. Accounts & saved queries
                </h2>
              </div>
              <p className="text-[15px] leading-[1.65] text-[#5e554a]">
                You are responsible for keeping your account credentials secure
                and for any SQL snippets you choose to save to your cloud query
                history. Please avoid saving confidential credentials, tokens,
                or regulated personal data inside stored SQL text. See the{" "}
                <Link
                  href="/privacy"
                  className="font-medium text-[#1d4ed8] hover:underline"
                >
                  Privacy Policy
                </Link>{" "}
                for how saved queries are handled.
              </p>
            </section>

            <section className="surface-card p-6">
              <div className="flex items-center gap-2.5 mb-3">
                <Scale className="w-4 h-4 text-[#1d4ed8]" strokeWidth={1.5} />
                <h2 className="text-[18px] font-medium text-[#1f1b16]">
                  3. Open-source license & no warranty
                </h2>
              </div>
              <p className="text-[15px] leading-[1.65] text-[#5e554a]">
                SQLSense is released under the MIT License and provided on an
                &ldquo;as is&rdquo; basis without warranties of any kind.
                Questions or issues can be sent to{" "}
                <a
                  href="mailto:prosunbanerjee8@gmail.com"
                  className="font-medium text-[#1d4ed8] hover:underline"
                >
                  prosunbanerjee8@gmail.com
                </a>
                .
              </p>
            </section>
          </div>

          <div className="mt-10 pt-6 border-t border-[rgba(31,27,22,0.1)] flex flex-wrap items-center justify-between gap-4">
            <Link
              href="/privacy"
              className="btn-secondary h-10 px-4 text-[14px]"
            >
              Read Privacy Policy
              <ArrowUpRight className="w-4 h-4" strokeWidth={1.5} />
            </Link>
            <Link href="/" className="btn-primary h-10 px-4 text-[14px]">
              Back to workbench
            </Link>
          </div>
        </div>
      </div>
    </Layout>
  );
}
