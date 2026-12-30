import { useId } from 'react'
import type { TierOption } from '../../types/applicantReview.types'
import { Card } from '../Card'
import { Icon } from '../Icon'

export interface TierPayoutCardProps {
  tiers: TierOption[]
  selectedTier: TierOption | null
  ratePerMin: number | null
  onSelectTier: (tierId: string) => void
  onChangeRate: (rate: number) => void
  disabled?: boolean
}

export function TierPayoutCard({
  tiers,
  selectedTier,
  ratePerMin,
  onSelectTier,
  onChangeRate,
  disabled = false,
}: TierPayoutCardProps) {
  const selectId = useId()
  const rateInputId = useId()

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
        <label className="ar-tier__preview-label" htmlFor={rateInputId}>
          Payout slab (₹ / min)
        </label>
        <input
          id={rateInputId}
          type="number"
          min={1}
          step={1}
          className="ar-tier__rate-input"
          value={ratePerMin ?? ''}
          disabled={disabled || !selectedTier}
          onChange={(event) => {
            const parsed = Number(event.target.value)
            if (Number.isFinite(parsed) && parsed >= 0) {
              onChangeRate(parsed)
            }
          }}
        />
      </div>
    </Card>
  )
}
