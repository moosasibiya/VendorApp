"use client";

import { useMemo, useState } from "react";
import type { Creator, Service } from "@/lib/mock-data";
import { getCreatorByUsername } from "@/lib/mock-data/creators";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { FilterBar, type SortOption } from "@/components/ui/FilterBar";
import { EmptyState } from "@/components/ui/EmptyState";
import { ServiceCard } from "@/components/cards/ServiceCard";
import { CreatorCard } from "@/components/cards/CreatorCard";
import uiStyles from "@/components/ui/ui.module.css";

const SORT_OPTIONS: SortOption[] = [
  { value: "recommended", label: "Recommended" },
  { value: "rating", label: "Top rated" },
  { value: "price-asc", label: "Price: Low to high" },
  { value: "price-desc", label: "Price: High to low" },
];

export function CategoryView({ services, creators }: { services: Service[]; creators: Creator[] }) {
  const [sort, setSort] = useState("recommended");
  const [verifiedOnly, setVerifiedOnly] = useState(false);

  const filtered = useMemo(() => {
    let list = services;
    if (verifiedOnly) {
      list = list.filter((service) => getCreatorByUsername(service.creatorUsername)?.verified);
    }
    const copy = [...list];
    switch (sort) {
      case "rating":
        return copy.sort((a, b) => b.rating - a.rating);
      case "price-asc":
        return copy.sort((a, b) => a.priceFrom - b.priceFrom);
      case "price-desc":
        return copy.sort((a, b) => b.priceFrom - a.priceFrom);
      default:
        return copy.sort((a, b) => (b.featured ? 1 : 0) - (a.featured ? 1 : 0) || b.rating - a.rating);
    }
  }, [services, sort, verifiedOnly]);

  return (
    <div className={uiStyles.stack}>
      {creators.length > 0 && (
        <section>
          <SectionHeader title="Providers in this category" />
          <div className={uiStyles.creatorRow}>
            {creators.map((creator) => (
              <CreatorCard key={creator.id} creator={creator} />
            ))}
          </div>
        </section>
      )}

      <section>
        <FilterBar
          resultCount={filtered.length}
          resultLabel="services"
          sortValue={sort}
          sortOptions={SORT_OPTIONS}
          onSortChange={setSort}
          extra={
            <button
              type="button"
              onClick={() => setVerifiedOnly((v) => !v)}
              className={`${uiStyles.chip} ${verifiedOnly ? uiStyles.chipActive : ""}`}
            >
              Verified only
            </button>
          }
        />
        {filtered.length === 0 ? (
          <EmptyState
            title="No services match yet"
            description="Try clearing the verified filter, or check back soon as more providers join."
          />
        ) : (
          <div className={uiStyles.serviceGrid}>
            {filtered.map((service) => {
              const creator = getCreatorByUsername(service.creatorUsername);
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
    </div>
  );
}
