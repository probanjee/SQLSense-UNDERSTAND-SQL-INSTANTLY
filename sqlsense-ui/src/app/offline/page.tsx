"use client";

import { useRouter } from "next/navigation";
import { toast } from "sonner";
import Layout from "@/components/Layout";
import { StatusPageView } from "@/components/StatusPageView";

export default function OfflinePage() {
  const router = useRouter();

  const handleRetry = () => {
    if (typeof navigator !== "undefined" && navigator.onLine === false) {
      toast.info("Still offline — browser SQL parsing on the Workbench stays available.");
      return;
    }
    router.refresh();
    router.push("/");
  };

  return (
    <Layout>
      <StatusPageView
        status="offline"
        onAction={handleRetry}
        secondaryLabel="Open Workbench"
        secondaryHref="/"
      />
    </Layout>
  );
}
