import { useState } from "react";
import { BookOpen } from "lucide-react";
import Module from "../../components/Module.jsx";
import NoteDetail from "./NoteDetail.jsx";
import { notes } from "./notes.js";

export default function NotesPage() {
  const [selectedId, setSelectedId] = useState(null);
  const selected = notes.find((note) => note.id === selectedId);

  return (
    <Module title="Poultry Farming Notes" icon={BookOpen}>
      {selected ? (
        <NoteDetail note={selected} onBack={() => setSelectedId(null)} />
      ) : (
        <div className="notes-grid">
          {notes.map((note) => (
            <button className="note" key={note.id} type="button" onClick={() => setSelectedId(note.id)}>
              <h3>{note.title}</h3>
              <p>{note.body}</p>
            </button>
          ))}
        </div>
      )}
    </Module>
  );
}
