"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { Conversation } from "@/lib/mock-data";
import { Avatar } from "@/components/ui/Avatar";
import styles from "./messages.module.css";

export function MessagesShell({
  conversations,
  children,
}: {
  conversations: Conversation[];
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const activeId = pathname.startsWith("/messages/") ? pathname.split("/")[2] : undefined;
  // On mobile, the list and the open conversation are two separate full-
  // width screens; on desktop (see messages.module.css) both are always
  // visible side by side regardless of this.
  const showListOnMobile = !activeId;

  return (
    <div className={styles.shell}>
      <div className={`${styles.sidebar} ${showListOnMobile ? "" : styles.sidebarHidden}`}>
        <div className={styles.sidebarHeader}>Messages</div>
        <div className={styles.conversationList}>
          {conversations.map((conversation) => (
            <Link
              key={conversation.id}
              href={`/messages/${conversation.id}`}
              className={`${styles.conversationItem} ${activeId === conversation.id ? styles.conversationItemActive : ""}`}
            >
              <Avatar initials={conversation.participantInitials} seed={conversation.participantSeed} size={40} />
              <div className={styles.conversationItemInfo}>
                <div className={styles.conversationItemTop}>
                  <span className={styles.conversationItemName}>{conversation.participantName}</span>
                  <span className={styles.conversationItemTime}>{conversation.lastMessageAt}</span>
                </div>
                <div className={styles.conversationItemPreview}>{conversation.lastMessagePreview}</div>
              </div>
              {conversation.unreadCount > 0 && <span className={styles.unreadDot} aria-label="Unread" />}
            </Link>
          ))}
        </div>
      </div>

      <div className={`${styles.panel} ${showListOnMobile ? styles.panelHidden : ""}`}>{children}</div>
    </div>
  );
}
