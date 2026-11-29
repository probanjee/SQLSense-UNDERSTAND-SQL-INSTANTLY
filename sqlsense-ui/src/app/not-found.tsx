import Link from "next/link";
import { Home } from "lucide-react";
import Layout from "@/components/Layout";

export default function NotFound() {
  return (
    <Layout>
      <div className="min-h-[calc(100vh-200px)] flex items-center justify-center py-12">
        <div className="container">
          <div className="max-w-md mx-auto surface-card p-8 text-center">
            <p className="font-mono text-[13px] text-[#7b7266] tabular-nums">
              404
            </p>
            <h1 className="mt-2 text-[24px] font-medium text-[#1f1b16]">
              Page not found
            </h1>
            <p className="mt-2 text-[14px] text-[#5e554a]">
              The route you requested does not exist or has been moved.
            </p>
            <div className="mt-6">
              <Link href="/" className="btn-primary h-10 px-4 text-[14px]">
                <Home className="w-4 h-4" strokeWidth={1.5} />
                <span>Back to workbench</span>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}
