// A search box with a magnifier icon and a clear button.
//   <SearchInput label="Search batches" value={search} onChange={setSearch} />
import { Search, X } from "lucide-react";

export default function SearchInput({ label, value, onChange, placeholder = label }) {
  return (
    <label className="search-input">
      <span className="visually-hidden">{label}</span>
      <Search size={16} aria-hidden="true" />
      <input type="search" value={value} placeholder={placeholder} onChange={(event) => onChange(event.target.value)} />
      {value && (
        <button type="button" aria-label="Clear search" onClick={() => onChange("")}>
          <X size={14} aria-hidden="true" />
        </button>
      )}
    </label>
  );
}
