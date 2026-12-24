import { mockAstrologers } from "../data/mockAstrologers";
import type { Astrologer, AstrologerStatus } from "../types/astrologer";

const STORAGE_KEY = "sentinel_admin_astrologers";

const VALID_STATUSES: ReadonlySet<AstrologerStatus> = new Set([
  "Active",
  "Pending verification",
  "Suspended",
  "Rejected",
  "Inactive",
]);

function normalizeAstrologers(items: Astrologer[]): Astrologer[] {
  const seenIds = new Set<number>();
  const normalized: Astrologer[] = [];

  for (const item of items) {
    if (!item || typeof item.id !== "number" || seenIds.has(item.id)) {
      continue;
    }
    seenIds.add(item.id);
    normalized.push({
      ...item,
      status: VALID_STATUSES.has(item.status) ? item.status : "Pending verification",
      rejectionReason: item.rejectionReason ?? null,
    });
  }

  return normalized;
}

function readStoredAstrologers(): Astrologer[] {
  const savedAstrologers = localStorage.getItem(STORAGE_KEY);

  if (savedAstrologers !== null) {
    try {
      const data = JSON.parse(savedAstrologers);

      if (Array.isArray(data)) {
        return normalizeAstrologers(data as Astrologer[]);
      }
    } catch {
      console.warn("Invalid saved astrologer data");
    }
  }

  return normalizeAstrologers(mockAstrologers);
}

export async function getAstrologers(): Promise<Astrologer[]> {
  return readStoredAstrologers();
}

export function saveAstrologers(astrologers: Astrologer[]): void {
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify(normalizeAstrologers(astrologers)),
  );
}

export function updateStoredAstrologer(
  astrologerId: number,
  patch: Partial<Astrologer>,
): Astrologer | null {
  const current = readStoredAstrologers();
  let updatedRecord: Astrologer | null = null;

  const next = current.map((item) => {
    if (item.id !== astrologerId) return item;
    updatedRecord = { ...item, ...patch };
    return updatedRecord;
  });

  if (updatedRecord) {
    saveAstrologers(next);
  }

  return updatedRecord;
}
