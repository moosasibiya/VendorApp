import { MessageCircle } from "lucide-react";
import styles from "@/components/messages/messages.module.css";

export default function MessagesIndexPage() {
  return (
    <div className={styles.emptyPanel}>
      <div>
        <MessageCircle size={28} aria-hidden="true" style={{ marginBottom: 10 }} />
        <p style={{ fontSize: 14, fontWeight: 600 }}>Select a conversation</p>
        <p style={{ fontSize: 13, marginTop: 4 }}>Choose someone from the list to see your messages.</p>
      </div>
    </div>
  );
}
