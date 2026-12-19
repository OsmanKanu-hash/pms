// "Showing 1–10 of 23" with previous / next buttons. page is 1-based.
//   <Pagination page={page} pageSize={10} total={rows.length} onPageChange={setPage} label="Bird batch pages" />
import { ChevronLeft, ChevronRight } from "lucide-react";
import { formatNumber } from "../lib/format.js";

export default function Pagination({ page, pageSize, total, onPageChange, label = "Pages" }) {
  if (total === 0) return null;
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const first = (page - 1) * pageSize + 1;
  const last = Math.min(page * pageSize, total);

  return (
    <nav className="pagination" aria-label={label}>
      <span className="pagination-summary">
        Showing <strong>{formatNumber(first)}–{formatNumber(last)}</strong> of <strong>{formatNumber(total)}</strong>
      </span>
      {pageCount > 1 && (
        <div className="pagination-controls">
          <button type="button" className="icon-button" aria-label="Previous page" disabled={page <= 1} onClick={() => onPageChange(page - 1)}>
            <ChevronLeft size={16} aria-hidden="true" />
          </button>
          <span className="pagination-page" aria-current="page">Page {page} of {pageCount}</span>
          <button type="button" className="icon-button" aria-label="Next page" disabled={page >= pageCount} onClick={() => onPageChange(page + 1)}>
            <ChevronRight size={16} aria-hidden="true" />
          </button>
        </div>
      )}
    </nav>
  );
}
