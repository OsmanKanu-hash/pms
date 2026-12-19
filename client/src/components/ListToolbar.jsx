// The bar above a list: search, an optional filter, "Clear filters" while
// either is in use, and anything passed as children on the right (e.g. a total).
// list comes from useListControls.
//
//   <ListToolbar list={list} searchLabel="Search batches"
//     filterLabel="Bird type" allLabel="All bird types" filterOptions={[{ value: "Layers", label: "Layers" }]} />
import SearchInput from "./SearchInput.jsx";

export default function ListToolbar({ list, searchLabel, filterLabel, allLabel, filterOptions, children }) {
  return (
    <div className="data-toolbar">
      <SearchInput label={searchLabel} value={list.search} onChange={list.setSearch} />
      {filterOptions && (
        <label className="toolbar-select">
          <span className="visually-hidden">{filterLabel}</span>
          <select value={list.filter} onChange={(event) => list.setFilter(event.target.value)}>
            <option value="">{allLabel}</option>
            {filterOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
          </select>
        </label>
      )}
      {list.isFiltering && <button className="ghost-button" type="button" onClick={list.clear}>Clear filters</button>}
      {children && <div className="data-toolbar-end">{children}</div>}
    </div>
  );
}
