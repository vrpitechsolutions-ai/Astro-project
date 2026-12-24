import { ChevronRightIcon, WarningTriangleIcon } from './Icons';

interface RatingDropAlertProps {
  count: number;
  onClick: () => void;
}

export function RatingDropAlert({ count, onClick }: RatingDropAlertProps) {
  if (count <= 0) return null;

  return (
    <button type="button" className="alert-banner" onClick={onClick}>
      <span className="alert-banner-left">
        <WarningTriangleIcon />
        <span className="alert-banner-text">
          {count} {count === 1 ? 'astrologer' : 'astrologers'} with rating drop — flagged by
          AstroConnect QA
        </span>
      </span>
      <span className="alert-banner-cta">
        <span>Inspect alerts</span>
        <ChevronRightIcon />
      </span>
    </button>
  );
}
