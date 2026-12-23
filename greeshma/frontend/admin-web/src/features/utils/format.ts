import type { ApplicantStatus } from '../types/applicantReview.types'

export function formatRatePerMin(rupees: number): string {
  return `₹${rupees.toFixed(2)}/min`
}

export function formatExperience(years: number): string {
  return `${years} ${years === 1 ? 'year' : 'years'}`
}

export function formatLanguages(languages: string[]): string {
  return languages.join(', ')
}

export type StatusTone = 'pending' | 'approved' | 'rejected'

export function statusTone(status: ApplicantStatus): StatusTone {
  if (status === 'Approved') return 'approved'
  if (status === 'Rejected') return 'rejected'
  return 'pending'
}

export function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Something went wrong. Please try again.'
}
