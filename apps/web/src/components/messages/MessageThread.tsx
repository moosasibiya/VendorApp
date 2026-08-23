"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Paperclip, Send } from "lucide-react";
import type { Conversation, Message } from "@/lib/mock-data";
import { Avatar } from "@/components/ui/Avatar";
import styles from "./messages.module.css";

export function MessageThread({ conversation }: { conversation: Conversation }) {
  const [messages, setMessages] = useState<Message[]>(conversation.messages);
  const [draft, setDraft] = useState("");

  const handleSend = (event: React.FormEvent) => {
    event.preventDefault();
    const text = draft.trim();
    if (!text) return;
    setMessages((current) => [
      ...current,
      { id: `local-${current.length}-${Date.now()}`, senderId: "me", text, sentAt: "Just now" },
    ]);
    setDraft("");
  };

  return (
    <>
      <div className={styles.panelHeader}>
        <Link href="/messages" className={styles.panelHeaderBack} aria-label="Back to conversations">
          <ArrowLeft size={18} aria-hidden="true" />
        </Link>
        <Avatar initials={conversation.participantInitials} seed={conversation.participantSeed} size={32} />
        <span className={styles.panelHeaderName}>{conversation.participantName}</span>
      </div>

      <div className={styles.messageList}>
        {messages.map((message) => (
          <div key={message.id} className={`${styles.bubbleRow} ${message.senderId === "me" ? styles.bubbleRowMe : ""}`}>
            <div className={`${styles.bubble} ${message.senderId === "me" ? styles.bubbleMe : ""}`}>
              {message.text}
              <span className={styles.bubbleTime}>{message.sentAt}</span>
            </div>
          </div>
        ))}
      </div>

      <form className={styles.composer} onSubmit={handleSend}>
        <button
          type="button"
          aria-label="Add attachment (coming soon)"
          title="Attachments are coming soon"
          disabled
          style={{ opacity: 0.4, cursor: "not-allowed", display: "inline-flex", padding: 8 }}
        >
          <Paperclip size={18} aria-hidden="true" />
        </button>
        <input
          type="text"
          className={styles.composerInput}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          placeholder="Write a message..."
          aria-label="Message"
        />
        <button type="submit" aria-label="Send message" style={{ display: "inline-flex", padding: 8, color: "var(--a-accent)" }}>
          <Send size={18} aria-hidden="true" />
        </button>
      </form>
    </>
  );
}
