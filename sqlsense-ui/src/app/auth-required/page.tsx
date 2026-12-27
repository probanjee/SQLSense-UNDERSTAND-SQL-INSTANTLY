import Layout from "@/components/Layout";
import { StatusPageView } from "@/components/StatusPageView";

export default function AuthRequiredPage() {
  return (
    <Layout>
      <StatusPageView status="auth-required" />
    </Layout>
  );
}
