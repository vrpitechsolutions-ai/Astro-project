import { Fragment } from 'react'
import type { ReviewStep } from '../../types/applicantReview.types'
import { Icon } from '../Icon'

export interface ReviewStepsProps {
  steps: ReviewStep[]
}

const STATUS_TEXT = { done: 'done', current: 'current step', todo: 'not started' } as const

export function ReviewSteps({ steps }: ReviewStepsProps) {
  return (
    <nav className="ar-steps" aria-label="Review progress">
      <ol className="ar-steps__list">
        {steps.map((step, index) => (
          <Fragment key={step.key}>
            {index > 0 && (
              <li className="ar-steps__separator" aria-hidden="true">
                -
              </li>
            )}
            <li
              className={`ar-steps__item ar-steps__item--${step.status}`}
              aria-current={step.status === 'current' ? 'step' : undefined}
            >
              <span className="ar-steps__circle" aria-hidden="true">
                {step.status === 'done' ? <Icon name="check" bold /> : index + 1}
              </span>
              <span className="ar-steps__label">{step.label}</span>
              <span className="ar-visually-hidden">, {STATUS_TEXT[step.status]}</span>
            </li>
          </Fragment>
        ))}
      </ol>
    </nav>
  )
}
