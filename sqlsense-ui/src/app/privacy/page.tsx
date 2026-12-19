import Link from "next/link";
import { ArrowUpRight, Database, Lock, ShieldCheck, Trash2 } from "lucide-react";
import Layout from "@/components/Layout";

export default function PrivacyPage() {
  return (
    <Layout currentPage="/privacy">
      <div className="py-12 md:py-16">
        <div className="container max-w-3xl">
          <div className="pb-8 border-b border-[rgba(31,27,22,0.1)]">
            <h1 className="text-[36px] md:text-[42px] leading-[1.1] font-medium tracking-[-0.02em] text-[#1f1b16]">
              Privacy Policy
            </h1>
            <p className="mt-3 text-[16px] leading-[1.6] text-[#5e554a]">
              Clear details on what SQLSense runs locally in your browser versus
              what is stored if you sign in and save queries.
            </p>
          </div>

          <div className="space-y-8 mt-8">
            <section className="surface-card p-6">
              <div className="flex items-center gap-2.5 mb-3">
                <ShieldCheck
                  className="w-4 h-4 text-[#1d4ed8]"
                  strokeWidth={1.5}
                />
                <h2 className="text-[18px] font-medium text-[#1f1b16]">
                  1. Workbench analysis runs locally in your browser
                </h2>
              </div>
              <p className="text-[15px] leading-[1.65] text-[#5e554a]">
                When you paste a SQL query into the workbench and click{" "}
                <strong className="font-medium text-[#1f1b16]">
                  Explain query
                </strong>
                , parsing, complexity classification, clause breakdown, and
                optimization hints are computed client-side inside your browser.
                Your pasted queries do{" "}
                <strong className="font-medium text-[#1f1b16]">not</strong>{" "}
                leave your browser during analysis unless you explicitly choose to
                save them while signed in.
              </p>
            </section>

            <section className="surface-card p-6">
              <div className="flex items-center gap-2.5 mb-3">
                <Database
                  className="w-4 h-4 text-[#1d4ed8]"
                  strokeWidth={1.5}
                />
                <h2 className="text-[18px] font-medium text-[#1f1b16]">
                  2. Saved query history and account data
                </h2>
              </div>
              <p className="text-[15px] leading-[1.65] text-[#5e554a] mb-3">
                If you create an account or sign in and click{" "}
                <strong className="font-medium text-[#1f1b16]">Save</strong>,
                SQLSense sends that specific query text, its plain-English
                summary, complexity level, and step count to our backend API to
                store in MongoDB under your account.
              </p>
              <ul className="list-disc list-inside space-y-1.5 text-[14px] leading-[1.6] text-[#5e554a]">
                <li>
                  Email/password accounts store your display name, email
                  address, and a salted password hash (never plaintext
                  passwords).
                </li>
                <li>
                  GitHub and Google OAuth sign-ins store your provider account
                  ID, email address, and display name.
                </li>
              </ul>
            </section>

            <section className="surface-card p-6">
              <div className="flex items-center gap-2.5 mb-3">
                <Lock className="w-4 h-4 text-[#1d4ed8]" strokeWidth={1.5} />
                <h2 className="text-[18px] font-medium text-[#1f1b16]">
                  3. Session cookies
                </h2>
              </div>
              <p className="text-[15px] leading-[1.65] text-[#5e554a]">
                Authenticated sessions use HTTP-only signed session cookies via
                Auth.js strictly to keep you signed in and scope saved queries to
                your account. SQLSense does not sell data or run third-party
                advertising trackers.
              </p>
            </section>

            <section className="surface-card p-6">
              <div className="flex items-center gap-2.5 mb-3">
                <Trash2 className="w-4 h-4 text-[#1d4ed8]" strokeWidth={1.5} />
                <h2 className="text-[18px] font-medium text-[#1f1b16]">
                  4. Managing or deleting your data
                </h2>
              </div>
              <p className="text-[15px] leading-[1.65] text-[#5e554a]">
                You can inspect or remove any saved query at any time from your{" "}
                <Link
                  href="/history"
                  className="font-medium text-[#1d4ed8] hover:underline"
                >
                  History
                </Link>{" "}
                page. For account deletion or privacy questions, contact{" "}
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
            <Link href="/terms" className="btn-secondary h-10 px-4 text-[14px]">
              Read Terms of Service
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
