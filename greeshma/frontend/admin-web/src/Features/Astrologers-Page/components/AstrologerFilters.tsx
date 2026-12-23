import type {
  AstrologerFilter,
} from "../types/astrologer";

interface Props {
  activeFilter: AstrologerFilter;
  onFilterChange: (filter: AstrologerFilter) => void;
}

const filters: AstrologerFilter[] = [
  "All",
  "Active",
  "Pending verification",
  "Suspended",
];

export default function AstrologerFilters({
  activeFilter,
  onFilterChange,
}: Props) {
  return (
    <div className="filter-tabs">
      {filters.map((filter) => (
        <button
          key={filter}
          className={`filter-tab ${
            activeFilter === filter ? "active" : ""
          }`}
          aria-pressed={activeFilter === filter}
          onClick={() => onFilterChange(filter)}
        >
          {filter}
        </button>
      ))}
    </div>
  );
}