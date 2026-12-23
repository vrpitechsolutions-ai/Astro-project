
import { mockAstrologers } from "../data/mockAstrologers";
import type { Astrologer } from "../types/astrologer";

const STORAGE_KEY = "sentinel_admin_astrologers";

export async function getAstrologers(): Promise<Astrologer[]> {
  const savedAstrologers = localStorage.getItem(STORAGE_KEY);

  if (savedAstrologers !== null) {
    try {
      const data = JSON.parse(savedAstrologers);

      if (Array.isArray(data)) {
        return data;
      }
    } catch {
      console.warn("Invalid saved astrologer data");
    }
  }

  return mockAstrologers.map((astrologer) => ({
    ...astrologer,
  }));
}

export function saveAstrologers(
  astrologers: Astrologer[]
): void {
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify(astrologers)
  );
}
