import { useEffect, useState } from "react";
import { CheckCircle2, Plus, X } from "lucide-react";

import { AdminProfileControl } from "../../components/AdminProfileControl";
import AstrologerCard from "../components/AstrologerCard";
import AstrologerSearch from "../components/AstrologerSearch";
import AstrologerFilters from "../components/AstrologerFilters";
import AstrologersNavigation from "../components/AstrologersNavigation";

import { useAstrologers } from "../hooks/useAstrologers";
import type { Astrologer, AstrologerFilter } from "../types/astrologer";

import "../styles/Astrologers.css";

interface AstrologersProps {
  onLogout: () => void;
  onSelectAstrologer: (astrologer: Astrologer) => void;
}

type ConfirmAction =
  | { kind: "approve"; astrologer: Astrologer }
  | { kind: "reject"; astrologer: Astrologer };

function getEmptyStateMessage(activeFilter: AstrologerFilter, search: string): string {
  const trimmedSearch = search.trim();
  if (trimmedSearch) {
    return `No astrologers match "${trimmedSearch}" in ${activeFilter}.`;
  }

  switch (activeFilter) {
    case "Active":
      return "No active astrologers found.";
    case "Pending verification":
      return "No applications pending verification.";
    case "Rejected":
      return "No rejected applications.";
    case "Inactive":
      return "No inactive astrologers.";
    case "Suspended":
      return "No suspended astrologers.";
    default:
      return "No astrologers found.";
  }
}

export default function Astrologers({
  onLogout,
  onSelectAstrologer,
}: AstrologersProps) {
  const {
    filteredAstrologers,
    statusCounts,
    loading,
    error,
    actionError,
    setActionError,
    isUpdating,
    search,
    setSearch,
    activeFilter,
    setActiveFilter,
    sortOption,
    setSortOption,
    isFilterDisabled,
    notification,
    clearNotification,
    addAstrologer,
    approveAstrologer,
    rejectAstrologer,
  } = useAstrologers();

  const [showAddForm, setShowAddForm] = useState(false);
  const [newName, setNewName] = useState("");

  const [reviewApplicant, setReviewApplicant] = useState<Astrologer | null>(null);
  const [confirmAction, setConfirmAction] = useState<ConfirmAction | null>(null);
  const [rejectionReason, setRejectionReason] = useState("");

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if (confirmAction) {
        setConfirmAction(null);
        setActionError("");
      } else if (reviewApplicant) {
        setReviewApplicant(null);
      } else if (showAddForm) {
        setShowAddForm(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [confirmAction, reviewApplicant, showAddForm, setActionError]);

  function handleAddSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (addAstrologer(newName)) {
      setNewName("");
      setShowAddForm(false);
    }
  }

  function openConfirm(action: ConfirmAction) {
    setActionError("");
    if (action.kind === "reject") {
      setRejectionReason("");
    }
    setConfirmAction(action);
  }

  function closeConfirm() {
    if (isUpdating) return;
    setConfirmAction(null);
    setActionError("");
    setRejectionReason("");
  }

  function handleConfirmSubmit(event?: React.FormEvent<HTMLFormElement>) {
    event?.preventDefault();
    if (!confirmAction || isUpdating) return;

    let succeeded = false;
    if (confirmAction.kind === "approve") {
      succeeded = approveAstrologer(confirmAction.astrologer.id);
    } else if (confirmAction.kind === "reject") {
      succeeded = rejectAstrologer(confirmAction.astrologer.id, rejectionReason);
    }

    if (succeeded) {
      setConfirmAction(null);
      setRejectionReason("");
      if (confirmAction.kind === "approve" || confirmAction.kind === "reject") {
        setReviewApplicant(null);
      }
    }
  }

  return (
    <div className="astrologers-page">
      <header className="astrologers-header">
        <div className="page-header">
          <h1>Astrologers</h1>
          <AdminProfileControl onLogout={onLogout} />
        </div>

        <AstrologerSearch
          search={search}
          onSearchChange={setSearch}
          sortOption={sortOption}
          onSortChange={setSortOption}
          disabled={isFilterDisabled}
        />

        <AstrologerFilters
          activeFilter={activeFilter}
          statusCounts={statusCounts}
          onFilterChange={setActiveFilter}
        />
      </header>

      <main className="astrologers-content">
        {notification && (
          <div
            className={`notification-toast notification-toast--${notification.type}`}
            role="status"
            aria-live="polite"
          >
            <span className="notification-toast__content">
              <CheckCircle2 size={17} aria-hidden="true" />
              <span>{notification.message}</span>
            </span>
            <button
              type="button"
              className="notification-toast__close"
              aria-label="Dismiss notification"
              onClick={clearNotification}
            >
              <X size={16} />
            </button>
          </div>
        )}

        {loading && <p className="loading-message">Loading astrologers...</p>}

        {error && (
          <p className="error-message" role="alert">
            {error}
          </p>
        )}

        <section className="astrologers-list" aria-label="Astrologer directory">
          {filteredAstrologers.map((astrologer) => (
            <AstrologerCard
              key={astrologer.id}
              astrologer={astrologer}
              onReview={(target) => {
                setActionError("");
                setReviewApplicant(target);
              }}
              onSelect={onSelectAstrologer}
              isUpdating={isUpdating}
            />
          ))}
        </section>

        {!loading && !error && filteredAstrologers.length === 0 && (
          <div className="empty-state-box">
            <p className="empty-message">
              {getEmptyStateMessage(activeFilter, search)}
            </p>
          </div>
        )}

        <div className="add-button-container">
          <button
            type="button"
            className="add-astrologer-button"
            onClick={() => setShowAddForm(true)}
          >
            <Plus size={18} />
            Add astrologer
          </button>
        </div>
      </main>

      <AstrologersNavigation />

      {showAddForm && (
        <div
          className="modal-overlay"
          role="dialog"
          aria-modal="true"
          aria-label="Add astrologer"
          onClick={() => setShowAddForm(false)}
        >
          <form
            className="astrologer-modal"
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleAddSubmit}
          >
            <div className="modal-header">
              <h2>Add astrologer</h2>

              <button
                type="button"
                aria-label="Close"
                onClick={() => setShowAddForm(false)}
              >
                <X size={20} />
              </button>
            </div>

            <label htmlFor="new-name">Astrologer name</label>

            <input
              id="new-name"
              type="text"
              placeholder="Enter astrologer name"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              required
              autoFocus
            />

            <button type="submit" className="add-astrologer-button">
              Add astrologer
            </button>
          </form>
        </div>
      )}

      {reviewApplicant && (
        <div
          className="modal-overlay"
          role="dialog"
          aria-modal="true"
          aria-label="Review pending applicant"
          onClick={() => !isUpdating && setReviewApplicant(null)}
        >
          <div
            className="astrologer-modal astrologer-modal--review"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <h2>Review applicant</h2>

              <button
                type="button"
                aria-label="Close"
                disabled={isUpdating}
                onClick={() => setReviewApplicant(null)}
              >
                <X size={20} />
              </button>
            </div>

            <div className="review-applicant-summary">
              <div className="review-applicant-top">
                <div>
                  <h3>{reviewApplicant.name}</h3>
                  <p className="astrologer-role">
                    {reviewApplicant.role}
                    {reviewApplicant.specialty && ` · ${reviewApplicant.specialty}`}
                  </p>
                </div>
                <span className="status-badge pending-verification">
                  {reviewApplicant.status}
                </span>
              </div>

              <dl className="review-details-grid">
                <div className="review-detail-item">
                  <dt>Level</dt>
                  <dd>{reviewApplicant.role}</dd>
                </div>
                <div className="review-detail-item">
                  <dt>Specialty</dt>
                  <dd>{reviewApplicant.specialty ?? "General Astrology"}</dd>
                </div>
                <div className="review-detail-item">
                  <dt>Experience</dt>
                  <dd>
                    {reviewApplicant.experienceYears !== undefined
                      ? `${reviewApplicant.experienceYears} years`
                      : "–"}
                  </dd>
                </div>
                <div className="review-detail-item">
                  <dt>City</dt>
                  <dd>{reviewApplicant.city ?? "–"}</dd>
                </div>
                <div className="review-detail-item">
                  <dt>Languages</dt>
                  <dd>
                    {reviewApplicant.languages?.length
                      ? reviewApplicant.languages.join(", ")
                      : "–"}
                  </dd>
                </div>
                <div className="review-detail-item">
                  <dt>Calls / Rating</dt>
                  <dd>
                    {reviewApplicant.calls.toLocaleString("en-IN")} /{" "}
                    {reviewApplicant.rating !== null
                      ? reviewApplicant.rating.toFixed(1)
                      : "–"}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="modal-actions-row">
              <button
                type="button"
                className="btn-reject"
                disabled={
                  isUpdating ||
                  reviewApplicant.status !== "Pending verification"
                }
                onClick={() =>
                  openConfirm({ kind: "reject", astrologer: reviewApplicant })
                }
              >
                Reject
              </button>
              <button
                type="button"
                className="btn-approve"
                disabled={
                  isUpdating ||
                  reviewApplicant.status !== "Pending verification"
                }
                onClick={() =>
                  openConfirm({ kind: "approve", astrologer: reviewApplicant })
                }
              >
                Approve
              </button>
            </div>
          </div>
        </div>
      )}

      {confirmAction && (
        <div
          className="modal-overlay modal-overlay--confirm"
          role="dialog"
          aria-modal="true"
          aria-label="Confirm action"
          onClick={closeConfirm}
        >
          <form
            className="astrologer-modal"
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleConfirmSubmit}
          >
            <div className="modal-header">
              <h2>
                {confirmAction.kind === "approve" && "Confirm Approval"}
                {confirmAction.kind === "reject" && "Confirm Rejection"}
              </h2>

              <button
                type="button"
                aria-label="Close"
                disabled={isUpdating}
                onClick={closeConfirm}
              >
                <X size={20} />
              </button>
            </div>

            <p className="confirm-message">
              {confirmAction.kind === "approve" &&
                `Are you sure you want to approve ${confirmAction.astrologer.name}? Their status will change from Pending verification to Active.`}
              {confirmAction.kind === "reject" &&
                `Please provide a reason to reject ${confirmAction.astrologer.name}. Their status will change from Pending verification to Rejected.`}
            </p>

            {confirmAction.kind === "reject" && (
              <div className="rejection-field">
                <label htmlFor="rejection-reason">Rejection reason</label>
                <textarea
                  id="rejection-reason"
                  className="rejection-textarea"
                  rows={3}
                  placeholder="Enter reason for rejecting this application..."
                  value={rejectionReason}
                  onChange={(e) => {
                    setRejectionReason(e.target.value);
                    if (actionError) setActionError("");
                  }}
                  required
                  autoFocus
                />
              </div>
            )}

            {actionError && (
              <p className="modal-error-text" role="alert">
                {actionError}
              </p>
            )}

            <div className="modal-actions-row">
              <button
                type="button"
                className="btn-secondary"
                disabled={isUpdating}
                onClick={closeConfirm}
              >
                Cancel
              </button>

              <button
                type="submit"
                className={
                  confirmAction.kind === "reject"
                    ? "btn-reject"
                    : "btn-approve"
                }
                disabled={isUpdating}
              >
                {confirmAction.kind === "approve" && "Confirm Approve"}
                {confirmAction.kind === "reject" && "Confirm Reject"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
