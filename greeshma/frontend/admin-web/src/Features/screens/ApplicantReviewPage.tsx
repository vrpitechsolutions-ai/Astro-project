import '../../styles/applicantReview.tokens.css'
import '../../styles/applicantReview.css'
import type { CSSProperties, ReactNode } from 'react'
import { ApplicantProfileCard } from '../components/applicant-review/ApplicantProfileCard'
import { Button } from '../components/Button'
import { DecisionActions } from '../components/applicant-review/DecisionActions'
import { PageHeader } from '../components/applicant-review/PageHeader'
import { ReviewSteps } from '../components/applicant-review/ReviewSteps'
import { TierPayoutCard } from '../components/applicant-review/TierPayoutCard'
import { UploadedDocuments } from '../components/applicant-review/UploadedDocuments'
import { useApplicantReview } from '../hooks/useApplicantReview'

export interface ApplicantReviewPageProps {
  applicantId: string
  /** Left space for a sidebar on desktop (px). Use 0 if the team's layout already has a sidebar. */
  sidebarWidth?: number
  sidebar?: ReactNode
  /** Called by the back arrow. Without it, the arrow opens /admin/astrologers. */
  onBack?: () => void
  /** TODO: pass the real logout (clear token, go to login). Default just opens LOGIN_PATH. */
  onLogout?: () => void
}

// TODO: update when the admin login page URL is decided.
const LOGIN_PATH = '/login'

function goToLogin() {
  window.location.assign(LOGIN_PATH)
}

/** Admin screen to review a new astrologer applicant and approve, reject or ask for more info. */
export function ApplicantReviewPage({
  applicantId,
  sidebarWidth = 220,
  sidebar,
  onBack,
  onLogout = goToLogin,
}: ApplicantReviewPageProps) {
  const review = useApplicantReview(applicantId)
  const { applicant, isLoading, loadError } = review
  const isLocked = review.isSubmitting || review.isDecided
  const hasSidebarSpace = sidebarWidth > 0

  const rootStyle = { '--ar-sidebar-width': `${Math.max(0, sidebarWidth)}px` } as CSSProperties

  return (
    <div className={`applicant-review${hasSidebarSpace ? ' applicant-review--with-sidebar' : ''}`} style={rootStyle}>
      {hasSidebarSpace && <div className="ar-sidebar-slot">{sidebar}</div>}

      <div className="ar-page">
        <PageHeader
          title="Applicant review"
          backHref="/admin/astrologers"
          backLabel="Back to astrologers"
          onBack={onBack}
          onLogout={onLogout}
        />

        <main className="ar-page__main" aria-busy={isLoading}>
          {isLoading && (
            <p className="ar-page__status" role="status">
              Loading applicant…
            </p>
          )}

          {!isLoading && loadError && (
            <div className="ar-page__status ar-page__status--error" role="alert">
              <p>Couldn’t load this applicant. {loadError}</p>
              <div className="ar-page__retry">
                <Button variant="secondary" onClick={review.retry}>
                  Try again
                </Button>
              </div>
            </div>
          )}

          {!isLoading && !loadError && applicant && (
            <>
              <ReviewSteps steps={review.steps} />

              <div className="ar-page__grid">
                <div className="ar-page__column">
                  <ApplicantProfileCard applicant={applicant} />
                  <UploadedDocuments
                    documents={applicant.documents}
                    onDecide={review.setDocumentDecision}
                    disabled={isLocked}
                  />
                </div>

                <aside className="ar-page__column ar-page__column--side" aria-label="Level and decision">
                  <TierPayoutCard
                    tiers={review.tiers}
                    selectedTier={review.selectedTier}
                    ratePerMin={review.ratePerMin}
                    onSelectTier={review.selectTier}
                    onChangeRate={review.setRatePerMin}
                    disabled={isLocked}
                  />
                  <DecisionActions
                    onApprove={review.approve}
                    onReject={review.reject}
                    onRequestInfo={review.askForMoreInfo}
                    applicantName={applicant.name}
                    isSubmitting={review.isSubmitting}
                    disabled={isLocked}
                    errorMessage={review.actionError}
                    successMessage={review.successMessage}
                  />
                </aside>
              </div>
            </>
          )}
        </main>
      </div>
    </div>
  )
}
