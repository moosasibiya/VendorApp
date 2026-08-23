import { PageContainer } from "@/components/ui/PageContainer";
import { LoadingState } from "@/components/ui/LoadingState";

export default function AppLoading() {
  return (
    <PageContainer>
      <LoadingState rows={4} />
    </PageContainer>
  );
}
