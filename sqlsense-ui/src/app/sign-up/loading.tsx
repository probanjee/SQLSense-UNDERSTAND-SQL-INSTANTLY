import Layout from "@/components/Layout";
import { AuthCardSkeleton } from "@/components/Skeletons";

export default function SignUpLoading() {
  return (
    <Layout currentPage="/sign-up">
      <AuthCardSkeleton />
    </Layout>
  );
}
