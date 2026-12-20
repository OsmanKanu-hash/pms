// A dropdown that replaces the browser's own <select>, so the open list can
// match the app: a rounded panel with a soft shadow, a green highlight and a
// check beside the chosen option, the same in every browser.
//
//   <Select label="Bird type" value={type} onChange={(event) => setType(event.target.value)}
//     options={[{ value: "", label: "All bird types" }, { value: "Layers", label: "Layers" }]} />
//
//   value     the chosen option's value
//   onChange  called with { target: { value, name } } like a native select's
//             change event, so form helpers such as field("role") work as before
//   options   [{ value, label, disabled? }]
//   label     names the dropdown for screen readers ("Bird type")
//   icon      an optional lucide icon shown at the start of the button
//   placeholder  shown when no option matches value
// Other props (id, aria-invalid, aria-describedby from <Field>) go on the button.
//
// Keyboard: on the button, Enter, Space or the arrow keys open the list. In the
// list, the arrow keys, Home, End, Page Up and Page Down move, typing letters
// jumps to a match, Enter or Space chooses, Escape closes, and Tab closes and
// moves on. The list is drawn in the page's top layer (a portal on <body>), so
// a card or dialog cannot cut it off, and it opens upwards when there is more
// room above.
import { Check, ChevronDown } from "lucide-react";
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

const MENU_GAP = 6; // between the button and the list
const EDGE = 8; // kept clear at the window's edges
const MAX_HEIGHT = 320;

export default function Select({
  value, onChange, options = [], label, icon: Icon, placeholder = "Choose…", disabled = false, name, className = "", ...buttonProps
}) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [place, setPlace] = useState(null);
  const buttonRef = useRef(null);
  const listRef = useRef(null);
  const typed = useRef({ text: "", at: 0 });
  const listId = useId();
  const optionId = (index) => `${listId}-option-${index}`;

  const selectedIndex = options.findIndex((option) => String(option.value) === String(value ?? ""));
  const selected = options[selectedIndex];
  const enabled = (index) => index >= 0 && index < options.length && !options[index].disabled;

  // The next option that can be chosen from `from`, stepping by `step`.
  const step = (from, by) => {
    let index = from;
    for (let tries = 0; tries < options.length; tries += 1) {
      index = Math.min(options.length - 1, Math.max(0, index + by));
      if (enabled(index)) return index;
      if (index === 0 || index === options.length - 1) break;
    }
    return enabled(from) ? from : -1;
  };
  const first = () => step(-1, 1);
  const last = () => step(options.length, -1);

  const close = useCallback((returnFocus = true) => {
    setOpen(false);
    setPlace(null);
    if (returnFocus) buttonRef.current?.focus();
  }, []);

  const openList = (start = selectedIndex) => {
    if (disabled || !options.length) return;
    setActive(enabled(start) ? start : first());
    setOpen(true);
  };

  const choose = (index) => {
    if (!enabled(index)) return;
    close();
    const option = options[index];
    if (String(option.value) !== String(value ?? "")) {
      const target = { value: option.value, name };
      onChange?.({ target, currentTarget: target });
    }
  };

  // Typing letters jumps to the next option starting with them.
  const typeAhead = (key) => {
    const now = Date.now();
    const text = (now - typed.current.at > 700 ? "" : typed.current.text) + key.toLowerCase();
    typed.current = { text, at: now };
    const start = Math.max(active, 0);
    const order = [...options.keys()].map((offset) => (start + (text.length === 1 ? 1 : 0) + offset) % options.length);
    return order.find((index) => enabled(index) && String(options[index].label).toLowerCase().startsWith(text)) ?? -1;
  };

  // Place the list under the button (or above it, when there is more room
  // there), no narrower than the button and inside the window.
  const position = useCallback(() => {
    const button = buttonRef.current;
    const list = listRef.current;
    if (!button || !list) return;
    const box = button.getBoundingClientRect();
    const natural = Math.min(list.scrollHeight, MAX_HEIGHT);
    const below = window.innerHeight - box.bottom - MENU_GAP - EDGE;
    const above = box.top - MENU_GAP - EDGE;
    const goUp = below < Math.min(natural, 200) && above > below;
    const maxHeight = Math.max(120, Math.min(MAX_HEIGHT, goUp ? above : below));
    const width = Math.max(list.offsetWidth, box.width);
    const left = Math.max(EDGE, Math.min(box.left, window.innerWidth - width - EDGE));
    const top = goUp ? box.top - MENU_GAP - Math.min(natural, maxHeight) : box.bottom + MENU_GAP;
    setPlace({ top, left, minWidth: box.width, maxHeight, up: goUp });
  }, []);

  useLayoutEffect(() => {
    if (!open) return undefined;
    position();
    const onMove = () => position();
    window.addEventListener("resize", onMove);
    window.addEventListener("scroll", onMove, true);
    return () => {
      window.removeEventListener("resize", onMove);
      window.removeEventListener("scroll", onMove, true);
    };
  }, [open, position]);

  // Move focus into the list once it is placed (a hidden list cannot take focus).
  const placed = Boolean(place);
  useEffect(() => {
    if (open && placed && document.activeElement !== listRef.current) listRef.current?.focus({ preventScroll: true });
  }, [open, placed]);

  // A press anywhere else closes the list.
  useEffect(() => {
    if (!open) return undefined;
    const onPointerDown = (event) => {
      if (buttonRef.current?.contains(event.target) || listRef.current?.contains(event.target)) return;
      close(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open, close]);

  // Keep the highlighted option in view.
  useEffect(() => {
    if (open && active >= 0) document.getElementById(optionId(active))?.scrollIntoView({ block: "nearest" });
    // optionId only depends on listId, which never changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, active, place]);

  const onButtonKeyDown = (event) => {
    if (["ArrowDown", "ArrowUp"].includes(event.key)) {
      event.preventDefault();
      openList(event.key === "ArrowUp" && selectedIndex < 0 ? last() : selectedIndex);
    } else if (event.key.length === 1 && event.key !== " " && !event.ctrlKey && !event.metaKey && !event.altKey) {
      const match = typeAhead(event.key);
      if (match >= 0) openList(match);
    }
  };

  const onListKeyDown = (event) => {
    // Each move works from the latest highlight, so fast key repeats are not lost.
    const moves = {
      ArrowDown: (current) => step(current, 1),
      ArrowUp: (current) => step(current, -1),
      Home: first,
      End: last,
      PageDown: (current) => step(Math.min(options.length - 1, current + 4), 1),
      PageUp: (current) => step(Math.max(0, current - 4), -1),
    };
    if (moves[event.key]) {
      event.preventDefault();
      setActive((current) => moves[event.key](current));
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      choose(active);
    } else if (event.key === "Escape") {
      // Stop here, so a dialog around the dropdown stays open.
      event.preventDefault();
      event.stopPropagation();
      close();
    } else if (event.key === "Tab") {
      close();
    } else if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
      const match = typeAhead(event.key);
      if (match >= 0) setActive(match);
    }
  };

  const shown = selected ? selected.label : placeholder;

  return (
    <>
      <button
        {...buttonProps}
        ref={buttonRef}
        type="button"
        className={["select-button", className].filter(Boolean).join(" ")}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-label={label ? `${label}: ${shown}` : buttonProps["aria-label"]}
        disabled={disabled}
        onClick={() => (open ? close() : openList())}
        onKeyDown={onButtonKeyDown}
      >
        {Icon && <Icon className="select-button-icon" size={16} aria-hidden="true" />}
        <span className={`select-button-text ${selected ? "" : "is-placeholder"}`.trim()}>{shown}</span>
        <ChevronDown className="select-button-chevron" size={16} aria-hidden="true" />
      </button>
      {open && createPortal(
        <ul
          ref={listRef}
          id={listId}
          role="listbox"
          tabIndex={-1}
          aria-label={label}
          aria-activedescendant={active >= 0 ? optionId(active) : undefined}
          className={`select-menu ${place?.up ? "is-up" : ""}`.trim()}
          style={place ? { top: place.top, left: place.left, minWidth: place.minWidth, maxHeight: place.maxHeight } : { top: 0, left: 0, visibility: "hidden" }}
          onKeyDown={onListKeyDown}
        >
          {options.map((option, index) => (
            <li
              key={`${option.value}-${index}`}
              id={optionId(index)}
              role="option"
              aria-selected={index === selectedIndex}
              aria-disabled={option.disabled || undefined}
              className={[
                "select-option",
                index === active && "is-active",
                index === selectedIndex && "is-selected",
                option.disabled && "is-disabled",
              ].filter(Boolean).join(" ")}
              // Keep focus in the list while pressing, so the click lands.
              onMouseDown={(event) => event.preventDefault()}
              onPointerMove={() => enabled(index) && active !== index && setActive(index)}
              onClick={() => choose(index)}
            >
              <span className="select-option-text">{option.label}</span>
              {index === selectedIndex && <Check className="select-option-check" size={16} aria-hidden="true" />}
            </li>
          ))}
        </ul>,
        document.body,
      )}
    </>
  );
}
