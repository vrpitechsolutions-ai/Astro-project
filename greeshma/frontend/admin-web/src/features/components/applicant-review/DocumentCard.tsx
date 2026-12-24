import type { ApplicantDocument, DocumentDecision } from '../../types/applicantReview.types'
import { Button } from '../Button'
import { Card } from '../Card'
import { Icon } from '../Icon'

export interface DocumentCardProps {
  document: ApplicantDocument
  onDecide: (documentId: string, decision: DocumentDecision) => void
  disabled?: boolean
}

export function DocumentCard({ document, onDecide, disabled = false }: DocumentCardProps) {
  const { id, title, fileName, fileSize, icon, iconTone, decision } = document

  return (
    <Card as="article" variant="inset" className="ar-doc">
      <div className="ar-doc__info">
        <span className={`ar-doc__tile ar-doc__tile--${iconTone}`}>
          <Icon name={icon} bold />
        </span>
        <div className="ar-doc__text">
          <h3 className="ar-doc__title">{title}</h3>
          <p className="ar-doc__file">
            {fileName} · {fileSize}
          </p>
        </div>
      </div>

      <div className="ar-doc__actions" role="group" aria-label={`Decision for ${title}`}>
        <Button
          variant="success-tonal"
          size="doc"
          icon="check_circle"
          pressed={decision === 'verified'}
          disabled={disabled}
          onClick={() => onDecide(id, 'verified')}
        >
          {decision === 'verified' ? 'Verified' : 'Verify'}
        </Button>
        <Button
          variant="danger-outline"
          size="doc"
          icon="cancel"
          pressed={decision === 'rejected'}
          disabled={disabled}
          onClick={() => onDecide(id, 'rejected')}
        >
          {decision === 'rejected' ? 'Rejected' : 'Reject'}
        </Button>
      </div>
    </Card>
  )
}
