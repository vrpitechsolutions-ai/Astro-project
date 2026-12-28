import { useEffect, useId, useState, type FormEvent } from 'react'
import { Button } from '../Button'

export interface DecisionActionsProps {
  onApprove: () => void
  onReject: (reason: string) => void
  onRequestInfo: (message: string) => Promise<boolean> | boolean
  applicantName?: string
  isSubmitting?: boolean
  disabled?: boolean
  errorMessage?: string | null
  successMessage?: string | null
}

const QUICK_PROMPTS = [
  'Please re-upload a clearer copy of your government ID.',
  'Please share a valid astrology certificate.',
  'Please provide more details about your experience.',
]

export function DecisionActions({
  onApprove,
  onReject,
  onRequestInfo,
  applicantName,
  isSubmitting = false,
  disabled = false,
  errorMessage,
  successMessage,
}: DecisionActionsProps) {
  const [isReasonOpen, setIsReasonOpen] = useState(false)
  const [reason, setReason] = useState('')
  const [isInfoModalOpen, setIsInfoModalOpen] = useState(false)
  const [infoMessage, setInfoMessage] = useState('')
  const [infoValidationError, setInfoValidationError] = useState<string | null>(null)
  const reasonId = useId()
  const infoMessageId = useId()
  const infoModalTitleId = useId()

  useEffect(() => {
    if (!isInfoModalOpen) return

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isSubmitting) {
        setIsInfoModalOpen(false)
        setInfoValidationError(null)
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isInfoModalOpen, isSubmitting])

  function handleRejectSubmit(event: FormEvent) {
    event.preventDefault()
    onReject(reason)
  }

  function openInfoModal() {
    if (disabled) return
    setInfoValidationError(null)
    setIsInfoModalOpen(true)
  }

  function closeInfoModal() {
    if (isSubmitting) return
    setIsInfoModalOpen(false)
    setInfoValidationError(null)
  }

  async function handleInfoSubmit(event: FormEvent) {
    event.preventDefault()
    if (isSubmitting || disabled) return

    const trimmed = infoMessage.trim()
    if (!trimmed) {
      setInfoValidationError('Please enter a message to send to the applicant.')
      return
    }

    setInfoValidationError(null)
    const sent = await onRequestInfo(trimmed)
    if (sent) {
      setInfoMessage('')
      setIsInfoModalOpen(false)
    }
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

      <Button variant="text" onClick={openInfoModal} disabled={disabled}>
        Request more info
      </Button>

      {isInfoModalOpen && (
        <div
          className="ar-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby={infoModalTitleId}
          onClick={closeInfoModal}
        >
          <form
            className="ar-modal"
            onClick={(event) => event.stopPropagation()}
            onSubmit={handleInfoSubmit}
          >
            <div className="ar-modal__header">
              <h2 id={infoModalTitleId} className="ar-modal__title">
                Request more info
              </h2>
              <button
                type="button"
                className="ar-modal__close"
                aria-label="Close dialog"
                disabled={isSubmitting}
                onClick={closeInfoModal}
              >
                ×
              </button>
            </div>

            <p className="ar-modal__subtitle">
              Ask {applicantName ?? 'the applicant'} for the missing details or documents and send them a message.
            </p>

            <div className="ar-modal__chips" role="group" aria-label="Quick message templates">
              {QUICK_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  className="ar-modal__chip"
                  disabled={isSubmitting}
                  onClick={() => {
                    setInfoMessage(prompt)
                    if (infoValidationError) setInfoValidationError(null)
                  }}
                >
                  {prompt}
                </button>
              ))}
            </div>

            <div className="ar-modal__field">
              <label className="ar-modal__label" htmlFor={infoMessageId}>
                Message to applicant
              </label>
              <textarea
                id={infoMessageId}
                className="ar-modal__textarea"
                rows={4}
                placeholder="Write the questions or documents you need from this applicant..."
                value={infoMessage}
                disabled={isSubmitting}
                onChange={(event) => {
                  setInfoMessage(event.target.value)
                  if (infoValidationError) setInfoValidationError(null)
                }}
                autoFocus
              />
            </div>

            {(infoValidationError || errorMessage) && (
              <p className="ar-modal__error" role="alert">
                {infoValidationError ?? errorMessage}
              </p>
            )}

            <div className="ar-modal__actions">
              <Button
                variant="secondary"
                size="doc"
                disabled={isSubmitting}
                onClick={closeInfoModal}
              >
                Cancel
              </Button>
              <Button
                variant="primary"
                size="doc"
                type="submit"
                disabled={isSubmitting}
              >
                {isSubmitting ? 'Sending...' : 'Send message'}
              </Button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}
