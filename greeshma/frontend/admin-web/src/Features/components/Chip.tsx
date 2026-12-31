import type { ReactNode } from 'react'

export type ChipTone = 'admin' | 'pending' | 'approved' | 'rejected'

export interface ChipProps {
  tone: ChipTone
  children: ReactNode
}

export function Chip({ tone, children }: ChipProps) {
  return <span className={`ar-chip ar-chip--${tone}`}>{children}</span>
}
