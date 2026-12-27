"use client";

import Layout from "@/components/Layout";
import { StatusPageView } from "@/components/StatusPageView";

export default function AppError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <Layout>
      <StatusPageView
        status="error"
        onAction={() => reset()}
        secondaryLabel="Workbench"
        secondaryHref="/"
      />
    </Layout>
  );
}
