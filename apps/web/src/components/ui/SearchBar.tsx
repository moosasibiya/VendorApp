"use client";

import { Search } from "lucide-react";
import styles from "./ui.module.css";

export function SearchBar({
  value,
  onChange,
  placeholder = "Search services, creators, categories...",
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}) {
  return (
    <label className={styles.searchBar}>
      <Search size={18} aria-hidden="true" />
      <input
        type="search"
        className={styles.searchInput}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        aria-label="Search"
      />
    </label>
  );
}
