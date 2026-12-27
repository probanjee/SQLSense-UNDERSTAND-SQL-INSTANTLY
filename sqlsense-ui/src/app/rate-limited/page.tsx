"use client";

import Layout from "@/components/Layout";
import { StatusPageView } from "@/components/StatusPageView";

export default function RateLimitedPage() {
  return (
    <Layout>
      <StatusPageView
        status="rate-limited"
        onAction={() => window.location.reload()}
        secondaryLabel="Go Home"
        secondaryHref="/"
      />
    </Layout>
  );
}
