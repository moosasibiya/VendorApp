"use client";

import { MessageCircle } from "lucide-react";
import { useSaved } from "@/lib/saved-store";
import { Button } from "@/components/ui/Button";
import { SaveButton } from "@/components/ui/SaveButton";
import styles from "@/app/(app)/services/[slug]/service-detail.module.css";

export function ServiceActions({
  serviceSlug,
  serviceTitle,
  messageHref,
}: {
  serviceSlug: string;
  serviceTitle: string;
  messageHref: string;
}) {
  const { isServiceSaved, toggleSavedService } = useSaved();
  const saved = isServiceSaved(serviceSlug);

  return (
    <div className={styles.sidebarActions}>
      <Button href="/bookings" variant="primary" fullWidth>
        Request Booking
      </Button>
      <div className={styles.sidebarActionsRow}>
        <Button href={messageHref} variant="outline" fullWidth>
          <MessageCircle size={16} aria-hidden="true" />
          Message
        </Button>
        <SaveButton
          saved={saved}
          onToggle={() => toggleSavedService(serviceSlug)}
          label={saved ? `Remove ${serviceTitle} from saved` : `Save ${serviceTitle}`}
        />
      </div>
    </div>
  );
}
