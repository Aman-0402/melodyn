import { Search, X } from "lucide-react";

export function SearchBar({ value, onChange, autoFocus }) {
  return (
    <label className="search">
      <Search size={20} aria-hidden />
      <input type="search" value={value} onChange={(e) => onChange(e.target.value)} placeholder="Songs, artists, albums" autoFocus={autoFocus} enterKeyHint="search" autoComplete="off" spellCheck="false" aria-label="Search your songs" />
      {value && (
        <button type="button" className="icon" onClick={() => onChange("")} aria-label="Clear search">
          <X size={18} aria-hidden />
        </button>
      )}
    </label>
  );
}
