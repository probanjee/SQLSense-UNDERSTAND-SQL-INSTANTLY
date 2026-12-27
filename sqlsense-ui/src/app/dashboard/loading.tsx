import Layout from "@/components/Layout";
import { DashboardSkeleton } from "@/components/Skeletons";

export default function DashboardLoading() {
  return (
    <Layout currentPage="/dashboard">
      <DashboardSkeleton />
    </Layout>
  );
}
