import Layout from "@/components/Layout";
import { Loading3DStage } from "@/components/Loader3D";

export default function Loading3DPage() {
  return (
    <Layout currentPage="/loading-3d">
      <Loading3DStage
        title="Loading SQLSense Workspace..."
        subtitle="Rendering your 3D query engine and holding your session smoothly."
        showHomeLink
      />
    </Layout>
  );
}
