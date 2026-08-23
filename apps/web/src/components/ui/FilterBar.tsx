"use client";

import styles from "./ui.module.css";

export type SortOption = { value: string; label: string };

export function FilterBar({
  resultCount,
  resultLabel = "results",
  sortValue,
  sortOptions,
  onSortChange,
  extra,
}: {
  resultCount: number;
  resultLabel?: string;
  sortValue: string;
  sortOptions: SortOption[];
  onSortChange: (value: string) => void;
  extra?: React.ReactNode;
}) {
  return (
    <div className={styles.filterBar}>
      <div className={styles.filterGroup}>
        <span style={{ fontSize: 13, color: "var(--a-muted)", fontWeight: 600 }}>
          {resultCount} {resultLabel}
        </span>
        {extra}
      </div>
      <div className={styles.filterGroup}>
        <label htmlFor="sort-select" style={{ fontSize: 13, color: "var(--a-muted)" }}>
          Sort
        </label>
        <select
          id="sort-select"
          className={styles.select}
          value={sortValue}
          onChange={(event) => onSortChange(event.target.value)}
        >
          {sortOptions.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
