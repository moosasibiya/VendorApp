import { SearchX } from "lucide-react";
import { PageContainer } from "@/components/ui/PageContainer";
import { EmptyState } from "@/components/ui/EmptyState";
import { Button } from "@/components/ui/Button";

export default function AppNotFound() {
  return (
    <PageContainer>
      <EmptyState
        icon={SearchX}
        title="We couldn't find that page"
        description="It may have been moved, or the link might be out of date."
        action={
          <Button href="/explore" variant="primary">
            Back to Explore
          </Button>
        }
      />
    </PageContainer>
  );
}
