import Layout from "@/components/Layout";
import { HistorySkeleton } from "@/components/Skeletons";

export default function HistoryLoading() {
  return (
    <Layout currentPage="/history">
      <HistorySkeleton />
    </Layout>
  );
}
