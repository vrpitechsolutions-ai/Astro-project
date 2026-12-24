import type { Applicant, ApprovePayload, TierOption } from '../types/applicantReview.types'
import { applicantsTable, tiersTable } from '../../data/applicantReviewMock'

// All server calls for this screen. They return mock data after 600ms for now.
// TODO(backend): replace each function body with the real request named above it.

const FAKE_DELAY_MS = 600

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
    if (!tiersTable.some((tier) => tier.id === payload.tierId)) throw new Error('Unknown level. Choose another level.')
    applicant.status = 'Approved'
    applicant.assignedTierId = payload.tierId
    applicant.documents = applicant.documents.map((document) => ({
      ...document,
      decision: payload.documentDecisions[document.id] ?? document.decision,
    }))
    return applicant
  })
}

// TODO(backend): PATCH /api/admin/astrologers/:id/status { status: 'REJECTED', reason }
export function rejectApplicant(applicantId: string, reason: string): Promise<Applicant> {
  return respond(() => {
    const applicant = findApplicant(applicantId)
    if (!reason.trim()) throw new Error('A reason is required to reject.')
    applicant.status = 'Rejected'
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
    return applicant
  })
}
