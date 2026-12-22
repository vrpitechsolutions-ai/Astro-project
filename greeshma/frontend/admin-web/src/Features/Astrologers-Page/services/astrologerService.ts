import { mockAstrologers } from "../data/mockAstrologers";
import type { Astrologer } from "../types/astrologer";

export async function getAstrologers(): Promise<Astrologer[]> {
  return mockAstrologers.map((astrologer) => ({
    ...astrologer,
  }));
}