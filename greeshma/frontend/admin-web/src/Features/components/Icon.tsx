
export interface IconProps {
  name: string
  bold?: boolean
  className?: string
}

/** Decorative Material Symbols icon. Size comes from --ar-icon-size on the parent. */
export function Icon({ name, bold = false, className }: IconProps) {
  const classes = ['ar-icon', bold && 'ar-icon--bold', className].filter(Boolean).join(' ')
  return (
    <span className={classes} aria-hidden="true">
      {name}
    </span>
  )
}
