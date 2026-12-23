import { useId } from 'react'
import type { TierOption } from '../../types/applicantReview.types'
import { formatRatePerMin } from '../../utils/format'
import { Card } from '../Card'
import { Icon } from '../Icon'

export interface TierPayoutCardProps {
  tiers: TierOption[]
  selectedTier: TierOption | null
  onSelectTier: (tierId: string) => void
  disabled?: boolean
}

export function TierPayoutCard({ tiers, selectedTier, onSelectTier, disabled = false }: TierPayoutCardProps) {
  const selectId = useId()

  return (
    <Card as="section" title="Tier & payout slab">
      <div className="ar-tier__field">
        <label className="ar-tier__label" htmlFor={selectId}>
          Assigned level
        </label>
        <div className="ar-tier__select-wrap">
          <select
            id={selectId}
            className="ar-tier__select"
            value={selectedTier?.id ?? ''}
            onChange={(event) => onSelectTier(event.target.value)}
            disabled={disabled || tiers.length === 0}
          >
            {tiers.map((tier) => (
              <option key={tier.id} value={tier.id}>
                {tier.label}
              </option>
            ))}
          </select>
          <Icon name="expand_more" className="ar-tier__chevron" />
        </div>
      </div>

      <div className="ar-tier__preview">
        <span className="ar-tier__preview-label">Payout slab preview</span>
        <output className="ar-tier__preview-value" htmlFor={selectId} aria-live="polite">
          {selectedTier ? formatRatePerMin(selectedTier.ratePerMin) : '—'}
        </output>
      </div>
    </Card>
  )
}
