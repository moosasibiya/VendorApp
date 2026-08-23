import type { Metadata } from "next";
import { listConversations } from "@/lib/mock-data";
import { PageContainer } from "@/components/ui/PageContainer";
import { MessagesShell } from "@/components/messages/MessagesShell";

export const metadata: Metadata = { title: "Messages" };

export default async function MessagesLayout({ children }: { children: React.ReactNode }) {
  const conversations = await listConversations();

  return (
    <PageContainer>
      <MessagesShell conversations={conversations}>{children}</MessagesShell>
    </PageContainer>
  );
}
