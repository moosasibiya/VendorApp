import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getConversation } from "@/lib/mock-data";
import { MessageThread } from "@/components/messages/MessageThread";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ conversationId: string }>;
}): Promise<Metadata> {
  const { conversationId } = await params;
  const conversation = await getConversation(conversationId);
  return { title: conversation?.participantName ?? "Conversation" };
}

export default async function ConversationPage({
  params,
}: {
  params: Promise<{ conversationId: string }>;
}) {
  const { conversationId } = await params;
  const conversation = await getConversation(conversationId);
  if (!conversation) notFound();

  return <MessageThread conversation={conversation} />;
}
