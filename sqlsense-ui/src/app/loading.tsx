import Layout from "@/components/Layout";
import { WorkbenchSkeleton } from "@/components/Skeletons";

export default function HomeLoading() {
  return (
    <Layout currentPage="/">
      <WorkbenchSkeleton />
    </Layout>
  );
}
