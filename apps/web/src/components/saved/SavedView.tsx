"use client";

import { Heart, UserRound } from "lucide-react";
import type { Creator, Service } from "@/lib/mock-data";
import { useSaved } from "@/lib/saved-store";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { EmptyState } from "@/components/ui/EmptyState";
import { ServiceCard } from "@/components/cards/ServiceCard";
import { CreatorCard } from "@/components/cards/CreatorCard";
import { Button } from "@/components/ui/Button";
import uiStyles from "@/components/ui/ui.module.css";

export function SavedView({ services, creators }: { services: Service[]; creators: Creator[] }) {
  const { savedServiceSlugs, savedCreatorUsernames } = useSaved();

  const savedServices = services.filter((service) => savedServiceSlugs.includes(service.slug));
  const savedCreators = creators.filter((creator) => savedCreatorUsernames.includes(creator.username));

  return (
    <div className={uiStyles.stack}>
      <section>
        <SectionHeader title="Saved services" subtitle={`${savedServices.length} saved`} />
        {savedServices.length === 0 ? (
          <EmptyState
            icon={Heart}
            title="No saved services yet"
            description="Tap the heart on any service to save it here for later."
            action={
              <Button href="/explore" variant="outline">
                Browse services
              </Button>
            }
          />
        ) : (
          <div className={uiStyles.serviceGrid}>
            {savedServices.map((service) => {
              const creator = creators.find((c) => c.username === service.creatorUsername);
              return (
                <ServiceCard
                  key={service.id}
                  service={service}
                  creatorName={creator?.name ?? service.creatorUsername}
                  creatorSeed={creator?.seed ?? service.creatorUsername}
                  creatorInitials={creator?.initials ?? "?"}
                />
              );
            })}
          </div>
        )}
      </section>

      <section>
        <SectionHeader title="Saved creators" subtitle={`${savedCreators.length} saved`} />
        {savedCreators.length === 0 ? (
          <EmptyState
            icon={UserRound}
            title="No saved creators yet"
            description="Tap the heart on any creator profile to save it here for later."
            action={
              <Button href="/explore" variant="outline">
                Browse creators
              </Button>
            }
          />
        ) : (
          <div className={uiStyles.creatorGrid}>
            {savedCreators.map((creator) => (
              <CreatorCard key={creator.id} creator={creator} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
