// Lets a page put its buttons in the shared page header, to the right of the
// title, without the header knowing about each page:
//
//   <PageActions><button className="primary-button">Record eggs</button></PageActions>
//
// AppShell provides the header's action slot through PageActionsContext.
import { createContext, useContext } from "react";
import { createPortal } from "react-dom";

export const PageActionsContext = createContext(null);

export default function PageActions({ children }) {
  const slot = useContext(PageActionsContext);
  return slot ? createPortal(children, slot) : null;
}
