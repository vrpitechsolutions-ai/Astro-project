import { Star } from "lucide-react";
import type { Astrologer } from "../types/astrologer";

interface Props {
  astrologer: Astrologer;
  onReview: (astrologer: Astrologer) => void;
  onSelect: (astrologer: Astrologer) => void;
  onViewApplicantReview?: (astrologer: Astrologer) => void;
  onReinstate?: (astrologer: Astrologer) => void;
  isUpdating?: boolean;
}

export default function AstrologerCard({
  astrologer,
  onReview,
  onSelect,
  onViewApplicantReview,
  onReinstate,
  isUpdating = false,
}: Props) {
  const statusTitle =
    astrologer.status === "Active"
      ? "Active when astrologer is logged in"
      : astrologer.status === "Inactive"
        ? "Inactive when astrologer is offline"
        : undefined;

  const showViewDetails =
    astrologer.status === "Active" ||
    astrologer.status === "Pending verification" ||
    astrologer.status === "Suspended";

  function handleViewDetails() {
    if (astrologer.status === "Pending verification" && onViewApplicantReview) {
      onViewApplicantReview(astrologer);
      return;
    }
    onSelect(astrologer);
  }

  return (
    <article className="astrologer-card">
      <div className="card-header">
        <div>
          <h3>
            <button
              type="button"
              className="astrologer-name-button"
              onClick={() => onSelect(astrologer)}
            >
              {astrologer.name}
            </button>
          </h3>

          <p className="astrologer-role">
            {astrologer.role}
            {astrologer.specialty && ` · ${astrologer.specialty}`}
            {astrologer.priority !== null &&
              ` · ${
                astrologer.priority === 1
                  ? "Priority 1"
                  : `P${astrologer.priority}`
              }`}
          </p>
        </div>

        <div className="card-header-right">
          <span
            className={`status-badge ${astrologer.status
              .toLowerCase()
              .replace(/\s+/g, "-")}`}
            title={statusTitle}
          >
            {astrologer.status}
          </span>

          {showViewDetails && (
            <button
              type="button"
              className="view-details-button"
              disabled={isUpdating}
              onClick={handleViewDetails}
            >
              View details
            </button>
          )}

          {astrologer.status === "Suspended" && onReinstate && (
            <button
              type="button"
              className="return-service-button"
              disabled={isUpdating}
              onClick={() => onReinstate(astrologer)}
            >
              Return to service
            </button>
          )}
        </div>
      </div>

      {astrologer.status === "Rejected" && astrologer.rejectionReason && (
        <p className="rejection-reason-note">
          <strong>Rejection reason:</strong> {astrologer.rejectionReason}
        </p>
      )}

      <div className="card-stats">
        <div className="stat">
          <span>Calls</span>
          <strong>
            {astrologer.calls.toLocaleString("en-IN")}
          </strong>
        </div>

        <div className="stat">
          <span>Avg</span>
          <strong>
            {astrologer.averageDuration !== null
              ? `${astrologer.averageDuration.toFixed(1)} min`
              : "–"}
          </strong>
        </div>

        {astrologer.status === "Pending verification" ? (
          <button
            type="button"
            className="review-button"
            disabled={isUpdating}
            onClick={() => onReview(astrologer)}
          >
            Review
          </button>
        ) : (
          <div className="stat">
            <span>Rating</span>
            <strong className="rating">
              <Star
                size={14}
                fill="#C99B23"
                color="#C99B23"
              />
              {astrologer.rating !== null ? astrologer.rating.toFixed(1) : "–"}
            </strong>
          </div>
        )}
      </div>
    </article>
  );
}
