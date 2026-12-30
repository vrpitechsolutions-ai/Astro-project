import { useEffect, useState } from "react";
import { ArrowRight, CheckCircle2, Plus, X } from "lucide-react";

import { AdminProfileControl } from "../../components/AdminProfileControl";
import AstrologerCard from "../components/AstrologerCard";
import AstrologerSearch from "../components/AstrologerSearch";
import AstrologerFilters from "../components/AstrologerFilters";
import AstrologersNavigation from "../components/AstrologersNavigation";

import { useAstrologers } from "../hooks/useAstrologers";
import { ensureApplicantForAstrologer } from "../../api/applicantReview.api";
import {
  getAdminAuthHeaders,
  parseBackendResponse,
} from "../../../auth/adminAuth";
import type { Astrologer, AstrologerFilter } from "../types/astrologer";

import "../styles/Astrologers.css";

interface AstrologersProps {
  onLogout: () => void;
  onSelectAstrologer: (astrologer: Astrologer) => void;
  onOpenApplicantReview?: (applicantId: string) => void;
}

interface AddAstrologerFormState {
  mobile: string;
  email: string;
  name: string;
  specialty: string;
  experienceYears: string;
  languages: string;
}

const INITIAL_ADD_FORM_STATE: AddAstrologerFormState = {
  mobile: "",
  email: "",
  name: "",
  specialty: "",
  experienceYears: "",
  languages: "",
};

async function getDuplicateInputError(
  mobile: string,
  email: string,
): Promise<string | null> {
  const values = [
    { field: "mobile", value: mobile },
    ...(email ? [{ field: "email", value: email }] : []),
  ];

  try {
    const results = await Promise.all(
      values.map(async ({ field, value }) => {
        const response = await fetch(
          `/api/admin/astrologers?search=${encodeURIComponent(value)}&limit=100`,
          {
            headers: getAdminAuthHeaders(),
            credentials: "include",
          },
        );
        const result = await parseBackendResponse<{
          items: Array<Record<string, unknown>>;
        }>(response);
        const exists = result.items.some((item) => {
          const itemValue = String(item[field] ?? "").trim();
          return field === "email"
            ? itemValue.toLowerCase() === value.toLowerCase()
            : itemValue === value;
        });
        return exists ? field : null;
      }),
    );

    const duplicateFields = results.filter(
      (field): field is "mobile" | "email" => field !== null,
    );
    if (duplicateFields.length === 2) {
      return "Mobile number and email already exist.";
    }
    if (duplicateFields[0] === "mobile") {
      return "Mobile number already exists.";
    }
    if (duplicateFields[0] === "email") {
      return "Email already exists.";
    }
    return null;
  } catch {
    return null;
  }
}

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
    case "Pending":
      return "No applications Pending.";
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

  async function submitAddAstrologer(redirectToReview: boolean) {
    const trimmedMobile = addForm.mobile.trim();
    const trimmedEmail = addForm.email.trim();
    const trimmedName = addForm.name.trim();
    const trimmedSpecialty = addForm.specialty.trim();
    const parsedLanguages = addForm.languages
      .split(",")
      .map((item) => item.trim().toUpperCase())
      .filter(Boolean);
    const parsedExperience = Number(addForm.experienceYears);

    if (!trimmedMobile) {
      setAddFormError("Please enter the astrologer's mobile number.");
      return;
    }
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
    if (parsedLanguages.length === 0) {
      setAddFormError("Please enter at least one language (e.g. HI, EN).");
      return;
    }
    const created = await addAstrologer({
      mobile: trimmedMobile,
      email: trimmedEmail || undefined,
      name: trimmedName,
      specialities: [trimmedSpecialty],
      experienceYears: parsedExperience,
      languages: parsedLanguages,
    });

    if (!created) {
      const duplicateError = await getDuplicateInputError(
        trimmedMobile,
        trimmedEmail,
      );
      setAddFormError(
        duplicateError ??
          "Unable to add astrologer right now. Please try again.",
      );
      return;
    }

    closeAddForm();
    if (redirectToReview && onOpenApplicantReview) {
      onOpenApplicantReview(created.applicantId);
    }
  }

  async function handleAddSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await submitAddAstrologer(true);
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

  async function handleConfirmSubmit(event?: React.FormEvent<HTMLFormElement>) {
    event?.preventDefault();
    if (!confirmAction || isUpdating) return;

    let succeeded = false;
    if (confirmAction.kind === "approve") {
      succeeded = await approveAstrologer(confirmAction.astrologer.id);
    } else if (confirmAction.kind === "reject") {
      succeeded = await rejectAstrologer(confirmAction.astrologer.id, rejectionReason);
    } else if (confirmAction.kind === "reinstate") {
      succeeded = await reinstateAstrologer(confirmAction.astrologer.id);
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
                <label htmlFor="new-mobile">
                  Mobile
                  <span className="add-form-required" aria-hidden="true">*</span>
                </label>
                <input
                  id="new-mobile"
                  type="tel"
                  placeholder="e.g. 9876543210"
                  value={addForm.mobile}
                  onChange={(e) => updateAddField("mobile", e.target.value)}
                  required
                  autoFocus
                />
              </div>

              <div className="add-form-field">
                <label htmlFor="new-email">Email</label>
                <input
                  id="new-email"
                  type="email"
                  placeholder="e.g. meera@example.com"
                  value={addForm.email}
                  onChange={(e) => updateAddField("email", e.target.value)}
                />
              </div>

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
                />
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
                `Are you sure you want to approve ${confirmAction.astrologer.name}? Their status will change from Pending to Active.`}
              {confirmAction.kind === "reject" &&
                `Please provide a reason to reject ${confirmAction.astrologer.name}. Their status will change from Pending to Rejected.`}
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
