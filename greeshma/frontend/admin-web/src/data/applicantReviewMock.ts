import type { Applicant, TierOption } from '../features/types/applicantReview.types'

// TODO: delete this mock data once the API calls the real backend.

export const applicantsTable: Record<string, Applicant> = {
  'APP-1024': {
    id: 'APP-1024',
    name: 'Aarav Joshi',
    initials: 'AJ',
    role: 'New Applicant',
    speciality: 'Vedic Astrology',
    status: 'Pending',
    experienceYears: 4,
    languages: ['HI', 'EN'],
    city: 'Bengaluru',
    assignedTierId: null,
    documents: [
      {
        id: 'DOC-1',
        title: 'Government ID (PAN)',
        fileName: 'pan_aarav_joshi.pdf',
        fileSize: '1.2 MB',
        icon: 'badge',
        iconTone: 'teal',
        decision: null,
      },
      {
        id: 'DOC-2',
        title: 'Jyotish Acharya Certificate',
        fileName: 'cert_bvb_2022.jpg',
        fileSize: '840 KB',
        icon: 'workspace_premium',
        iconTone: 'gold',
        decision: null,
      },
    ],
  },
}

// Same rates as the backend: ASSOCIATE 4, SENIOR 5, EXPERT 6.
export const tiersTable: TierOption[] = [
  { id: 'associate', label: 'Associate', ratePerMin: 4, isDefault: true },
  { id: 'senior', label: 'Senior', ratePerMin: 5 },
  { id: 'expert', label: 'Expert', ratePerMin: 6 },
]
