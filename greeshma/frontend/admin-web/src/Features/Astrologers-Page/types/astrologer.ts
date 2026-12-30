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
  backendId?: string;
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
  applicantId?: string;
}

export interface NewAstrologerInput {
  mobile: string;
  email?: string;
  name: string;
  specialities: string[];
  experienceYears: number;
  languages: string[];
}

export interface CreatedAstrologerResult {
  astrologer: Astrologer;
  applicantId: string;
}

export type AstrologerFilter =
  | "All"
  | "Active"
  | "Pending"
  | "Suspended"
  | "Rejected"
  | "Inactive";

export type AstrologerStatusCounts = Record<AstrologerFilter, number>;
