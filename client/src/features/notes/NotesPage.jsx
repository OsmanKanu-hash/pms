// Farming notes: every note as a card in one grid (three to a row on a
// laptop, so the list fits without scrolling), with a search and a topic
// filter, and the chosen note on its own view. The chosen note is in the
// address (?note=hygiene), so the browser's back button returns to the list
// and a note can be opened in a new tab.
import { ArrowRight, BookOpen, SearchX } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import EmptyState from "../../components/EmptyState.jsx";
import ListToolbar from "../../components/ListToolbar.jsx";
import { useListControls } from "../../hooks/useListControls.js";
import NoteDetail from "./NoteDetail.jsx";
import { TOPICS, noteDetails, noteIcon, noteSections, noteTopic, readingMinutes } from "./noteMeta.js";
import { notes } from "./notes.js";

// A note matches a search on its title, text, topic or part headings.
// The notes in the order they are shown: by topic, then as listed in notes.js.
// The previous and next links on a note follow the same order.
const ordered = TOPICS.flatMap((topic) => notes.filter((note) => noteDetails(note.id).topic === topic.id));

const searchText = (note) => [note.title, note.body, noteTopic(note.id).label, ...noteDetails(note.id).sections].join(" ").toLowerCase();

export default function NotesPage() {
  const [params] = useSearchParams();
  const selected = ordered.find((note) => note.id === params.get("note"));
  const list = useListControls(ordered, {
    pageSize: ordered.length,
    matches: (note, query, topic) => (!topic || noteDetails(note.id).topic === topic) && (!query || searchText(note).includes(query)),
  });

  if (selected) return <NoteDetail note={selected} notes={ordered} />;

  return (
    <div className="page-stack guide-page">
      <div className="card card-flush guide-toolbar">
        <ListToolbar list={list} searchLabel="Search notes" filterLabel="Topic" allLabel="All topics"
          filterOptions={TOPICS.map((topic) => ({ value: topic.id, label: topic.label }))}>
          <span className="guide-count">
            <BookOpen size={15} aria-hidden="true" />
            {list.isFiltering ? `${list.filtered.length} of ${notes.length} notes` : `${notes.length} notes`}
          </span>
        </ListToolbar>
      </div>

      {list.filtered.length === 0 ? (
        <div className="card">
          <EmptyState icon={SearchX} title="No matching notes" description="Try a different word or topic."
            action={<button className="secondary-button" type="button" onClick={list.clear}>Clear filters</button>} />
        </div>
      ) : (
        <ul className="guide-grid" aria-label="Notes">
          {list.filtered.map((note) => {
            const Icon = noteIcon(note.id);
            const topic = noteTopic(note.id);
            const parts = noteSections(note);
            return (
              <li key={note.id}>
                <Link className="guide-card" to={`?note=${note.id}`} data-topic={topic.id}>
                  <span className="guide-card-cover">
                    <span className="guide-card-icon"><Icon size={20} aria-hidden="true" /></span>
                    <span className="guide-topic">{topic.label}</span>
                  </span>
                  <span className="guide-card-body">
                    <span className="guide-card-title">{note.title}</span>
                    <span className="guide-card-excerpt">{parts[0]?.text}</span>
                  </span>
                  <span className="guide-card-foot">
                    <span>{parts.length} parts · {readingMinutes(note)} min read</span>
                    <span className="guide-card-read">Read <ArrowRight size={14} aria-hidden="true" /></span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
