"use client";

import Link from "next/link";
import { AlertTriangle, RotateCcw } from "lucide-react";
import Layout from "@/components/Layout";

export default function AppError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <Layout>
      <div className="min-h-[calc(100vh-200px)] flex items-center justify-center py-12">
        <div className="container">
          <div className="max-w-md mx-auto surface-card p-8 text-center">
            <div className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-[#fef2f2] border border-[#dc2626]/20 text-[#b91c1c] mb-4">
              <AlertTriangle className="w-5 h-5" strokeWidth={1.5} />
            </div>
            <h1 className="text-[22px] font-medium text-[#1f1b16]">
              Something went wrong
            </h1>
            <p className="mt-2 text-[14px] leading-[1.6] text-[#5e554a]">
              An unexpected error interrupted this page. Your local SQL queries
              were not sent externally.
            </p>
            <div className="mt-6 flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => reset()}
                className="btn-primary h-10 px-4 text-[14px]"
              >
                <RotateCcw className="w-4 h-4" strokeWidth={1.5} />
                <span>Try again</span>
              </button>
              <Link href="/" className="btn-secondary h-10 px-4 text-[14px]">
                Workbench
              </Link>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}
