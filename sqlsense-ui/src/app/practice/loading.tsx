import Layout from "@/components/Layout";
import { PracticeHubSkeleton } from "@/components/Skeletons";

export default function PracticeLoading() {
  return (
    <Layout currentPage="/practice">
      <PracticeHubSkeleton />
    </Layout>
  );
}
