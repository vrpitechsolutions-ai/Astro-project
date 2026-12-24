
import { useEffect, useState } from "react";

import {
  getAstrologers,
  saveAstrologers,
} from "../services/astrologerService";

import type {
  Astrologer,
  AstrologerFilter,
} from "../types/astrologer";

export function useAstrologers() {
  const [astrologers, setAstrologers] =
    useState<Astrologer[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [hasLoaded, setHasLoaded] = useState(false);

  const [search, setSearch] = useState("");

  const [activeFilter, setActiveFilter] =
    useState<AstrologerFilter>("All");

  const [sortByRating, setSortByRating] =
    useState(true);

  // Load astrologers from local storage or mock data

  useEffect(() => {
    let cancelled = false;

    async function loadAstrologers() {
      try {
        const data = await getAstrologers();

        if (!cancelled) {
          setAstrologers(data);
          setHasLoaded(true);
        }
      } catch {
        if (!cancelled) {
          setError("Failed to load astrologers");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadAstrologers();

    return () => {
      cancelled = true;
    };
  }, []);

  // Save astrologers whenever the list changes

  useEffect(() => {
    if (!loading && hasLoaded) {
      try {
        saveAstrologers(astrologers);
      } catch {
        setError("Failed to save astrologers");
      }
    }
  }, [astrologers, loading, hasLoaded]);

  // Search, filter and sort astrologers

  const filteredAstrologers = astrologers
    .filter((astrologer) => {
      const matchesSearch = astrologer.name
        .toLowerCase()
        .includes(search.trim().toLowerCase());

      const matchesStatus =
        activeFilter === "All" ||
        astrologer.status === activeFilter;

      return matchesSearch && matchesStatus;
    })
    .sort((a, b) => {
      if (sortByRating) {
        return (b.rating ?? -1) - (a.rating ?? -1);
      }

      return a.id - b.id;
    });

  return {
    astrologers,
    setAstrologers,
    filteredAstrologers,
    loading,
    error,
    search,
    setSearch,
    activeFilter,
    setActiveFilter,
    sortByRating,
    setSortByRating,
  };
}
