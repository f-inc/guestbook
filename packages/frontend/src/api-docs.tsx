"use client";
import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { CodeBlock } from "../../../app/api-docs/code-block";
import styles from "../../../app/api-docs/page.module.css";
import { GuestbookLink } from "./runtime";

const chapters = [
  { heading: "Authentication", id: "authentication", title: "Authenticate your requests", label: "Authentication" },
  { heading: "Setup and administration", id: "administration", title: "Manage integration access", label: "Key management" },
  { heading: "GET /events", id: "events", title: "List events", label: "List events", endpoint: "/events", source: "Indexed catalog", summary: "Discover events and their sync freshness." },
  { heading: "GET /events/{eventId}/guests", id: "event-guests", title: "Get an event’s guests", label: "Event guests", endpoint: "/events/{eventId}/guests", source: "Live from Luma", summary: "Read registrations, approvals, and check-ins." },
  { heading: "GET /people/{personId}/events", id: "person-events", title: "Get a person’s event history", label: "Person history", endpoint: "/people/{personId}/events", source: "Guestbook index", summary: "Find one person’s indexed event memberships." },
  { heading: "Pagination and errors", id: "pagination", title: "Pagination & errors", label: "Pagination & errors" },
];

export default function ApiDocs({ guide, origin, className = "", titleClassName = "", brandLabel = "API reference" }: { guide: string; origin: string; className?: string; titleClassName?: string; brandLabel?: string }) {
  const publicOrigin = new URL(origin);
  const local = process.env.NODE_ENV === "development" && publicOrigin.protocol === "http:" && ["localhost", "127.0.0.1", "[::1]"].includes(publicOrigin.hostname);
  if ((!local && publicOrigin.protocol !== "https:") || publicOrigin.username || publicOrigin.password || publicOrigin.pathname !== "/" || publicOrigin.search || publicOrigin.hash) throw Error("Configure a public Guestbook origin.");
  origin = publicOrigin.origin;
  const sections = new Map(guide.split(/^## /m).slice(1).map(section => {
    const newline = section.indexOf("\n");
    return [section.slice(0, newline).trim(), section.slice(newline + 1).trim()];
  }));
  return <main className={`${styles.page} ${className}`}>
    <GuestbookLink className={styles.skip} href="#reference">Skip to API reference</GuestbookLink>
    <header className={styles.header}>
      <GuestbookLink href="/" className={styles.wordmark}>Guestbook<span> / Developers</span></GuestbookLink>
      <GuestbookLink className={styles.button} href="/admin">Manage API keys <span aria-hidden="true">↗</span></GuestbookLink>
    </header>
    <div className={styles.hero}>
      <div><p className={styles.eyebrow}>INTEGRATION API <span>v1 · Read only</span></p>
        <h1 className={titleClassName}>Your events.<br />Connected.</h1>
        <p className={styles.lead}>Bring events, guest lists, and person history into the tools you already use.</p>
        <p className={styles.description}>Public documentation. Authenticated data. Every request respects your API key’s permissions and event access.</p>
      </div>
      <div className={styles.quickstart}>
        <p className={styles.eyebrow}>YOUR FIRST REQUEST</p><h2>Start with your event list.</h2>
        <p>Create a key in <GuestbookLink href="/admin">API management</GuestbookLink>, save it on your server, then make a request.</p>
        <CodeBlock>{`curl '${origin}/api/v1/events?limit=10' \\\n  -H "Authorization: Bearer $GUESTBOOK_API_KEY"`}</CodeBlock>
        <p className={styles.caption}>Never put integration keys in browser JavaScript.</p>
      </div>
    </div>
    <div className={styles.base}><span>BASE URL</span><code>{origin}/api/v1</code></div>
    <div className={styles.overview} aria-label="Choose an endpoint">
      {chapters.filter(chapter => chapter.endpoint).map(chapter => <GuestbookLink href={`#${chapter.id}`} className={styles.card} key={chapter.id}>
        <span className={styles.cardTop}><span className={styles.badge}>GET</span><span aria-hidden="true">↘</span></span>
        <h2>{chapter.title}</h2><p>{chapter.summary}</p><span className={styles.caption}>{chapter.source}</span>
      </GuestbookLink>)}
    </div>
    <div className={styles.layout} id="reference">
      <aside className={styles.sidebar}><nav aria-label="API documentation"><p className={styles.eyebrow}>ON THIS PAGE</p>
        {chapters.map(chapter => <GuestbookLink href={`#${chapter.id}`} key={chapter.id}>{chapter.label}</GuestbookLink>)}
      </nav><p className={styles.sidebarNote}>Looking for someone’s history? Start with <GuestbookLink href="#person-events">Person history</GuestbookLink>.</p></aside>
      <article className={styles.reference}>
        {chapters.map(chapter => {
          const content = sections.get(chapter.heading);
          if (!content) throw new Error(`Missing API documentation section: ${chapter.heading}`);
          const body = <Markdown remarkPlugins={[remarkGfm]} components={{
            pre: ({ children }) => <CodeBlock>{children}</CodeBlock>,
            table: ({ children }) => <div className={styles.tableScroll}><table>{children}</table></div>,
          }}>{content}</Markdown>;
          return <section id={chapter.id} key={chapter.id} className={styles.chapter}>
            <>
              <h2 className={titleClassName}>{chapter.title}</h2>
              {chapter.endpoint && <div className={styles.endpoint}><span className={styles.badge}>GET</span><code>{chapter.endpoint}</code><span className={styles.source}>{chapter.source}</span></div>}
              <div className={styles.prose}>{body}</div>
            </>
          </section>;
        })}
      </article>
    </div>
    <footer className={styles.footer}><GuestbookLink href="/">Guestbook</GuestbookLink><span>{brandLabel}</span><GuestbookLink href="/admin">Manage API keys ↗</GuestbookLink></footer>
  </main>;
}
