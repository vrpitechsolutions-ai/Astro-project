import type { ReactNode } from 'react'
import { Icon } from './Icon'

export type ButtonVariant =
  | 'primary'
  | 'danger-outline'
  | 'success-tonal'
  | 'secondary'
  | 'text'

export type ButtonSize = 'main' | 'tall' | 'doc'

export interface ButtonProps {
  variant: ButtonVariant
  size?: ButtonSize
  icon?: string
  /** On/off buttons (Verified / Reject): sets aria-pressed. */
  pressed?: boolean
  disabled?: boolean
  type?: 'button' | 'submit'
  onClick?: () => void
  children: ReactNode
}

export function Button({
  variant,
  size = 'main',
  icon,
  pressed,
  disabled = false,
  type = 'button',
  onClick,
  children,
}: ButtonProps) {
  const classes = ['ar-button', `ar-button--${variant}`, `ar-button--${size}`].join(' ')
  return (
    <button type={type} className={classes} aria-pressed={pressed} disabled={disabled} onClick={onClick}>
      {icon && <Icon name={icon} />}
      {children}
    </button>
  )
}
