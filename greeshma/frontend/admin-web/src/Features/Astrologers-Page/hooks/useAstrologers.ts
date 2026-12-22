import { useEffect, useState } from "react";
import { getAstrologers } from "../services/astrologerService";

import type {
  Astrologer,
  AstrologerFilter,
} from "../types/astrologer";

export function useAstrologers() {
  const [astrologers, setAstrologers] =
    useState<Astrologer[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");

  const [activeFilter, setActiveFilter] =
    useState<AstrologerFilter>("All");

  const [sortByRating, setSortByRating] =
    useState(true);

  useEffect(() => {
    let cancelled = false;

    async function loadAstrologers() {
      try {
        const data = await getAstrologers();

        if (!cancelled) {
          setAstrologers(data);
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