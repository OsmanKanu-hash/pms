// Farming notes: a card for each note, and the chosen note on its own view.
// The chosen note is in the address (?note=hygiene), so the browser's back
// button returns to the list and a note can be opened in a new tab.
import { Link, useSearchParams } from "react-router-dom";
import NoteDetail from "./NoteDetail.jsx";
import { noteIcon, readingMinutes } from "./noteMeta.js";
import { notes } from "./notes.js";

export default function NotesPage() {
  const [params] = useSearchParams();
  const selected = notes.find((note) => note.id === params.get("note"));

  if (selected) return <NoteDetail note={selected} others={notes.filter((note) => note.id !== selected.id)} />;

  return (
    <ul className="note-cards">
      {notes.map((note) => {
        const Icon = noteIcon(note.id);
        return (
          <li key={note.id}>
            <Link className="note-card" to={`?note=${note.id}`}>
              <span className="note-card-icon"><Icon size={18} aria-hidden="true" /></span>
              <span className="note-card-title">{note.title}</span>
              <span className="note-card-excerpt">{note.body.split(/\n\s*\n/)[0]}</span>
              <span className="note-card-meta">{readingMinutes(note)} min read</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
