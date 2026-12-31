import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  approveApplicant,
  fetchApplicant,
  fetchTiers,
  rejectApplicant,
  requestMoreInfo,
} from '../api/applicantReview.api'
import type { Applicant, DocumentDecision, TierOption } from '../types/applicantReview.types'
import { errorMessage, formatRatePerMin } from '../utils/format'
import { buildReviewSteps } from '../utils/reviewSteps'

/** State and rules of the Applicant review screen. Components only display what it returns. */
export function useApplicantReview(applicantId: string) {
  const [applicant, setApplicant] = useState<Applicant | null>(null)
  const [tiers, setTiers] = useState<TierOption[]>([])
  const [selectedTierId, setSelectedTierId] = useState<string | null>(null)
  const [ratePerMin, setRatePerMin] = useState<number | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)
  const [reloadCount, setReloadCount] = useState(0)

  // Avoids updating state after the page is closed mid-request.
  const isMounted = useRef(true)
  useEffect(() => {
    isMounted.current = true
    return () => {
      isMounted.current = false
    }
  }, [])

  useEffect(() => {
    let ignore = false
    setIsLoading(true)
    setLoadError(null)

    Promise.all([fetchApplicant(applicantId), fetchTiers()])
      .then(([loadedApplicant, loadedTiers]) => {
        if (ignore) return
        setApplicant(loadedApplicant)
        setTiers(loadedTiers)
        const defaultTier =
          loadedTiers.find((tier) => tier.isDefault || tier.id.toUpperCase() === 'ASSOCIATE') ??
          loadedTiers[0]
        const matchedAssigned = loadedApplicant.assignedTierId
          ? loadedTiers.find(
              (tier) => tier.id.toUpperCase() === loadedApplicant.assignedTierId?.toUpperCase(),
            )?.id
          : undefined
        const resolvedTierId = matchedAssigned ?? defaultTier?.id ?? null
        setSelectedTierId(resolvedTierId)
        const resolvedTier = loadedTiers.find((tier) => tier.id === resolvedTierId) ?? null
        setRatePerMin(resolvedTier ? resolvedTier.ratePerMin : null)
      })
      .catch((error: unknown) => {
        if (!ignore) setLoadError(errorMessage(error))
      })
      .finally(() => {
        if (!ignore) setIsLoading(false)
      })

    return () => {
      ignore = true
    }
  }, [applicantId, reloadCount])

  const isDecided = applicant !== null && applicant.status !== 'Pending'
  const selectedTier = tiers.find((tier) => tier.id === selectedTierId) ?? null

  const steps = useMemo(
    () =>
      applicant
        ? buildReviewSteps({ documents: applicant.documents, selectedTierId, status: applicant.status })
        : [],
    [applicant, selectedTierId],
  )

  const retry = useCallback(() => setReloadCount((count) => count + 1), [])

  const setDocumentDecision = useCallback(
    (documentId: string, decision: DocumentDecision) => {
      if (isDecided || isSubmitting) return
      setActionError(null)
      setApplicant((current) =>
        current
          ? {
              ...current,
              documents: current.documents.map((document) =>
                document.id === documentId ? { ...document, decision } : document,
              ),
            }
          : current,
      )
    },
    [isDecided, isSubmitting],
  )

  const selectTier = useCallback(
    (tierId: string) => {
      if (isDecided || isSubmitting) return
      setActionError(null)
      setSelectedTierId(tierId)
      const nextTier = tiers.find((tier) => tier.id === tierId) ?? null
      setRatePerMin(nextTier ? nextTier.ratePerMin : null)
    },
    [isDecided, isSubmitting, tiers],
  )

  async function submitDecision(
    request: () => Promise<Applicant>,
    buildMessage: (updated: Applicant) => string,
  ): Promise<boolean> {
    setIsSubmitting(true)
    setActionError(null)
    setSuccessMessage(null)
    try {
      const updated = await request()
      if (!isMounted.current) return false
      setApplicant(updated)
      setSuccessMessage(buildMessage(updated))
      return true
    } catch (error) {
      if (isMounted.current) setActionError(errorMessage(error))
      return false
    } finally {
      if (isMounted.current) setIsSubmitting(false)
    }
  }

  function approve() {
    if (!applicant || isDecided || isSubmitting) return
    const { documents } = applicant

    if (documents.some((document) => document.decision === null)) {
      setActionError('Mark every document as Verified or Reject before approving.')
      return
    }
    if (documents.some((document) => document.decision === 'rejected')) {
      setActionError('A document is rejected, so the applicant can’t be approved. Use Reject with reason or Request more info.')
      return
    }
    if (!selectedTier) {
      setActionError('Choose a level before approving.')
      return
    }

    const tier = selectedTier
    const documentDecisions = Object.fromEntries(
      documents.map((document) => [document.id, document.decision as DocumentDecision]),
    )
    const effectiveRate = ratePerMin ?? tier.ratePerMin
    void submitDecision(
      () => approveApplicant(applicant.id, { tierId: tier.id, ratePerMin: effectiveRate, documentDecisions }),
      (updated) => `${updated.name} is approved as ${tier.label} (${formatRatePerMin(effectiveRate)}).`,
    )
  }

  function reject(reason: string) {
    if (!applicant || isDecided || isSubmitting) return
    if (!reason.trim()) {
      setActionError('Enter a reason before rejecting.')
      return
    }
    void submitDecision(
      () => rejectApplicant(applicant.id, reason.trim()),
      (updated) => `${updated.name}’s application was rejected.`,
    )
  }

  async function askForMoreInfo(message: string): Promise<boolean> {
    if (!applicant || isDecided || isSubmitting) return false
    const trimmed = message.trim()
    if (!trimmed) {
      setActionError('Enter a message before sending the request.')
      return false
    }
    return submitDecision(
      () => requestMoreInfo(applicant.id, trimmed),
      (updated) => `Message sent to ${updated.name}: "${updated.infoRequestMessage ?? trimmed}"`,
    )
  }

  return {
    applicant,
    tiers,
    selectedTier,
    ratePerMin,
    setRatePerMin,
    steps,
    isLoading,
    loadError,
    isSubmitting,
    isDecided,
    actionError,
    successMessage,
    retry,
    setDocumentDecision,
    selectTier,
    approve,
    reject,
    askForMoreInfo,
  }
}
