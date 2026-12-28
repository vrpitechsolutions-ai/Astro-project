import type { Applicant } from '../../types/applicantReview.types'
import { formatExperience, formatLanguages, statusTone } from '../../utils/format'
import { Card } from '../Card'
import { Chip } from '../Chip'

export interface ApplicantProfileCardProps {
  applicant: Applicant
}

export function ApplicantProfileCard({ applicant }: ApplicantProfileCardProps) {
  const facts = [
    { label: 'Experience', value: formatExperience(applicant.experienceYears) },
    { label: 'Languages', value: formatLanguages(applicant.languages) },
    { label: 'City', value: applicant.city },
  ]

  return (
    <Card as="section" className="ar-profile">
      <div className="ar-profile__top">
        <span className="ar-profile__avatar" aria-hidden="true">
          {applicant.initials}
        </span>
        <h2 className="ar-profile__name">{applicant.name}</h2>
        <span className="ar-profile__status">
          <Chip tone={statusTone(applicant.status)}>{applicant.status}</Chip>
        </span>
        <p className="ar-profile__role">
          {applicant.role} · {applicant.speciality}
        </p>
      </div>

      <dl className="ar-profile__facts">
        {facts.map((fact) => (
          <div key={fact.label} className="ar-profile__fact">
            <dt className="ar-profile__fact-label">{fact.label}</dt>
            <dd className="ar-profile__fact-value">{fact.value}</dd>
          </div>
        ))}
      </dl>

      {applicant.infoRequestMessage && (
        <div className="ar-profile__info-note" role="status">
          <span className="ar-profile__info-note-label">Requested info message sent:</span>
          <p className="ar-profile__info-note-text">{applicant.infoRequestMessage}</p>
        </div>
      )}
    </Card>
  )
}
