"use client";

import { useMemo, useState } from "react";
import type { Creator, Service } from "@/lib/mock-data";
import { getCreatorByUsername } from "@/lib/mock-data/creators";
import { SearchBar } from "@/components/ui/SearchBar";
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

function sortServices(services: Service[], sort: string): Service[] {
  const copy = [...services];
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
}

export function ExploreView({
  services,
  featuredCreators,
}: {
  services: Service[];
  featuredCreators: Creator[];
}) {
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("recommended");

  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return services.filter((service) => {
      const creator = getCreatorByUsername(service.creatorUsername);
      return (
        service.title.toLowerCase().includes(q) ||
        service.tags.some((tag) => tag.toLowerCase().includes(q)) ||
        creator?.name.toLowerCase().includes(q)
      );
    });
  }, [query, services]);

  const recommended = useMemo(() => sortServices(services, sort).slice(0, 8), [services, sort]);

  const isSearching = query.trim().length > 0;

  return (
    <div className={uiStyles.stack}>
      <SearchBar value={query} onChange={setQuery} />

      {isSearching ? (
        <section>
          <SectionHeader title={`Results for "${query}"`} subtitle={`${searchResults.length} match found`} />
          {searchResults.length === 0 ? (
            <EmptyState
              title="No matches yet"
              description="Try a different keyword, or browse by category below."
            />
          ) : (
            <div className={uiStyles.serviceGrid}>
              {sortServices(searchResults, sort).map((service) => {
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
      ) : (
        <>
          <section className={uiStyles.section}>
            <SectionHeader title="Featured providers" subtitle="Highly rated creatives on Vendr right now" />
            <div className={uiStyles.creatorRow}>
              {featuredCreators.map((creator) => (
                <CreatorCard key={creator.id} creator={creator} />
              ))}
            </div>
          </section>

          <section>
            <SectionHeader title="Recommended for you" subtitle="Popular services across every category" />
            <FilterBar
              resultCount={recommended.length}
              resultLabel="services"
              sortValue={sort}
              sortOptions={SORT_OPTIONS}
              onSortChange={setSort}
            />
            <div className={uiStyles.serviceGrid}>
              {recommended.map((service) => {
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
          </section>
        </>
      )}
    </div>
  );
}
