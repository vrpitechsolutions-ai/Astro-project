import type {
  AstrologerFilter,
  AstrologerStatusCounts,
} from "../types/astrologer";

interface Props {
  activeFilter: AstrologerFilter;
  statusCounts: AstrologerStatusCounts;
  onFilterChange: (filter: AstrologerFilter) => void;
}

const filters: AstrologerFilter[] = [
  "All",
  "Active",
  "Pending verification",
  "Suspended",
  "Rejected",
  "Inactive",
];

export default function AstrologerFilters({
  activeFilter,
  statusCounts,
  onFilterChange,
}: Props) {
  return (
    <div className="filter-tabs" role="group" aria-label="Filter astrologers by status">
      {filters.map((filter) => {
        const active = activeFilter === filter;
        return (
          <button
            key={filter}
            type="button"
            className={`filter-tab ${active ? "active" : ""}`}
            aria-pressed={active}
            onClick={() => onFilterChange(filter)}
          >
            <span>{filter}</span>
            <span className="filter-tab-count tabular-nums">
              {statusCounts[filter]}
            </span>
          </button>
        );
      })}
    </div>
  );
}
