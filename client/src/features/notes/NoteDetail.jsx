import { ArrowLeft } from "lucide-react";

// A blank line in a note's text starts a new paragraph.
export default function NoteDetail({ note, onBack }) {
  const paragraphs = note.body.split(/\n\s*\n/).filter((text) => text.trim());
  return (
    <article className="note-detail">
      <button className="secondary-button" type="button" onClick={onBack}>
        <ArrowLeft size={18} />
        Back to notes
      </button>
      <h3>{note.title}</h3>
      {paragraphs.map((text, index) => (
        <p key={index}>{text.trim()}</p>
      ))}
    </article>
  );
}
