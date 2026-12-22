// One note to read: its main advice "In short", then each paragraph under its
// own heading, with the previous and next notes at the end. Beside it are
// the pages of the app the note is about and the other notes. Opening a note
// moves focus to its heading, so screen readers start reading from there.
import { ArrowLeft, ArrowRight, BookOpen, CheckCircle2, ExternalLink, ListChecks } from "lucide-react";
import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../auth/AuthContext.jsx";
import Card from "../../components/Card.jsx";
import CardHeading from "../../components/CardHeading.jsx";
import { pageForArea } from "../../lib/navigation.js";
import { noteDetails, noteIcon, noteSections, noteTopic, readingMinutes } from "./noteMeta.js";

function PagerLink({ note, direction }) {
  if (!note) return <span className="guide-pager-gap" />;
  const isNext = direction === "next";
  return (
    <Link className={`guide-pager-link ${isNext ? "is-next" : ""}`.trim()} to={`?note=${note.id}`} data-topic={noteDetails(note.id).topic}>
      <span className="guide-pager-label">
        {!isNext && <ArrowLeft size={14} aria-hidden="true" />}
        {isNext ? "Next note" : "Previous note"}
        {isNext && <ArrowRight size={14} aria-hidden="true" />}
      </span>
      <span className="guide-pager-title">{note.title}</span>
    </Link>
  );
}

export default function NoteDetail({ note, notes }) {
  const { canRead } = useAuth();
  const headingRef = useRef(null);
  const Icon = noteIcon(note.id);
  const topic = noteTopic(note.id);
  const { points, related } = noteDetails(note.id);
  const sections = noteSections(note);
  const index = notes.findIndex((item) => item.id === note.id);
  const others = notes.filter((item) => item.id !== note.id);
  // Only pages this person can open are offered.
  const pages = related.filter((area) => canRead(area)).map(pageForArea).filter(Boolean);

  useEffect(() => {
    headingRef.current?.focus();
    window.scrollTo({ top: 0 });
  }, [note.id]);

  return (
    <div className="split-layout guide-reader">
      <article className="card guide-article" data-topic={topic.id}>
        <header className="guide-hero">
          <Link className="card-link guide-back" to="/notes">
            <ArrowLeft size={14} aria-hidden="true" />
            All notes
          </Link>
          <div className="guide-hero-main">
            <span className="guide-card-icon is-large"><Icon size={26} aria-hidden="true" /></span>
            <div>
              <span className="guide-topic">{topic.label}</span>
              <h2 ref={headingRef} tabIndex={-1}>{note.title}</h2>
              <p>{sections.length} parts · {readingMinutes(note)} min read</p>
            </div>
          </div>
        </header>

        <div className="guide-body">
          {points.length > 0 && (
            <section className="guide-points" aria-labelledby="guide-points-title">
              <h3 id="guide-points-title"><ListChecks size={16} aria-hidden="true" />In short</h3>
              <ul>
                {points.map((point) => (
                  <li key={point}><CheckCircle2 size={16} aria-hidden="true" />{point}</li>
                ))}
              </ul>
            </section>
          )}

          <div className="prose guide-prose">
            {sections.map((section, number) => (
              <section key={number}>
                {section.heading && (
                  <h3><span className="guide-step" aria-hidden="true">{number + 1}</span>{section.heading}</h3>
                )}
                <p>{section.text}</p>
              </section>
            ))}
          </div>

          <nav className="guide-pager" aria-label="More notes">
            <PagerLink note={notes[index - 1]} direction="previous" />
            <PagerLink note={notes[index + 1]} direction="next" />
          </nav>
        </div>
      </article>

      <div className="guide-aside">
        {pages.length > 0 && (
          <Card title={<CardHeading icon={ExternalLink}>Use it on the farm</CardHeading>} description="Where this note applies in the app.">
            <ul className="guide-related">
              {pages.map((page) => {
                const PageIcon = page.icon;
                return (
                  <li key={page.path}>
                    <Link to={page.path}>
                      <span className="guide-related-icon"><PageIcon size={16} aria-hidden="true" /></span>
                      <span className="guide-related-text">
                        <strong>{page.label}</strong>
                        <span>{page.description}</span>
                      </span>
                      <ArrowRight size={14} aria-hidden="true" />
                    </Link>
                  </li>
                );
              })}
            </ul>
          </Card>
        )}

        <Card title={<CardHeading icon={BookOpen} note={`${others.length}`}>More notes</CardHeading>}>
          <ul className="guide-more">
            {others.map((other) => {
              const OtherIcon = noteIcon(other.id);
              const otherTopic = noteTopic(other.id);
              return (
                <li key={other.id}>
                  <Link to={`?note=${other.id}`} data-topic={otherTopic.id}>
                    <span className="guide-more-icon"><OtherIcon size={16} aria-hidden="true" /></span>
                    <span className="guide-more-text">
                      <strong>{other.title}</strong>
                      <span>{otherTopic.label} · {readingMinutes(other)} min read</span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </Card>
      </div>
    </div>
  );
}
