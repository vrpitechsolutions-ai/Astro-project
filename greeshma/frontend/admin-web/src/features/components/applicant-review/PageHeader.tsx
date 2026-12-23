import { Chip } from '../Chip'
import { Icon } from '../Icon'

export interface PageHeaderProps {
  title: string
  backHref: string
  backLabel: string
  /** If given, the back arrow calls this instead of opening backHref. */
  onBack?: () => void
  onLogout: () => void
}

// TODO: switch the back link to the router's <Link> once routing is added.
export function PageHeader({ title, backHref, backLabel, onBack, onLogout }: PageHeaderProps) {
  return (
    <header className="ar-header">
      <div className="ar-header__start">
        <a
          className="ar-header__back"
          href={backHref}
          aria-label={backLabel}
          onClick={
            onBack
              ? (event) => {
                  event.preventDefault()
                  onBack()
                }
              : undefined
          }
        >
          <Icon name="arrow_back" bold />
        </a>
        <h1 className="ar-header__title">{title}</h1>
      </div>
      <div className="ar-header__end">
        <Chip tone="admin">Admin</Chip>
        <button type="button" className="ar-header__logout" onClick={onLogout}>
          <Icon name="logout" bold />
          <span className="ar-header__logout-text">Log out</span>
        </button>
      </div>
    </header>
  )
}
