import { adminApi } from "../../../api/adminApi";
import type { Astrologer, AstrologerStatus } from "../types/astrologer";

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

export async function getAstrologers(): Promise<Astrologer[]> {
  const result = await adminApi.astrologers({ limit: 100 });
  return normalizeAstrologers(
    result.items.map((item, index) => {
      const status = String(item.status ?? "PENDING").toUpperCase();
      const specialities = Array.isArray(item.specialities)
        ? item.specialities.map(String)
        : [];
      return {
        id: index + 1,
        backendId: String(item.id ?? ""),
        name: String(item.name ?? "Unknown astrologer"),
        role: String(item.level ?? "ASSOCIATE"),
        priority:
          typeof item.priorityScore === "number"
            ? item.priorityScore
            : null,
        calls: Number(item.totalCalls ?? 0),
        averageDuration:
          typeof item.avgCallMinutes === "number"
            ? item.avgCallMinutes
            : null,
        rating:
          typeof item.rating === "number" ? item.rating : null,
        status:
          status === "ACTIVE"
            ? "Active"
            : status === "PENDING"
              ? "Pending verification"
              : status === "REJECTED"
                ? "Rejected"
                : status === "INACTIVE"
                  ? "Inactive"
                  : "Pending verification",
        specialty: specialities.join(", "),
        experienceYears: Number(item.experienceYears ?? 0),
        city: String(item.city ?? "—"),
        languages: Array.isArray(item.languages)
          ? item.languages.map(String)
          : [],
        rejectionReason:
          typeof item.rejectedReason === "string"
            ? item.rejectedReason
            : null,
        applicantId: String(item.id ?? ""),
      };
    }),
  );
}

export function saveAstrologers(astrologers: Astrologer[]): void {
  void astrologers;
}

export function updateStoredAstrologer(
  astrologerId: number,
  patch: Partial<Astrologer>,
): Astrologer | null {
  void astrologerId;
  void patch;
  return null;
}
