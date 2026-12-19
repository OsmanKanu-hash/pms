// Search, one filter and paging for a list on screen.
//
//   const list = useListControls(records, {
//     matches: (record, query, filter) => (!filter || record.batchId === filter) && record.cause.toLowerCase().includes(query),
//   });
//   list.visible   the rows for the current page
//   list.filtered  every row that matches (for totals and the pagination count)
//
// query arrives trimmed and lower-cased. Changing the search or filter goes back to page 1.
import { useMemo, useState } from "react";

export function useListControls(items, { matches, pageSize = 10 }) {
  const [search, setSearchValue] = useState("");
  const [filter, setFilterValue] = useState("");
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query && !filter) return items;
    return items.filter((item) => matches(item, query, filter));
    // matches is usually an inline function; the list only needs to change when its inputs do.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items, search, filter]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, pageCount);

  return {
    search,
    filter,
    page: currentPage,
    pageSize,
    filtered,
    visible: filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize),
    isFiltering: Boolean(search.trim() || filter),
    setSearch: (value) => { setSearchValue(value); setPage(1); },
    setFilter: (value) => { setFilterValue(value); setPage(1); },
    setPage,
    clear: () => { setSearchValue(""); setFilterValue(""); setPage(1); },
  };
}
