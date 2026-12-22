// Window-sized record pages (Birds, Eggs, Mortality, Vaccines, Feeding, Formula): on a wide, tall enough window the
// page fills it exactly and its table shows only the rows that fit, paging
// through the rest, so nothing scrolls. The page gets the "is-fit" class and
// an inline height; the layout rules are under .record-page.is-fit in
// components.css.
//
//   const [pageRef, tableAreaRef, fit, rowsThatFit] = useFitToWindow(loading);
//   const list = useListControls(rows, { pageSize: rowsThatFit ?? 10, ... });
//   <div ref={pageRef} className={`record-page ${fit ? "is-fit" : ""}`}
//     style={fit ? { height: fit.height, marginBottom: fit.marginBottom } : undefined}>
//     ... <div ref={tableAreaRef} className="record-table"><Table … /></div>
//
// fit is { height, marginBottom } or null (narrow or short windows scroll as
// usual); rowsThatFit is a number while fitting, otherwise null. watch re-measures
// when it changes (e.g. once loading ends and the page has its real layout).
// minRows is the fewest rows the table shows while fitting (5 unless a page
// asks otherwise; the layout leaves room for 5 on the shortest window that fits).
import { useLayoutEffect, useRef, useState } from "react";

const MIN_WIDTH = 1201; // narrower, the side cards move under the table
const MIN_HEIGHT = 560; // room for the totals and five rows (with the short-window spacing)
const BOTTOM_GAP = 20;
const MIN_ROWS = 5;
const ROW_HEIGHT = 64; // a table row when .record-table sets no --record-row-height (components.css)

export function useFitToWindow(watch, { minRows = MIN_ROWS } = {}) {
  const pageRef = useRef(null);
  const areaRef = useRef(null);
  const [fit, setFit] = useState(null);
  const [rows, setRows] = useState(null);

  useLayoutEffect(() => {
    const measure = () => {
      const page = pageRef.current;
      if (!page || window.innerWidth < MIN_WIDTH) return setFit(null);
      const top = page.getBoundingClientRect().top + window.scrollY;
      const frame = page.closest(".app-content-inner");
      const framePadding = frame ? parseFloat(getComputedStyle(frame).paddingBottom) || 0 : 0;
      const height = Math.floor(window.innerHeight - top - BOTTOM_GAP);
      if (height < MIN_HEIGHT) return setFit(null);
      // The negative margin cancels the page frame's bottom padding, leaving BOTTOM_GAP.
      return setFit({ height, marginBottom: BOTTOM_GAP - framePadding });
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [watch]);

  // A row's height does not depend on how many rows there are, so counting cannot loop.
  useLayoutEffect(() => {
    const area = areaRef.current;
    if (!fit || !area) return setRows(null);
    const count = () => {
      // Room above the first row: the header and any border above the table.
      const body = area.querySelector("tbody");
      const head = body ? body.getBoundingClientRect().top - area.getBoundingClientRect().top : 44;
      const rowHeight = parseFloat(getComputedStyle(area).getPropertyValue("--record-row-height")) || ROW_HEIGHT;
      setRows(Math.max(minRows, Math.floor((area.clientHeight - head) / rowHeight)));
    };
    count();
    const observer = new ResizeObserver(count);
    observer.observe(area);
    return () => observer.disconnect();
  }, [fit, minRows]);

  return [pageRef, areaRef, fit, fit ? rows : null];
}

// How many items of a list fit in its box while the page is window-sized
// (null otherwise, to show them all). itemHeight includes the gap after an item.
// reserve is room kept under the items (e.g. for a "+2 more" link) when not
// all of them fit; total is how many items there are.
export function useItemsThatFit(fit, itemHeight, { reserve = 0, total = Infinity } = {}) {
  const ref = useRef(null);
  const [count, setCount] = useState(null);
  useLayoutEffect(() => {
    const box = ref.current;
    if (!fit || !box) return setCount(null);
    const measure = () => {
      const all = Math.floor((box.clientHeight + 8) / itemHeight);
      setCount(all >= total ? all : Math.max(1, Math.floor((box.clientHeight + 8 - reserve) / itemHeight)));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(box);
    return () => observer.disconnect();
  }, [fit, itemHeight, reserve, total]);
  return [ref, count];
}
