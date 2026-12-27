import Layout from "@/components/Layout";
import { AccountSkeleton } from "@/components/Skeletons";

export default function AccountLoading() {
  return (
    <Layout currentPage="/account">
      <AccountSkeleton />
    </Layout>
  );
}
