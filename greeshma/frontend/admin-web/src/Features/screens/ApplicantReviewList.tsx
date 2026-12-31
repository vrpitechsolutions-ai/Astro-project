import { AdminProfileControl } from "../components/AdminProfileControl";
import AstrologerCard from "../components/astrologers/AstrologerCard";
import AstrologerSearch from "../components/astrologers/AstrologerSearch";
import { useAstrologers } from "../hooks/useAstrologers";
import type { Astrologer } from "../types/astrologer";
import "../../styles/Astrologers.css";

export default function ApplicantReviewList({
  onLogout,
  onOpenApplicantReview,
}: {
  onLogout: () => void;
  onOpenApplicantReview: (applicantId: string) => void;
}) {
  const {
    filteredAstrologers,
    loading,
    error,
    search,
    setSearch,
    sortOption,
    setSortOption,
  } = useAstrologers("PENDING");

  const openApplicant = (astrologer: Astrologer) => {
    onOpenApplicantReview(
      astrologer.backendId ?? astrologer.applicantId ?? String(astrologer.id),
    );
  };

  return (
    <div className="astrologers-page">
      <header className="astrologers-header">
        <div className="page-header">
          <h1>Applicant Review</h1>
          <AdminProfileControl onLogout={onLogout} />
        </div>

        <AstrologerSearch
          search={search}
          onSearchChange={setSearch}
          sortOption={sortOption}
          onSortChange={setSortOption}
        />
      </header>

      <main className="astrologers-content">
        {loading && <p className="loading-message">Loading applicants...</p>}
        {error && <p className="error-message" role="alert">{error}</p>}

        {!loading && !error && (
          <section className="astrologers-list" aria-label="Pending applicant list">
            {filteredAstrologers.map((astrologer) => (
              <AstrologerCard
                key={astrologer.id}
                astrologer={astrologer}
                onReview={openApplicant}
                onSelect={openApplicant}
                onViewApplicantReview={openApplicant}
                showOnlyViewDetails
                showHeaderReviewButton
              />
            ))}
          </section>
        )}

        {!loading && !error && filteredAstrologers.length === 0 && (
          <div className="empty-state-box">
            <p className="empty-message">No pending applications found.</p>
          </div>
        )}
      </main>

    </div>
  );
}
