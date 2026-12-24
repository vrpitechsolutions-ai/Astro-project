import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import {
  getAstrologers,
  saveAstrologers,
} from "../services/astrologerService";
import { registerApplicant } from "../../api/applicantReview.api";

import type {
  Astrologer,
  AstrologerFilter,
  AstrologerSortOption,
  AstrologerStatus,
  AstrologerStatusCounts,
  CreatedAstrologerResult,
  NewAstrologerInput,
} from "../types/astrologer";

export interface NotificationBanner {
  id: number;
  type: "success" | "error";
  message: string;
}

const ALLOWED_TRANSITIONS: Record<AstrologerStatus, ReadonlySet<AstrologerStatus>> = {
  "Pending verification": new Set(["Active", "Rejected"]),
  Active: new Set(["Suspended"]),
  Inactive: new Set(),
  Rejected: new Set(),
  Suspended: new Set(["Active"]),
};

export function compareByRating(
  a: Astrologer,
  b: Astrologer,
  direction: "highest-rating" | "lowest-rating",
): number {
  const aHasRating = typeof a.rating === "number" && !Number.isNaN(a.rating);
  const bHasRating = typeof b.rating === "number" && !Number.isNaN(b.rating);

  if (!aHasRating && !bHasRating) return a.id - b.id;
  if (!aHasRating) return 1;
  if (!bHasRating) return -1;

  const diff =
    direction === "highest-rating"
      ? (b.rating as number) - (a.rating as number)
      : (a.rating as number) - (b.rating as number);

  return diff !== 0 ? diff : a.id - b.id;
}

export function filterAndSortAstrologers(
  astrologers: Astrologer[],
  search: string,
  activeFilter: AstrologerFilter,
  sortOption: AstrologerSortOption,
): Astrologer[] {
  const normalizedQuery = search.trim().toLowerCase();

  return astrologers
    .filter((astrologer) => {
      const matchesSearch =
        normalizedQuery === "" ||
        astrologer.name.toLowerCase().includes(normalizedQuery);
      const matchesStatus =
        activeFilter === "All" || astrologer.status === activeFilter;
      return matchesSearch && matchesStatus;
    })
    .sort((a, b) => {
      if (sortOption === "highest-rating" || sortOption === "lowest-rating") {
        return compareByRating(a, b, sortOption);
      }
      return a.id - b.id;
    });
}

export function computeStatusCounts(
  astrologers: Astrologer[],
): AstrologerStatusCounts {
  const counts: AstrologerStatusCounts = {
    All: astrologers.length,
    Active: 0,
    "Pending verification": 0,
    Suspended: 0,
    Rejected: 0,
    Inactive: 0,
  };

  for (const astrologer of astrologers) {
    if (astrologer.status in counts) {
      counts[astrologer.status] += 1;
    }
  }

  return counts;
}

export function transitionAstrologerStatus(
  astrologers: Astrologer[],
  astrologerId: number,
  targetStatus: AstrologerStatus,
  rejectionReason?: string,
): { astrologers: Astrologer[]; updated: Astrologer } | { error: string } {
  const current = astrologers.find((item) => item.id === astrologerId);
  if (!current) {
    return { error: "Astrologer record could not be found." };
  }

  if (current.status === targetStatus) {
    return { error: `${current.name} is already ${targetStatus}.` };
  }

  if (!ALLOWED_TRANSITIONS[current.status]?.has(targetStatus)) {
    return {
      error: `Cannot change status from ${current.status} to ${targetStatus}.`,
    };
  }

  const trimmedReason = rejectionReason?.trim() ?? "";
  if (targetStatus === "Rejected" && !trimmedReason) {
    return { error: "Please enter a rejection reason before rejecting." };
  }

  let updatedRecord: Astrologer = current;
  const nextList = astrologers.map((item) => {
    if (item.id !== astrologerId) return item;

    updatedRecord = {
      ...item,
      status: targetStatus,
      rejectionReason:
        targetStatus === "Rejected"
          ? trimmedReason
          : targetStatus === "Active"
            ? null
            : item.rejectionReason ?? null,
    };
    return updatedRecord;
  });

  return { astrologers: nextList, updated: updatedRecord };
}

export function useAstrologers() {
  const [astrologers, setAstrologers] = useState<Astrologer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [isUpdating, setIsUpdating] = useState(false);
  const [hasLoaded, setHasLoaded] = useState(false);

  const [search, setSearch] = useState("");
  const [activeFilter, setActiveFilterState] = useState<AstrologerFilter>("All");
  const [sortOption, setSortOptionState] = useState<AstrologerSortOption>("default");
  const [notification, setNotification] = useState<NotificationBanner | null>(null);

  const isUpdatingRef = useRef(false);
  const notifyTimerRef = useRef<number | null>(null);

  const showNotification = useCallback(
    (type: NotificationBanner["type"], message: string) => {
      if (notifyTimerRef.current !== null) {
        window.clearTimeout(notifyTimerRef.current);
      }
      setNotification({ id: Date.now(), type, message });
      notifyTimerRef.current = window.setTimeout(() => {
        setNotification(null);
        notifyTimerRef.current = null;
      }, 4500);
    },
    [],
  );

  const clearNotification = useCallback(() => {
    if (notifyTimerRef.current !== null) {
      window.clearTimeout(notifyTimerRef.current);
      notifyTimerRef.current = null;
    }
    setNotification(null);
  }, []);

  useEffect(() => {
    return () => {
      if (notifyTimerRef.current !== null) {
        window.clearTimeout(notifyTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function loadAstrologers() {
      try {
        const data = await getAstrologers();
        if (!cancelled) {
          setAstrologers(data);
          setHasLoaded(true);
          setError("");
        }
      } catch {
        if (!cancelled) {
          setError("Failed to load astrologers.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadAstrologers();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!loading && hasLoaded) {
      try {
        saveAstrologers(astrologers);
      } catch {
        setError("Failed to save astrologer updates.");
      }
    }
  }, [astrologers, loading, hasLoaded]);

  const setActiveFilter = useCallback((nextFilter: AstrologerFilter) => {
    setActiveFilterState(nextFilter);
    setActionError("");
  }, []);

  const setSortOption = useCallback(
    (nextSort: AstrologerSortOption) => {
      setSortOptionState(nextSort);
    },
    [],
  );

  const statusCounts = useMemo(
    () => computeStatusCounts(astrologers),
    [astrologers],
  );

  const filteredAstrologers = useMemo(
    () => filterAndSortAstrologers(astrologers, search, activeFilter, sortOption),
    [astrologers, search, activeFilter, sortOption],
  );

  const runTransition = useCallback(
    (
      astrologerId: number,
      targetStatus: AstrologerStatus,
      successMessage: (updated: Astrologer) => string,
      rejectionReason?: string,
    ): boolean => {
      if (isUpdatingRef.current) return false;
      isUpdatingRef.current = true;
      setIsUpdating(true);
      setActionError("");

      try {
        const result = transitionAstrologerStatus(
          astrologers,
          astrologerId,
          targetStatus,
          rejectionReason,
        );

        if ("error" in result) {
          setActionError(result.error);
          return false;
        }

        setAstrologers(result.astrologers);
        showNotification("success", successMessage(result.updated));
        return true;
      } finally {
        isUpdatingRef.current = false;
        setIsUpdating(false);
      }
    },
    [astrologers, showNotification],
  );

  const approveAstrologer = useCallback(
    (astrologerId: number) =>
      runTransition(
        astrologerId,
        "Active",
        (updated) => `${updated.name} approved and moved to Active astrologers.`,
      ),
    [runTransition],
  );

  const rejectAstrologer = useCallback(
    (astrologerId: number, reason: string) =>
      runTransition(
        astrologerId,
        "Rejected",
        (updated) => `${updated.name}'s application has been rejected.`,
        reason,
      ),
    [runTransition],
  );

  const reinstateAstrologer = useCallback(
    (astrologerId: number) =>
      runTransition(
        astrologerId,
        "Active",
        (updated) =>
          `${updated.name} returned to service and moved to Active astrologers.`,
      ),
    [runTransition],
  );

  const addAstrologer = useCallback(
    (input: NewAstrologerInput): CreatedAstrologerResult | null => {
      if (isUpdatingRef.current) return null;

      const trimmedName = input.name.trim();
      const trimmedRole = input.role.trim() || "Associate";
      const trimmedSpecialty = input.specialty.trim();
      const trimmedCity = input.city.trim();
      const trimmedIdDoc = input.idDocumentName.trim();
      const trimmedCertDoc = input.certificateDocumentName.trim();
      const cleanedLanguages = input.languages
        .map((lang) => lang.trim().toUpperCase())
        .filter(Boolean);

      if (
        !trimmedName ||
        !trimmedSpecialty ||
        !trimmedCity ||
        !trimmedIdDoc ||
        !trimmedCertDoc ||
        cleanedLanguages.length === 0 ||
        !Number.isFinite(input.experienceYears) ||
        input.experienceYears < 0
      ) {
        return null;
      }

      const nextId =
        astrologers.reduce((maxId, item) => Math.max(maxId, item.id), 0) + 1;

      const registeredApplicant = registerApplicant({
        astrologerId: nextId,
        name: trimmedName,
        role: trimmedRole,
        speciality: trimmedSpecialty,
        experienceYears: input.experienceYears,
        city: trimmedCity,
        languages: cleanedLanguages,
        idDocumentName: trimmedIdDoc,
        certificateDocumentName: trimmedCertDoc,
      });

      const newAstrologer: Astrologer = {
        id: nextId,
        name: trimmedName,
        role: trimmedRole,
        priority: null,
        calls: 0,
        averageDuration: null,
        rating: null,
        status: "Pending verification",
        specialty: trimmedSpecialty,
        experienceYears: input.experienceYears,
        city: trimmedCity,
        languages: cleanedLanguages,
        rejectionReason: null,
        applicantId: registeredApplicant.id,
      };

      const nextList = [...astrologers, newAstrologer];
      saveAstrologers(nextList);
      setAstrologers(nextList);
      setActiveFilterState("Pending verification");
      setSearch("");
      showNotification("success", `${trimmedName} added to Pending verification.`);
      return {
        astrologer: newAstrologer,
        applicantId: registeredApplicant.id,
      };
    },
    [astrologers, showNotification],
  );

  return {
    astrologers,
    filteredAstrologers,
    statusCounts,
    loading,
    error,
    actionError,
    setActionError,
    isUpdating,
    search,
    setSearch,
    activeFilter,
    setActiveFilter,
    sortOption,
    setSortOption,
    notification,
    clearNotification,
    addAstrologer,
    approveAstrologer,
    rejectAstrologer,
    reinstateAstrologer,
  };
}
