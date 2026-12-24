import type { Applicant, ApprovePayload, TierOption } from '../types/applicantReview.types'
import { applicantsTable, tiersTable } from '../../data/applicantReviewMock'
import { updateStoredAstrologer } from '../Astrologers-Page/services/astrologerService'
import type { Astrologer } from '../Astrologers-Page/types/astrologer'

// All server calls for this screen. They return mock data after 600ms for now.
// TODO(backend): replace each function body with the real request named above it.

const FAKE_DELAY_MS = 600
const REGISTERED_APPLICANTS_STORAGE_KEY = 'sentinel_admin_registered_applicants'
const APPLICANT_ASTROLOGER_LINKS_KEY = 'sentinel_admin_applicant_astrologer_links'

const astrologerLinksMemory: Record<string, number> = {}

export interface RegisterApplicantInput {
  applicantId?: string
  astrologerId: number
  name: string
  role: string
  speciality: string
  experienceYears: number
  city: string
  languages: string[]
  idDocumentName: string
  certificateDocumentName: string
}

function buildInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
  if (parts.length === 0) return 'NA'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}

function resolveTierId(role: string): string | null {
  const normalized = role.trim().toLowerCase()
  const matched = tiersTable.find(
    (tier) => tier.id.toLowerCase() === normalized || tier.label.toLowerCase() === normalized,
  )
  return matched ? matched.id : null
}

function readStorageJson<T>(key: string): T | null {
  if (typeof localStorage === 'undefined') return null
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return null
    return JSON.parse(raw) as T
  } catch {
    return null
  }
}

function writeStorageJson(key: string, value: unknown): void {
  if (typeof localStorage === 'undefined') return
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Ignore storage write errors in constrained environments
  }
}

function hydrateRegisteredApplicants(): void {
  const stored = readStorageJson<Record<string, Applicant>>(REGISTERED_APPLICANTS_STORAGE_KEY)
  if (stored && typeof stored === 'object') {
    for (const [id, applicant] of Object.entries(stored)) {
      if (applicant && typeof applicant.id === 'string') {
        applicantsTable[id] = applicant
      }
    }
  }
}

function persistRegisteredApplicant(applicant: Applicant): void {
  const stored = readStorageJson<Record<string, Applicant>>(REGISTERED_APPLICANTS_STORAGE_KEY) ?? {}
  stored[applicant.id] = applicant
  writeStorageJson(REGISTERED_APPLICANTS_STORAGE_KEY, stored)
}

function getLinkedAstrologerId(applicantId: string): number | null {
  if (typeof astrologerLinksMemory[applicantId] === 'number') {
    return astrologerLinksMemory[applicantId]
  }
  const storedLinks = readStorageJson<Record<string, number>>(APPLICANT_ASTROLOGER_LINKS_KEY)
  if (storedLinks && typeof storedLinks[applicantId] === 'number') {
    astrologerLinksMemory[applicantId] = storedLinks[applicantId]
    return storedLinks[applicantId]
  }
  return null
}

function saveLinkedAstrologerId(applicantId: string, astrologerId: number): void {
  astrologerLinksMemory[applicantId] = astrologerId
  const storedLinks = readStorageJson<Record<string, number>>(APPLICANT_ASTROLOGER_LINKS_KEY) ?? {}
  storedLinks[applicantId] = astrologerId
  writeStorageJson(APPLICANT_ASTROLOGER_LINKS_KEY, storedLinks)
}

export function getApplicantIdForAstrologer(astrologerId: number): string {
  return `APP-${1024 + astrologerId}`
}

function buildDocumentSlug(name: string): string {
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
  return slug || 'applicant'
}

export function registerApplicant(input: RegisterApplicantInput): Applicant {
  const applicantId = input.applicantId?.trim() || getApplicantIdForAstrologer(input.astrologerId)
  const trimmedName = input.name.trim()
  const applicant: Applicant = {
    id: applicantId,
    name: trimmedName,
    initials: buildInitials(trimmedName),
    role: input.role.trim() ? `${input.role.trim()} Applicant` : 'New Applicant',
    speciality: input.speciality.trim(),
    status: 'Pending',
    experienceYears: input.experienceYears,
    languages: input.languages,
    city: input.city.trim(),
    assignedTierId: resolveTierId(input.role),
    documents: [
      {
        id: 'DOC-1',
        title: 'Government ID',
        fileName: input.idDocumentName.trim(),
        fileSize: '1.1 MB',
        icon: 'badge',
        iconTone: 'teal',
        decision: null,
      },
      {
        id: 'DOC-2',
        title: 'Qualification Certificate',
        fileName: input.certificateDocumentName.trim(),
        fileSize: '860 KB',
        icon: 'workspace_premium',
        iconTone: 'gold',
        decision: null,
      },
    ],
  }

  applicantsTable[applicantId] = applicant
  persistRegisteredApplicant(applicant)
  saveLinkedAstrologerId(applicantId, input.astrologerId)
  return structuredClone(applicant)
}

export function ensureApplicantForAstrologer(astrologer: Astrologer): string {
  const applicantId = astrologer.applicantId?.trim() || getApplicantIdForAstrologer(astrologer.id)
  if (!applicantsTable[applicantId]) {
    hydrateRegisteredApplicants()
  }
  if (applicantsTable[applicantId]) {
    saveLinkedAstrologerId(applicantId, astrologer.id)
    return applicantId
  }

  const slug = buildDocumentSlug(astrologer.name)
  const speciality = astrologer.specialty?.trim() || 'Vedic Astrology'
  const languages =
    astrologer.languages && astrologer.languages.length > 0
      ? astrologer.languages
      : ['HI', 'EN']

  const created = registerApplicant({
    applicantId,
    astrologerId: astrologer.id,
    name: astrologer.name,
    role: astrologer.role,
    speciality,
    experienceYears:
      typeof astrologer.experienceYears === 'number' &&
      Number.isFinite(astrologer.experienceYears)
        ? astrologer.experienceYears
        : 1,
    city: astrologer.city?.trim() || 'Bengaluru',
    languages,
    idDocumentName: `pan_${slug}.pdf`,
    certificateDocumentName: `cert_${slug}.pdf`,
  })

  return created.id
}

function respond<T>(produce: () => T): Promise<T> {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      try {
        resolve(structuredClone(produce()))
      } catch (error) {
        reject(error)
      }
    }, FAKE_DELAY_MS)
  })
}

function findApplicant(applicantId: string): Applicant {
  if (!applicantsTable[applicantId]) {
    hydrateRegisteredApplicants()
  }
  const applicant = applicantsTable[applicantId]
  if (!applicant) throw new Error(`Applicant ${applicantId} was not found.`)
  return applicant
}

// TODO(backend): GET /api/admin/astrologers/:id
export function fetchApplicant(applicantId: string): Promise<Applicant> {
  return respond(() => findApplicant(applicantId))
}

// TODO(backend): levels and rates, e.g. GET /api/admin/settings
export function fetchTiers(): Promise<TierOption[]> {
  return respond(() => tiersTable)
}

// TODO(backend): PATCH /api/admin/astrologers/:id/status { status: 'ACTIVE', level, documentDecisions }
export function approveApplicant(applicantId: string, payload: ApprovePayload): Promise<Applicant> {
  return respond(() => {
    const applicant = findApplicant(applicantId)
    const matchedTier = tiersTable.find((tier) => tier.id === payload.tierId)
    if (!matchedTier) throw new Error('Unknown level. Choose another level.')
    applicant.status = 'Approved'
    applicant.assignedTierId = payload.tierId
    applicant.documents = applicant.documents.map((document) => ({
      ...document,
      decision: payload.documentDecisions[document.id] ?? document.decision,
    }))
    if (applicantId !== 'APP-1024') {
      persistRegisteredApplicant(applicant)
    }
    const linkedAstrologerId = getLinkedAstrologerId(applicantId)
    if (linkedAstrologerId !== null && typeof localStorage !== 'undefined') {
      updateStoredAstrologer(linkedAstrologerId, {
        status: 'Active',
        role: matchedTier.label,
        priority: matchedTier.ratePerMin,
        rejectionReason: null,
      })
    }
    return applicant
  })
}

// TODO(backend): PATCH /api/admin/astrologers/:id/status { status: 'REJECTED', reason }
export function rejectApplicant(applicantId: string, reason: string): Promise<Applicant> {
  return respond(() => {
    const applicant = findApplicant(applicantId)
    const trimmedReason = reason.trim()
    if (!trimmedReason) throw new Error('A reason is required to reject.')
    applicant.status = 'Rejected'
    if (applicantId !== 'APP-1024') {
      persistRegisteredApplicant(applicant)
    }
    const linkedAstrologerId = getLinkedAstrologerId(applicantId)
    if (linkedAstrologerId !== null && typeof localStorage !== 'undefined') {
      updateStoredAstrologer(linkedAstrologerId, {
        status: 'Rejected',
        rejectionReason: trimmedReason,
      })
    }
    return applicant
  })
}

// TODO(backend): endpoint not built yet
export function requestMoreInfo(applicantId: string, message: string): Promise<Applicant> {
  return respond(() => {
    const applicant = findApplicant(applicantId)
    const trimmed = message.trim()
    if (!trimmed) throw new Error('Enter a message describing the information needed.')
    applicant.status = 'Info requested'
    applicant.infoRequestMessage = trimmed
    if (applicantId !== 'APP-1024') {
      persistRegisteredApplicant(applicant)
    }
    return applicant
  })
}
