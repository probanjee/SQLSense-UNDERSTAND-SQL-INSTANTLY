import Layout from "@/components/Layout";
import { PracticeQuestionSkeleton } from "@/components/Skeletons";

export default function PracticeQuestionLoading() {
  return (
    <Layout currentPage="/practice">
      <PracticeQuestionSkeleton />
    </Layout>
  );
}
