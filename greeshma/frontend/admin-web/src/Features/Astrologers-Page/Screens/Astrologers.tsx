import { useEffect, useState } from "react";
import { ArrowRight, CheckCircle2, Plus, X } from "lucide-react";

import { AdminProfileControl } from "../../components/AdminProfileControl";
import AstrologerCard from "../components/AstrologerCard";
import AstrologerSearch from "../components/AstrologerSearch";
import AstrologerFilters from "../components/AstrologerFilters";
import AstrologersNavigation from "../components/AstrologersNavigation";

import { useAstrologers } from "../hooks/useAstrologers";
import { ensureApplicantForAstrologer } from "../../api/applicantReview.api";
import type { Astrologer, AstrologerFilter } from "../types/astrologer";

import "../styles/Astrologers.css";

interface AstrologersProps {
  onLogout: () => void;
  onSelectAstrologer: (astrologer: Astrologer) => void;
  onOpenApplicantReview?: (applicantId: string) => void;
}

interface AddAstrologerFormState {
  name: string;
  role: "Associate" | "Senior" | "Expert";
  specialty: string;
  experienceYears: string;
  city: string;
  languages: string;
  idDocumentName: string;
  certificateDocumentName: string;
}

const INITIAL_ADD_FORM_STATE: AddAstrologerFormState = {
  name: "",
  role: "Associate",
  specialty: "",
  experienceYears: "",
  city: "",
  languages: "",
  idDocumentName: "",
  certificateDocumentName: "",
};

type ConfirmAction =
  | { kind: "approve"; astrologer: Astrologer }
  | { kind: "reject"; astrologer: Astrologer }
  | { kind: "reinstate"; astrologer: Astrologer };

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
  onOpenApplicantReview,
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
    notification,
    clearNotification,
    addAstrologer,
    approveAstrologer,
    rejectAstrologer,
    reinstateAstrologer,
  } = useAstrologers();

  const [showAddForm, setShowAddForm] = useState(false);
  const [addForm, setAddForm] = useState<AddAstrologerFormState>(
    INITIAL_ADD_FORM_STATE,
  );
  const [addFormError, setAddFormError] = useState("");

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
        setAddForm(INITIAL_ADD_FORM_STATE);
        setAddFormError("");
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [confirmAction, reviewApplicant, showAddForm, setActionError]);

  function resetAddForm() {
    setAddForm(INITIAL_ADD_FORM_STATE);
    setAddFormError("");
  }

  function closeAddForm() {
    setShowAddForm(false);
    resetAddForm();
  }

  function updateAddField<K extends keyof AddAstrologerFormState>(
    field: K,
    value: AddAstrologerFormState[K],
  ) {
    setAddForm((previous) => ({ ...previous, [field]: value }));
    if (addFormError) {
      setAddFormError("");
    }
  }

  function submitAddAstrologer(redirectToReview: boolean) {
    const trimmedName = addForm.name.trim();
    const trimmedSpecialty = addForm.specialty.trim();
    const trimmedCity = addForm.city.trim();
    const trimmedIdDoc = addForm.idDocumentName.trim();
    const trimmedCertDoc = addForm.certificateDocumentName.trim();
    const parsedLanguages = addForm.languages
      .split(",")
      .map((item) => item.trim().toUpperCase())
      .filter(Boolean);
    const parsedExperience = Number(addForm.experienceYears);

    if (!trimmedName) {
      setAddFormError("Please enter the astrologer's full name.");
      return;
    }
    if (!trimmedSpecialty) {
      setAddFormError("Please enter the astrologer's primary specialty.");
      return;
    }
    if (
      addForm.experienceYears.trim() === "" ||
      !Number.isFinite(parsedExperience) ||
      parsedExperience < 0
    ) {
      setAddFormError("Please enter valid years of experience (0 or more).");
      return;
    }
    if (!trimmedCity) {
      setAddFormError("Please enter the astrologer's city.");
      return;
    }
    if (parsedLanguages.length === 0) {
      setAddFormError("Please enter at least one language (e.g. HI, EN).");
      return;
    }
    if (!trimmedIdDoc) {
      setAddFormError(
        "Please provide a Government ID document name or reference.",
      );
      return;
    }
    if (!trimmedCertDoc) {
      setAddFormError(
        "Please provide a qualification certificate document name or reference.",
      );
      return;
    }

    const created = addAstrologer({
      name: trimmedName,
      role: addForm.role,
      specialty: trimmedSpecialty,
      experienceYears: parsedExperience,
      city: trimmedCity,
      languages: parsedLanguages,
      idDocumentName: trimmedIdDoc,
      certificateDocumentName: trimmedCertDoc,
    });

    if (!created) {
      setAddFormError("Unable to add astrologer right now. Please try again.");
      return;
    }

    closeAddForm();
    if (redirectToReview && onOpenApplicantReview) {
      onOpenApplicantReview(created.applicantId);
    }
  }

  function handleAddSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    submitAddAstrologer(true);
  }

  function handleViewPendingDetails(astrologer: Astrologer) {
    const applicantId = ensureApplicantForAstrologer(astrologer);
    onOpenApplicantReview?.(applicantId);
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
    } else if (confirmAction.kind === "reinstate") {
      succeeded = reinstateAstrologer(confirmAction.astrologer.id);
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
              onViewApplicantReview={handleViewPendingDetails}
              onReinstate={(target) =>
                openConfirm({ kind: "reinstate", astrologer: target })
              }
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
            onClick={() => {
              resetAddForm();
              setShowAddForm(true);
            }}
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
          onClick={closeAddForm}
        >
          <form
            className="astrologer-modal astrologer-modal--add"
            noValidate
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleAddSubmit}
          >
            <div className="modal-header">
              <h2>Add astrologer</h2>

              <button
                type="button"
                aria-label="Close"
                onClick={closeAddForm}
              >
                <X size={20} />
              </button>
            </div>

            <p className="add-form-subtitle">
              Enter required applicant details to register a pending application and proceed directly to Application Review.
            </p>

            <div className="add-form-grid">
              <div className="add-form-field">
                <label htmlFor="new-name">
                  Full name
                  <span className="add-form-required" aria-hidden="true">*</span>
                </label>
                <input
                  id="new-name"
                  type="text"
                  placeholder="e.g. Meera Nair"
                  value={addForm.name}
                  onChange={(e) => updateAddField("name", e.target.value)}
                  required
                  autoFocus
                />
              </div>

              <div className="add-form-field">
                <label htmlFor="new-role">
                  Level
                  <span className="add-form-required" aria-hidden="true">*</span>
                </label>
                <select
                  id="new-role"
                  value={addForm.role}
                  onChange={(e) =>
                    updateAddField(
                      "role",
                      e.target.value as AddAstrologerFormState["role"],
                    )
                  }
                  required
                >
                  <option value="Associate">Associate</option>
                  <option value="Senior">Senior</option>
                  <option value="Expert">Expert</option>
                </select>
              </div>

              <div className="add-form-field">
                <label htmlFor="new-specialty">
                  Specialty
                  <span className="add-form-required" aria-hidden="true">*</span>
                </label>
                <input
                  id="new-specialty"
                  type="text"
                  list="astrologer-specialty-options"
                  placeholder="e.g. Vedic Astrology"
                  value={addForm.specialty}
                  onChange={(e) => updateAddField("specialty", e.target.value)}
                  required
                />
                <datalist id="astrologer-specialty-options">
                  <option value="Vedic Astrology" />
                  <option value="Tarot & Numerology" />
                  <option value="Vastu & Palmistry" />
                  <option value="KP Astrology" />
                  <option value="Nadi Astrology" />
                </datalist>
              </div>

              <div className="add-form-field">
                <label htmlFor="new-experience">
                  Experience (years)
                  <span className="add-form-required" aria-hidden="true">*</span>
                </label>
                <input
                  id="new-experience"
                  type="number"
                  min={0}
                  max={70}
                  step={1}
                  placeholder="e.g. 5"
                  value={addForm.experienceYears}
                  onChange={(e) =>
                    updateAddField("experienceYears", e.target.value)
                  }
                  required
                />
              </div>

              <div className="add-form-field">
                <label htmlFor="new-city">
                  City
                  <span className="add-form-required" aria-hidden="true">*</span>
                </label>
                <input
                  id="new-city"
                  type="text"
                  placeholder="e.g. Bengaluru"
                  value={addForm.city}
                  onChange={(e) => updateAddField("city", e.target.value)}
                  required
                />
              </div>

              <div className="add-form-field">
                <label htmlFor="new-languages">
                  Languages
                  <span className="add-form-required" aria-hidden="true">*</span>
                </label>
                <input
                  id="new-languages"
                  type="text"
                  placeholder="e.g. HI, EN"
                  value={addForm.languages}
                  onChange={(e) => updateAddField("languages", e.target.value)}
                  required
                />
              </div>

              <div className="add-form-field">
                <label htmlFor="new-id-doc">
                  Government ID document
                  <span className="add-form-required" aria-hidden="true">*</span>
                </label>
                <input
                  id="new-id-doc"
                  type="text"
                  placeholder="e.g. pan_meera_nair.pdf"
                  value={addForm.idDocumentName}
                  onChange={(e) =>
                    updateAddField("idDocumentName", e.target.value)
                  }
                  required
                />
              </div>

              <div className="add-form-field">
                <label htmlFor="new-cert-doc">
                  Qualification certificate
                  <span className="add-form-required" aria-hidden="true">*</span>
                </label>
                <input
                  id="new-cert-doc"
                  type="text"
                  placeholder="e.g. cert_jyotish_2022.pdf"
                  value={addForm.certificateDocumentName}
                  onChange={(e) =>
                    updateAddField("certificateDocumentName", e.target.value)
                  }
                  required
                />
              </div>
            </div>

            {addFormError && (
              <p className="modal-error-text" role="alert">
                {addFormError}
              </p>
            )}

            <div className="add-form-actions">
              <button
                type="button"
                className="btn-secondary"
                onClick={closeAddForm}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => submitAddAstrologer(false)}
              >
                Save to pending
              </button>
              <button
                type="submit"
                className="btn-approve btn-review-redirect"
              >
                Add &amp; Open Review
                <ArrowRight size={16} />
              </button>
            </div>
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
                {confirmAction.kind === "reinstate" &&
                  "Confirm Return to Service"}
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
              {confirmAction.kind === "reinstate" &&
                `Are you sure you want to return ${confirmAction.astrologer.name} back to service? Their status will change from Suspended to Active.`}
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
                {confirmAction.kind === "reinstate" && "Return to Service"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
