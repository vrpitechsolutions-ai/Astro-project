import type {
  ApplicantDocument,
  ApplicantStatus,
  ReviewStep,
  ReviewStepKey,
} from '../types/applicantReview.types'

const STEP_LABELS: { key: ReviewStepKey; label: string }[] = [
  { key: 'profile', label: 'Profile' },
  { key: 'documents', label: 'Documents' },
  { key: 'level', label: 'Level' },
  { key: 'approve', label: 'Approve' },
]

interface StepInput {
  documents: ApplicantDocument[]
  selectedTierId: string | null
  status: ApplicantStatus
}

// Profile: always done. Documents: all decided. Level: tier chosen. Approve: approved.
// The first step not done is "current".
export function buildReviewSteps({ documents, selectedTierId, status }: StepInput): ReviewStep[] {
  const documentsDone = documents.length > 0 && documents.every((document) => document.decision !== null)
  const levelDone = documentsDone && selectedTierId !== null
  const approveDone = status === 'Approved'
  const done = [true, documentsDone, levelDone, approveDone]
  const currentIndex = done.indexOf(false)

  return STEP_LABELS.map((step, index) => ({
    ...step,
    status: done[index] ? 'done' : index === currentIndex ? 'current' : 'todo',
  }))
}
