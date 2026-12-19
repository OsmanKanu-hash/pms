// One note to read, with the other notes listed beside it.
// A blank line in a note's text starts a new paragraph. Opening a note moves
// focus to its heading, so screen readers start reading from there.
import { ArrowLeft } from "lucide-react";
import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import Card from "../../components/Card.jsx";
import { noteIcon, readingMinutes } from "./noteMeta.js";

export default function NoteDetail({ note, others }) {
  const headingRef = useRef(null);
  const paragraphs = note.body.split(/\n\s*\n/).filter((text) => text.trim());
  const Icon = noteIcon(note.id);

  useEffect(() => {
    headingRef.current?.focus();
    window.scrollTo({ top: 0 });
  }, [note.id]);

  return (
    <div className="split-layout">
      <article className="card note-article">
        <Link className="card-link note-back" to="/notes">
          <ArrowLeft size={14} aria-hidden="true" />
          All notes
        </Link>
        <header className="note-article-header">
          <span className="note-card-icon"><Icon size={20} aria-hidden="true" /></span>
          <div>
            <h2 ref={headingRef} tabIndex={-1}>{note.title}</h2>
            <p>{readingMinutes(note)} min read</p>
          </div>
        </header>
        <div className="prose">
          {paragraphs.map((text, index) => <p key={index}>{text.trim()}</p>)}
        </div>
      </article>

      <Card title="More notes">
        <ul className="note-links">
          {others.map((other) => {
            const OtherIcon = noteIcon(other.id);
            return (
              <li key={other.id}>
                <Link to={`?note=${other.id}`}>
                  <OtherIcon size={16} aria-hidden="true" />
                  <span>{other.title}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </Card>
    </div>
  );
}
