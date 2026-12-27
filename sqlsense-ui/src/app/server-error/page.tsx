"use client";

import Layout from "@/components/Layout";
import { StatusPageView } from "@/components/StatusPageView";

export default function ServerErrorPage() {
  return (
    <Layout>
      <StatusPageView
        status="500"
        onAction={() => window.location.reload()}
        secondaryLabel="Go Home"
        secondaryHref="/"
      />
    </Layout>
  );
}
