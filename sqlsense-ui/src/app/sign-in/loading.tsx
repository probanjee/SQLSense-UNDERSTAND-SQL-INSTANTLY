import Layout from "@/components/Layout";
import { AuthCardSkeleton } from "@/components/Skeletons";

export default function SignInLoading() {
  return (
    <Layout currentPage="/sign-in">
      <AuthCardSkeleton />
    </Layout>
  );
}
