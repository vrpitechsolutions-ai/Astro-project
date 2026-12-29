import type { Applicant, ApprovePayload, TierOption } from '../types/applicantReview.types'
import {
  getAdminAuthHeaders,
  parseBackendResponse,
} from '../../auth/adminAuth'
import type { Astrologer } from '../Astrologers-Page/types/astrologer'

function buildInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
  if (parts.length === 0) return 'NA'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}

export function getApplicantIdForAstrologer(astrologerId: number): string {
  return `APP-${1024 + astrologerId}`
}

export function ensureApplicantForAstrologer(astrologer: Astrologer): string {
  return astrologer.backendId ?? astrologer.applicantId ?? getApplicantIdForAstrologer(astrologer.id)
}

export async function fetchApplicant(applicantId: string): Promise<Applicant> {
  const response = await fetch(`/api/admin/astrologers/${applicantId}`, {
    headers: getAdminAuthHeaders(),
    credentials: 'include',
  })
  const raw = await parseBackendResponse<Record<string, unknown>>(response)
  const documents = Array.isArray(raw.documents)
    ? raw.documents.map((document: Record<string, unknown>) => ({
        id: String(document.id ?? ''),
        title: String(document.type ?? 'Document'),
        fileName: String(document.url ?? '').split('/').pop() || 'document',
        fileSize: '—',
        icon: 'badge',
        iconTone: 'teal' as const,
        decision:
          String(document.status ?? '').toUpperCase() === 'APPROVED'
            ? 'verified' as const
            : String(document.status ?? '').toUpperCase() === 'REJECTED'
              ? 'rejected' as const
              : null,
      }))
    : []
  const name = String(raw.name ?? 'Unknown applicant')
  const status = String(raw.status ?? 'PENDING').toUpperCase()
  return {
    id: applicantId,
    name,
    initials: buildInitials(name),
    role: String(raw.level ?? 'ASSOCIATE'),
    speciality: Array.isArray(raw.specialities)
      ? raw.specialities.map(String).join(', ')
      : 'Vedic Astrology',
    status:
      status === 'ACTIVE'
        ? 'Approved'
        : status === 'REJECTED'
          ? 'Rejected'
          : status === 'PENDING'
            ? 'Pending'
            : 'Pending',
    experienceYears: Number(raw.experienceYears ?? 0),
    languages: Array.isArray(raw.languages) ? raw.languages.map(String) : [],
    city: String(raw.city ?? '—'),
    documents,
    assignedTierId: String(raw.level ?? 'ASSOCIATE').toLowerCase(),
  }
}

export async function fetchTiers(): Promise<TierOption[]> {
  const response = await fetch('/api/admin/levels', {
    headers: getAdminAuthHeaders(),
    credentials: 'include',
  })
  const raw = await parseBackendResponse<Record<string, unknown>>(response)
  const levels = Array.isArray(raw.levels) ? raw.levels : []
  return levels.map((level: Record<string, unknown>) => ({
    id: String(level.code ?? '').toLowerCase(),
    label: String(level.code ?? 'ASSOCIATE'),
    ratePerMin: Number(level.payoutPerMin ?? 0),
  }))
}

export async function approveApplicant(applicantId: string, payload: ApprovePayload): Promise<Applicant> {
  const level = payload.tierId.toUpperCase()
  let headers = getAdminAuthHeaders()
  headers.set('Content-Type', 'application/json')
  await parseBackendResponse(await fetch(`/api/admin/astrologers/${applicantId}/config`, {
    method: 'PATCH',
    headers,
    credentials: 'include',
    body: JSON.stringify({ level }),
  }))
  headers = getAdminAuthHeaders()
  headers.set('Content-Type', 'application/json')
  await parseBackendResponse(await fetch(`/api/admin/astrologers/${applicantId}/status`, {
    method: 'PATCH',
    headers,
    credentials: 'include',
    body: JSON.stringify({ status: 'ACTIVE' }),
  }))
  await Promise.all(
    Object.entries(payload.documentDecisions).map(async ([docId, decision]) => {
      const documentHeaders = getAdminAuthHeaders()
      documentHeaders.set('Content-Type', 'application/json')
      await parseBackendResponse(await fetch(`/api/admin/astrologers/documents/${docId}`, {
        method: 'PATCH',
        headers: documentHeaders,
        credentials: 'include',
        body: JSON.stringify({
          status: decision === 'verified' ? 'APPROVED' : 'REJECTED',
        }),
      }))
    }),
  )
  return fetchApplicant(applicantId)
}

export async function rejectApplicant(applicantId: string, reason: string): Promise<Applicant> {
  const trimmedReason = reason.trim()
  if (!trimmedReason) throw new Error('A reason is required to reject.')
  const headers = getAdminAuthHeaders()
  headers.set('Content-Type', 'application/json')
  await parseBackendResponse(await fetch(`/api/admin/astrologers/${applicantId}/status`, {
    method: 'PATCH',
    headers,
    credentials: 'include',
    body: JSON.stringify({ status: 'REJECTED', note: trimmedReason }),
  }))
  return fetchApplicant(applicantId)
}

export async function requestMoreInfo(applicantId: string, message: string): Promise<Applicant> {
  const trimmed = message.trim()
  if (!trimmed) throw new Error('Enter a message describing the information needed.')
  const headers = getAdminAuthHeaders()
  headers.set('Content-Type', 'application/json')
  await parseBackendResponse(await fetch(`/api/admin/users/${applicantId}/request-info`, {
    method: 'POST',
    headers,
    credentials: 'include',
    body: JSON.stringify({ message: trimmed }),
  }))
  return fetchApplicant(applicantId)
}
