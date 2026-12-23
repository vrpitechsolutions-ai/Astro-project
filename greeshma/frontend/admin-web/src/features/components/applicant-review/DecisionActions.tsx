import { useId, useState, type FormEvent } from 'react'
import { Button } from '../Button'

export interface DecisionActionsProps {
  onApprove: () => void
  onReject: (reason: string) => void
  onRequestInfo: () => void
  disabled?: boolean
  errorMessage?: string | null
  successMessage?: string | null
}

export function DecisionActions({
  onApprove,
  onReject,
  onRequestInfo,
  disabled = false,
  errorMessage,
  successMessage,
}: DecisionActionsProps) {
  const [isReasonOpen, setIsReasonOpen] = useState(false)
  const [reason, setReason] = useState('')
  const reasonId = useId()

  function handleRejectSubmit(event: FormEvent) {
    event.preventDefault()
    onReject(reason)
  }

  return (
    <div className="ar-decision">
      {errorMessage && (
        <p className="ar-decision__message ar-decision__message--error" role="alert">
          {errorMessage}
        </p>
      )}
      {successMessage && (
        <p className="ar-decision__message ar-decision__message--success" role="status">
          {successMessage}
        </p>
      )}

      <Button variant="primary" onClick={onApprove} disabled={disabled}>
        Approve &amp; activate
      </Button>

      {isReasonOpen && !disabled ? (
        <form className="ar-decision__reason" onSubmit={handleRejectSubmit}>
          <label className="ar-decision__reason-label" htmlFor={reasonId}>
            Reason for rejection
          </label>
          <textarea
            id={reasonId}
            className="ar-decision__reason-input"
            rows={3}
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            autoFocus
          />
          <div className="ar-decision__reason-actions">
            <Button variant="secondary" size="doc" onClick={() => setIsReasonOpen(false)}>
              Cancel
            </Button>
            <Button variant="danger-outline" size="doc" type="submit">
              Confirm reject
            </Button>
          </div>
        </form>
      ) : (
        <Button variant="danger-outline" size="tall" onClick={() => setIsReasonOpen(true)} disabled={disabled}>
          Reject with reason
        </Button>
      )}

      <Button variant="text" onClick={onRequestInfo} disabled={disabled}>
        Request more info
      </Button>
    </div>
  )
}
