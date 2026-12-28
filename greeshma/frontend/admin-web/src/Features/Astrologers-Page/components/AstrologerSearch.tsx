import { useEffect, useRef, useState } from "react";
import { Search, SlidersHorizontal } from "lucide-react";
import type { AstrologerSortOption } from "../types/astrologer";

interface Props {
  search: string;
  onSearchChange: (value: string) => void;
  sortOption: AstrologerSortOption;
  onSortChange: (value: AstrologerSortOption) => void;
  disabled?: boolean;
}

const SORT_OPTIONS: {
  value: Exclude<AstrologerSortOption, "default">;
  label: string;
}[] = [
  { value: "highest-rating", label: "Highest Rating" },
  { value: "lowest-rating", label: "Lowest Rating" },
];

export default function AstrologerSearch({
  search,
  onSearchChange,
  sortOption,
  onSortChange,
  disabled = false,
}: Props) {
  const [isOpen, setIsOpen] = useState(false);
  const [draftSort, setDraftSort] = useState<AstrologerSortOption>(sortOption);
  const menuWrapRef = useRef<HTMLDivElement>(null);

  const appliedCount = !disabled && sortOption !== "default" ? 1 : 0;

  useEffect(() => {
    setDraftSort(sortOption);
  }, [sortOption]);

  useEffect(() => {
    if (disabled) {
      setIsOpen(false);
      setDraftSort("default");
    }
  }, [disabled]);

  useEffect(() => {
    if (!isOpen) return;

    const handleOutsideClick = (event: MouseEvent) => {
      if (
        menuWrapRef.current &&
        !menuWrapRef.current.contains(event.target as Node)
      ) {
        setDraftSort(sortOption);
        setIsOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setDraftSort(sortOption);
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleOutsideClick);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, sortOption]);

  function handleToggleTrigger() {
    if (disabled) return;
    if (!isOpen) {
      setDraftSort(sortOption);
    } else {
      setDraftSort(sortOption);
    }
    setIsOpen((prev) => !prev);
  }

  function handleToggleOption(value: Exclude<AstrologerSortOption, "default">) {
    if (disabled) return;
    setDraftSort((prev) => (prev === value ? "default" : value));
  }

  function handleReset() {
    if (disabled) return;
    setDraftSort("default");
    onSortChange("default");
    setIsOpen(false);
  }

  function handleApply() {
    if (disabled) return;
    onSortChange(draftSort);
    setIsOpen(false);
  }

  return (
    <div className="search-section">
      <div className="search-box">
        <Search size={18} />

        <input
          type="search"
          placeholder="Search astrologers..."
          aria-label="Search astrologers"
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
        />
      </div>

      <div className="filter-menu-wrap" ref={menuWrapRef}>
        <button
          type="button"
          className={`filter-icon ${
            appliedCount > 0 ? "filter-icon--active" : ""
          } ${disabled ? "filter-icon--disabled" : ""}`}
          aria-label={
            appliedCount > 0
              ? `Sort filters (${appliedCount} applied)`
              : "Sort options"
          }
          aria-haspopup="dialog"
          aria-expanded={!disabled && isOpen}
          aria-disabled={disabled}
          disabled={disabled}
          title={
            disabled
              ? "Sorting is disabled on Pending verification"
              : "Sort options"
          }
          onClick={handleToggleTrigger}
        >
          <SlidersHorizontal size={18} aria-hidden="true" />
          {appliedCount > 0 && (
            <span className="filter-count-badge tabular-nums">
              {appliedCount}
            </span>
          )}
        </button>

        {isOpen && !disabled && (
          <div
            className="filter-menu"
            role="dialog"
            aria-label="Sort astrologers"
          >
            <div className="filter-checkbox-list">
              {SORT_OPTIONS.map((option) => {
                const checked = draftSort === option.value;
                return (
                  <label
                    key={option.value}
                    className={`filter-checkbox-row ${
                      checked ? "filter-checkbox-row--checked" : ""
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => handleToggleOption(option.value)}
                    />
                    <span>{option.label}</span>
                  </label>
                );
              })}
            </div>

            <div className="filter-menu-footer">
              <button
                type="button"
                className="filter-reset-btn"
                onClick={handleReset}
              >
                Reset
              </button>
              <button
                type="button"
                className="filter-apply-btn"
                onClick={handleApply}
              >
                Apply
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
