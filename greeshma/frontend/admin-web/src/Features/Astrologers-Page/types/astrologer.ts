export type AstrologerStatus =
  | "Active"
  | "Pending verification"
  | "Suspended"
  | "Rejected"
  | "Inactive";

export type AstrologerSortOption =
  | "default"
  | "highest-rating"
  | "lowest-rating";

export interface Astrologer {
  id: number;
  name: string;
  role: string;
  priority: number | null;
  calls: number;
  averageDuration: number | null;
  rating: number | null;
  status: AstrologerStatus;
  specialty?: string;
  experienceYears?: number;
  city?: string;
  languages?: string[];
  rejectionReason?: string | null;
}

export type AstrologerFilter =
  | "All"
  | AstrologerStatus;

export type AstrologerStatusCounts = Record<AstrologerFilter, number>;
