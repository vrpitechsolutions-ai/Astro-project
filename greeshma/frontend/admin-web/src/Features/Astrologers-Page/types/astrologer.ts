export type AstrologerStatus =
  | "Active"
  | "Pending verification"
  | "Suspended";

export interface Astrologer {
  id: number;
  name: string;
  role: string;
  priority: number | null;
  calls: number;
  averageDuration: number | null;
  rating: number | null;
  status: AstrologerStatus;
}

export type AstrologerFilter =
  | "All"
  | AstrologerStatus;