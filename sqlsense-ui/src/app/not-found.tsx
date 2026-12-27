import Layout from "@/components/Layout";
import { StatusPageView } from "@/components/StatusPageView";

export default function NotFound() {
  return (
    <Layout>
      <StatusPageView status="404" />
    </Layout>
  );
}
