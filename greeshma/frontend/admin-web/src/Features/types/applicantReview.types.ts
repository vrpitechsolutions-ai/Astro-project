export type ApplicantStatus = 'Pending' | 'Approved' | 'Rejected' | 'Info requested'

export type DocumentDecision = 'verified' | 'rejected'

export type DocumentIconTone = 'teal' | 'gold'

export interface ApplicantDocument {
  id: string
  title: string
  fileName: string
  fileSize: string
  icon: string
  iconTone: DocumentIconTone
  decision: DocumentDecision | null
}

export interface Applicant {
  id: string
  name: string
  initials: string
  role: string
  speciality: string
  status: ApplicantStatus
  experienceYears: number
  languages: string[]
  city: string
  documents: ApplicantDocument[]
  assignedTierId: string | null
  infoRequestMessage?: string
}

export interface TierOption {
  id: string
  label: string
  /** Rupees per minute. */
  ratePerMin: number
  isDefault?: boolean
}

export type ReviewStepKey = 'profile' | 'documents' | 'level' | 'approve'
export type ReviewStepStatus = 'done' | 'current' | 'todo'

export interface ReviewStep {
  key: ReviewStepKey
  label: string
  status: ReviewStepStatus
}

export interface ApprovePayload {
  tierId: string
  ratePerMin?: number
  documentDecisions: Record<string, DocumentDecision>
}
