"use client";

import Layout from "@/components/Layout";
import { StatusPageView } from "@/components/StatusPageView";

export default function MaintenancePage() {
  return (
    <Layout>
      <StatusPageView
        status="maintenance"
        onAction={() => window.location.reload()}
        secondaryLabel="Workbench"
        secondaryHref="/"
      />
    </Layout>
  );
}
