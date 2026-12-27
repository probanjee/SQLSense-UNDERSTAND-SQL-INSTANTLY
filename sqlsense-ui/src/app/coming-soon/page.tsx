"use client";

import { useState } from "react";
import { toast } from "sonner";
import Layout from "@/components/Layout";
import { StatusPageView } from "@/components/StatusPageView";

export default function ComingSoonPage() {
  const [notified, setNotified] = useState(false);

  const handleNotify = () => {
    setNotified(true);
    toast.success("Subscribed to feature updates!");
  };

  return (
    <Layout>
      <StatusPageView
        status="coming-soon"
        ctaLabel={notified ? "Notification Saved" : "Notify Me"}
        onAction={handleNotify}
        secondaryLabel="Back to Workbench"
        secondaryHref="/"
      />
    </Layout>
  );
}
