import { Search, SlidersHorizontal } from "lucide-react";

interface Props {
  search: string;
  onSearchChange: (value: string) => void;
  onFilterClick: () => void;
  showFilters: boolean;
}

export default function AstrologerSearch({
  search,
  onSearchChange,
  onFilterClick,
  showFilters,
}: Props) {
  return (
    <div className="search-section">
      <div className="search-box">
        <Search size={18} />

        <input
          type="search"
          placeholder="Search astrologers..."
          aria-label="Search astrologers"
          value={search}
          onChange={(e) =>
            onSearchChange(e.target.value)
          }
        />
      </div>

      <button
        className="filter-icon"
        onClick={onFilterClick}
        aria-label="Sorting options"
        aria-expanded={showFilters}
      >
        <SlidersHorizontal size={18} />
      </button>
    </div>
  );
}