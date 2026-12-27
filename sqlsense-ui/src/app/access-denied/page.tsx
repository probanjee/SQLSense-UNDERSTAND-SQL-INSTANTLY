import Layout from "@/components/Layout";
import { StatusPageView } from "@/components/StatusPageView";

export default function AccessDeniedPage() {
  return (
    <Layout>
      <StatusPageView status="access-denied" />
    </Layout>
  );
}
