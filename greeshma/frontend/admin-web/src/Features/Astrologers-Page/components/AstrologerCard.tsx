import { Star } from "lucide-react";
import type { Astrologer } from "../types/astrologer";

interface Props {
  astrologer: Astrologer;
  onReview: (astrologer: Astrologer) => void;
  onSelect: (astrologer: Astrologer) => void;
}

export default function AstrologerCard({
  astrologer,
  onReview,
  onSelect,
}: Props) {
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
            {astrologer.priority !== null &&
              ` · ${
                astrologer.priority === 1
                  ? "Priority 1"
                  : `P${astrologer.priority}`
              }`}
          </p>
        </div>

        <span
          className={`status-badge ${astrologer.status
            .toLowerCase()
            .replace(/\s+/g, "-")}`}
        >
          {astrologer.status}
        </span>
      </div>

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
            className="review-button"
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
              {astrologer.rating?.toFixed(1) ?? "–"}
            </strong>
          </div>
        )}
      </div>
    </article>
  );
}