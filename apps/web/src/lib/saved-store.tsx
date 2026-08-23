"use client";

// Local-only "saved items" state for the app shell. No backend endpoint
// exists for this yet (see Step 5/6 of the app-shell build), so this is
// exactly the "local mock state" the /saved screen calls for: a small
// Context store backed by localStorage, so a save persists across reloads
// for the person using this browser without needing any server support.

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

const STORAGE_KEY = "vendr:saved-items:v1";

type SavedState = {
  services: string[];
  creators: string[];
};

const EMPTY_STATE: SavedState = { services: [], creators: [] };

function readStoredState(): SavedState {
  if (typeof window === "undefined") return EMPTY_STATE;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return EMPTY_STATE;
    const parsed = JSON.parse(raw) as Partial<SavedState>;
    return {
      services: Array.isArray(parsed.services) ? parsed.services : [],
      creators: Array.isArray(parsed.creators) ? parsed.creators : [],
    };
  } catch {
    return EMPTY_STATE;
  }
}

type SavedContextValue = {
  savedServiceSlugs: string[];
  savedCreatorUsernames: string[];
  isServiceSaved: (slug: string) => boolean;
  isCreatorSaved: (username: string) => boolean;
  toggleSavedService: (slug: string) => void;
  toggleSavedCreator: (username: string) => void;
};

const SavedContext = createContext<SavedContextValue | null>(null);

export function SavedProvider({ children }: { children: React.ReactNode }) {
  // Starts empty so server- and first-client-render markup match; the real
  // value is hydrated from localStorage immediately after mount.
  const [state, setState] = useState<SavedState>(EMPTY_STATE);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setState(readStoredState());
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }, [state]);

  const toggleSavedService = useCallback((slug: string) => {
    setState((current) => ({
      ...current,
      services: current.services.includes(slug)
        ? current.services.filter((item) => item !== slug)
        : [...current.services, slug],
    }));
  }, []);

  const toggleSavedCreator = useCallback((username: string) => {
    setState((current) => ({
      ...current,
      creators: current.creators.includes(username)
        ? current.creators.filter((item) => item !== username)
        : [...current.creators, username],
    }));
  }, []);

  const value = useMemo<SavedContextValue>(
    () => ({
      savedServiceSlugs: state.services,
      savedCreatorUsernames: state.creators,
      isServiceSaved: (slug: string) => state.services.includes(slug),
      isCreatorSaved: (username: string) => state.creators.includes(username),
      toggleSavedService,
      toggleSavedCreator,
    }),
    [state, toggleSavedService, toggleSavedCreator],
  );

  return <SavedContext.Provider value={value}>{children}</SavedContext.Provider>;
}

export function useSaved(): SavedContextValue {
  const ctx = useContext(SavedContext);
  if (!ctx) throw new Error("useSaved must be used within a SavedProvider");
  return ctx;
}
