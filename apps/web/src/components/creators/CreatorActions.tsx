"use client";

import { MessageCircle } from "lucide-react";
import { useSaved } from "@/lib/saved-store";
import { Button } from "@/components/ui/Button";
import { SaveButton } from "@/components/ui/SaveButton";

export function CreatorActions({
  username,
  name,
  messageHref,
}: {
  username: string;
  name: string;
  messageHref: string;
}) {
  const { isCreatorSaved, toggleSavedCreator } = useSaved();
  const saved = isCreatorSaved(username);

  return (
    <>
      <Button href={messageHref} variant="primary" size="sm">
        <MessageCircle size={15} aria-hidden="true" />
        Message
      </Button>
      <SaveButton
        saved={saved}
        onToggle={() => toggleSavedCreator(username)}
        label={saved ? `Remove ${name} from saved` : `Save ${name}`}
      />
    </>
  );
}
