import type {
  Applicant,
  ApplicantDocument,
  ApplicantStatus,
  ApprovePayload,
  TierOption,
} from '../types/applicantReview.types'
import { getAdminToken } from '../../auth/adminAuth'

const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '')

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getAdminToken()
  const res = await fetch(`${API_BASE}/api${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }))
    throw new Error(err.error || err.message || `Request failed (${res.status})`)
  }
  return res.json() as Promise<T>
}

function mapStatus(rawStatus: unknown): ApplicantStatus {
  const s = String(rawStatus || 'PENDING').toUpperCase()
  if (s === 'ACTIVE' || s === 'APPROVED') return 'Approved'
  if (s === 'REJECTED') return 'Rejected'
  if (s === 'INFO_REQUESTED') return 'Info requested'
  return 'Pending'
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return 'AS'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

function normalizeApplicant(raw: Record<string, unknown>): Applicant {
  const name = String(raw.name || 'Unknown')
  const rawDocs = Array.isArray(raw.documents) ? (raw.documents as Array<Record<string, unknown>>) : []
  const documents: ApplicantDocument[] = rawDocs.map((doc, idx) => {
    const docStatus = String(doc.status || 'PENDING').toUpperCase()
    const urlStr = String(doc.url || '')
    const fileName = urlStr ? urlStr.split('/').pop() || 'document.pdf' : 'document.pdf'
    return {
      id: String(doc.id ?? `doc-${idx}`),
      title: String(doc.type || 'DOCUMENT').replace(/_/g, ' '),
      fileName,
      fileSize: 'PDF',
      icon: 'file',
      iconTone: idx % 2 === 0 ? 'teal' : 'gold',
      decision: docStatus === 'APPROVED' ? 'verified' : docStatus === 'REJECTED' ? 'rejected' : null,
    }
  })

  return {
    id: String(raw.id ?? ''),
    name,
    initials: getInitials(name),
    role: String(raw.level || 'ASSOCIATE'),
    speciality:
      Array.isArray(raw.specialities) && raw.specialities.length > 0
        ? raw.specialities.map(String).join(', ')
        : 'General Astrology',
    status: mapStatus(raw.status),
    experienceYears: Number(raw.experienceYears ?? 0),
    languages: Array.isArray(raw.languages) ? raw.languages.map(String) : [],
    city: String(raw.city || '—'),
    documents,
    assignedTierId: raw.level ? String(raw.level) : null,
  }
}

export async function fetchApplicant(applicantId: string): Promise<Applicant> {
  const raw = await request<Record<string, unknown>>(`/admin/astrologers/${encodeURIComponent(applicantId)}`)
  return normalizeApplicant(raw)
}

export function ensureApplicantForAstrologer(astrologer: {
  id: string | number
  backendId?: string
  applicantId?: string
}): string {
  return astrologer.backendId || astrologer.applicantId || String(astrologer.id)
}

export async function fetchTiers(): Promise<TierOption[]> {
  const raw = await request<unknown>('/admin/levels')
  const list = Array.isArray(raw)
    ? raw
    : raw && typeof raw === 'object' && Array.isArray((raw as { levels?: unknown[] }).levels)
      ? (raw as { levels: unknown[] }).levels
      : []

  return list.map((item) => {
    const t = item as Record<string, unknown>
    const id = String(t.id ?? t.level ?? 'ASSOCIATE')
    return {
      id,
      label: String(t.label ?? t.name ?? t.level ?? id),
      ratePerMin: Number(t.ratePerMin ?? t.consultationRatePerMin ?? 20),
      isDefault: Boolean(t.isDefault ?? id === 'ASSOCIATE'),
    }
  })
}

export async function approveApplicant(applicantId: string, payload: ApprovePayload): Promise<Applicant> {
  const raw = await request<Record<string, unknown>>(`/admin/astrologers/${encodeURIComponent(applicantId)}/status`, {
    method: 'PATCH',
    body: JSON.stringify({
      status: 'ACTIVE',
      level: payload.tierId,
      ...(payload.ratePerMin !== undefined ? { consultationRatePerMin: payload.ratePerMin } : {}),
      documentDecisions: payload.documentDecisions,
    }),
  })
  return normalizeApplicant(raw)
}

export async function rejectApplicant(applicantId: string, reason: string): Promise<Applicant> {
  if (!reason.trim()) return Promise.reject(new Error('A reason is required to reject.'))
  const raw = await request<Record<string, unknown>>(`/admin/astrologers/${encodeURIComponent(applicantId)}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status: 'REJECTED', reason }),
  })
  return normalizeApplicant(raw)
}

export async function requestMoreInfo(applicantId: string, message = 'Please provide additional verification details.'): Promise<Applicant> {
  const raw = await request<Record<string, unknown>>(`/admin/astrologers/${encodeURIComponent(applicantId)}/request-info`, {
    method: 'PATCH',
    body: JSON.stringify({ message }),
  })
  return normalizeApplicant(raw)
}
