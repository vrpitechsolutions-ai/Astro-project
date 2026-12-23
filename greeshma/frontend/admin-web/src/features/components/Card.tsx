import { useId, type ReactNode } from 'react'

export interface CardProps {
  variant?: 'default' | 'inset'
  as?: 'section' | 'article' | 'div'
  title?: string
  className?: string
  children: ReactNode
}

export function Card({ variant = 'default', as: Tag = 'div', title, className, children }: CardProps) {
  const headingId = useId()
  const classes = ['ar-card', `ar-card--${variant}`, className].filter(Boolean).join(' ')

  return (
    <Tag className={classes} aria-labelledby={title ? headingId : undefined}>
      {title && (
        <h2 id={headingId} className="ar-card__title">
          {title}
        </h2>
      )}
      {children}
    </Tag>
  )
}
