import { useState } from "react";
import { Plus, X } from "lucide-react";

import { AdminProfileControl } from "../../components/AdminProfileControl";
import AstrologerCard from "../components/AstrologerCard";
import AstrologerSearch from "../components/AstrologerSearch";
import AstrologerFilters from "../components/AstrologerFilters";
import AstrologersNavigation from "../components/AstrologersNavigation";

import { useAstrologers } from "../hooks/useAstrologers";
import type { Astrologer } from "../types/astrologer";

import "../styles/Astrologers.css";

interface AstrologersProps {
  onLogout: () => void;
  onSelectAstrologer: (astrologer: Astrologer) => void;
}

export default function Astrologers({
  onLogout,
  onSelectAstrologer,
}: AstrologersProps) {
  const {
    setAstrologers,
    filteredAstrologers,
    loading,
    error,
    search,
    setSearch,
    activeFilter,
    setActiveFilter,
    sortByRating,
    setSortByRating,
  } = useAstrologers();

  const [showFilters, setShowFilters] = useState(false);
  const [showAddForm, setShowAddForm] = useState(false);
  const [newName, setNewName] = useState("");

  const [selectedAstrologer, setSelectedAstrologer] =
    useState<Astrologer | null>(null);

  function addAstrologer() {
    if (!newName.trim()) return;

    const newAstrologer: Astrologer = {
      id: Date.now(),
      name: newName.trim(),
      role: "Associate",
      priority: null,
      calls: 0,
      averageDuration: null,
      rating: null,
      status: "Pending verification",
    };

    setAstrologers((previous) => [
      ...previous,
      newAstrologer,
    ]);

    setNewName("");
    setShowAddForm(false);
    setActiveFilter("All");
    setSearch("");
  }

  function approveAstrologer() {
    if (!selectedAstrologer) return;

    setAstrologers((previous) =>
      previous.map((astrologer) =>
        astrologer.id === selectedAstrologer.id
          ? { ...astrologer, status: "Active" }
          : astrologer
      )
    );

    setSelectedAstrologer(null);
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
          onFilterClick={() =>
            setShowFilters(!showFilters)
          }
          showFilters={showFilters}
        />

        {showFilters && (
          <div className="sort-options">
            <label>
              <input
                type="checkbox"
                checked={sortByRating}
                onChange={(e) =>
                  setSortByRating(e.target.checked)
                }
              />
              Sort by highest rating
            </label>
          </div>
        )}

        <AstrologerFilters
          activeFilter={activeFilter}
          onFilterChange={setActiveFilter}
        />
      </header>

      <main className="astrologers-content">
        {loading && <p>Loading astrologers...</p>}

        {error && (
          <p className="error-message">{error}</p>
        )}

        <section className="astrologers-list">
          {filteredAstrologers.map((astrologer) => (
            <AstrologerCard
              key={astrologer.id}
              astrologer={astrologer}
              onReview={setSelectedAstrologer}
              onSelect={onSelectAstrologer}
            />
          ))}
        </section>

        {!loading &&
          !error &&
          filteredAstrologers.length === 0 && (
            <p className="empty-message">
              No astrologers found.
            </p>
          )}

        <div className="add-button-container">
          <button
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
        <div className="modal-overlay">
          <form
            className="astrologer-modal"
            onSubmit={(e) => {
              e.preventDefault();
              addAstrologer();
            }}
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

            <label htmlFor="new-name">
              Astrologer name
            </label>

            <input
              id="new-name"
              type="text"
              placeholder="Enter astrologer name"
              value={newName}
              onChange={(e) =>
                setNewName(e.target.value)
              }
              required
            />

            <button
              type="submit"
              className="add-astrologer-button"
            >
              Add astrologer
            </button>
          </form>
        </div>
      )}

      {selectedAstrologer && (
        <div className="modal-overlay">
          <div className="astrologer-modal">
            <div className="modal-header">
              <h2>Review applicant</h2>

              <button
                aria-label="Close"
                onClick={() =>
                  setSelectedAstrologer(null)
                }
              >
                <X size={20} />
              </button>
            </div>

            <p>{selectedAstrologer.name}</p>
            <p>Approve this astrologer?</p>

            <button
              className="add-astrologer-button"
              onClick={approveAstrologer}
            >
              Approve astrologer
            </button>
          </div>
        </div>
      )}
    </div>
  );
}