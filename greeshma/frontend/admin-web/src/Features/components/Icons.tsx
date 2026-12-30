export function ShieldLogoIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M12 3L5 6.2V11.8C5 16.4 8 20.4 12 21.6C16 20.4 19 16.4 19 11.8V6.2L12 3Z"
        stroke="#C9971A"
        strokeWidth="1.9"
        strokeLinejoin="round"
      />
      <path
        d="M9.3 12.2L11.2 14.1L14.9 10.2"
        stroke="#C9971A"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function BellIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M15 17H5.5C5.1 17 4.8 16.6 5 16.2L6.2 13.7C6.4 13.3 6.5 12.8 6.5 12.3V10C6.5 6.9 8.9 4.5 12 4.5C15.1 4.5 17.5 6.9 17.5 10V12.3C17.5 12.8 17.6 13.3 17.8 13.7L19 16.2C19.2 16.6 18.9 17 18.5 17H15Z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path
        d="M10 19.2C10.5 20.1 11.2 20.5 12 20.5C12.8 20.5 13.5 20.1 14 19.2"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function WarningTriangleIcon() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M10.4 4.2L2.8 17.5C2.1 18.7 3 20.2 4.4 20.2H19.6C21 20.2 21.9 18.7 21.2 17.5L13.6 4.2C12.9 3 11.1 3 10.4 4.2Z"
        stroke="#9A5D12"
        strokeWidth="1.9"
        strokeLinejoin="round"
      />
      <path d="M12 9.2V13.4" stroke="#9A5D12" strokeWidth="2" strokeLinecap="round" />
      <circle cx="12" cy="16.6" r="1.1" fill="#9A5D12" />
    </svg>
  );
}

export function ChevronRightIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M9.5 6L15.5 12L9.5 18"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function ArrowRightIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M5 12H19M19 12L13.5 6.5M19 12L13.5 17.5"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function StarIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="#C9971A" aria-hidden="true">
      <path d="M12 2.4L14.9 8.3L21.4 9.2L16.7 13.8L17.8 20.3L12 17.2L6.2 20.3L7.3 13.8L2.6 9.2L9.1 8.3L12 2.4Z" />
    </svg>
  );
}

export function DashboardGridIcon({ active }: { active: boolean }) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect
        x="4"
        y="4"
        width="7"
        height="7"
        rx="1.5"
        fill={active ? 'currentColor' : 'none'}
        stroke="currentColor"
        strokeWidth="1.8"
      />
      <rect
        x="13"
        y="4"
        width="7"
        height="7"
        rx="1.5"
        fill={active ? 'currentColor' : 'none'}
        stroke="currentColor"
        strokeWidth="1.8"
      />
      <rect
        x="4"
        y="13"
        width="7"
        height="7"
        rx="1.5"
        fill={active ? 'currentColor' : 'none'}
        stroke="currentColor"
        strokeWidth="1.8"
      />
      <rect
        x="13"
        y="13"
        width="7"
        height="7"
        rx="1.5"
        fill={active ? 'currentColor' : 'none'}
        stroke="currentColor"
        strokeWidth="1.8"
      />
    </svg>
  );
}

export function PhoneMonitorIcon({ active }: { active: boolean }) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M6.6 4.5H9.4C9.9 4.5 10.3 4.8 10.4 5.3L11.2 8.4C11.3 8.8 11.1 9.3 10.8 9.6L9.1 11.1C10.2 13.3 11.9 15 14.1 16.1L15.6 14.4C15.9 14.1 16.4 13.9 16.8 14L19.9 14.8C20.4 14.9 20.7 15.3 20.7 15.8V18.6C20.7 19.5 19.9 20.2 19 20.1C10.8 19.4 4.8 13.4 4.1 5.2C4 4.3 4.7 3.5 5.6 3.5"
        fill={active ? 'currentColor' : 'none'}
        fillOpacity={active ? 0.16 : 0}
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function AstrologersIcon({ active }: { active: boolean }) {
  return (
    <svg width="19" height="19" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle
        cx="9"
        cy="8.5"
        r="3"
        fill={active ? 'currentColor' : 'none'}
        fillOpacity={active ? 0.16 : 0}
        stroke="currentColor"
        strokeWidth="1.75"
      />
      <path
        d="M3.8 18.5C4.3 15.7 6.4 14 9 14C11.6 14 13.7 15.7 14.2 18.5"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
      <circle cx="16.4" cy="9.5" r="2.3" stroke="currentColor" strokeWidth="1.65" />
      <path
        d="M15.8 14.5C17.8 14.8 19.4 16.2 19.8 18.5"
        stroke="currentColor"
        strokeWidth="1.65"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function RankingsIcon({ active }: { active: boolean }) {
  return (
    <svg width="19" height="19" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M8 4H5V7C5 9.2 6.8 11 9 11H10"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M16 4H19V7C19 9.2 17.2 11 15 11H14"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M12 11V17M8.5 20H15.5M9.5 17H14.5"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
      <path
        d="M12 4L13.1 6.2L15.5 6.5L13.8 8.2L14.2 10.6L12 9.4L9.8 10.6L10.2 8.2L8.5 6.5L10.9 6.2L12 4Z"
        fill={active ? 'currentColor' : 'none'}
        fillOpacity={active ? 0.16 : 0}
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function FinanceIcon({ active }: { active: boolean }) {
  return (
    <svg width="19" height="19" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect
        x="3.5"
        y="6.5"
        width="15"
        height="10"
        rx="2"
        fill={active ? 'currentColor' : 'none'}
        fillOpacity={active ? 0.16 : 0}
        stroke="currentColor"
        strokeWidth="1.75"
      />
      <path
        d="M6.5 19.5H19.5C20.3 19.5 21 18.8 21 18V9.5"
        stroke="currentColor"
        strokeWidth="1.65"
        strokeLinecap="round"
      />
      <circle cx="11" cy="11.5" r="2" stroke="currentColor" strokeWidth="1.65" />
    </svg>
  );
}
