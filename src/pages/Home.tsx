import { useEffect, useState } from "react";
import EmptyState from "../components/EmptyState";
import schedule from "../assets/schedule.webp";
import {
  fetchList,
  fetchSettings,
  type Announcement,
  type Assignment,
} from "../lib/api";
import {
  DEFAULT_CALENDAR_EMBED_URL,
  DISTRICT_CALENDARS_URL,
  SCHOOL_EVENTS_URL,
  SCHOOL_NAME,
  SCHOOL_URL,
} from "../lib/content";

export default function Home() {
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [announcementsOffline, setAnnouncementsOffline] = useState(false);
  const [assignmentsOffline, setAssignmentsOffline] = useState(false);
  const [calendarUrl, setCalendarUrl] = useState(DEFAULT_CALENDAR_EMBED_URL);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      const [announcementData, assignmentData, settings] = await Promise.all([
        fetchList<Announcement>("/api/announcements"),
        fetchList<Assignment>("/api/assignments"),
        fetchSettings(),
      ]);

      if (cancelled) return;
      setAnnouncements(announcementData.items);
      setAssignments(assignmentData.items);
      setAnnouncementsOffline(!announcementData.dbConnected);
      setAssignmentsOffline(!assignmentData.dbConnected);
      if (settings.calendarEmbedUrl) {
        setCalendarUrl(settings.calendarEmbedUrl);
      }
      setLoading(false);
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="page">
      <section className="hero">
        <p className="eyebrow">6th Grade Classroom</p>
        <h1>Welcome to Mr. McQueen's Class</h1>
        <p className="lede">
          Empowering students through education at{" "}
          <a href={SCHOOL_URL} target="_blank" rel="noreferrer">
            {SCHOOL_NAME}
          </a>
          .
        </p>
        <div className="hero-actions">
          <a className="button" href={SCHOOL_URL} target="_blank" rel="noreferrer">
            Visit {SCHOOL_NAME}
          </a>
          <a className="button secondary" href="/resources">
            Classroom resources
          </a>
        </div>
      </section>

      <div className="home-grid">
        <section className="card">
          <h2>Announcements</h2>
          {loading ? (
            <p>Loading announcements…</p>
          ) : announcements.length === 0 ? (
            <EmptyState
              title="No announcements right now"
              detail={
                announcementsOffline
                  ? "Classroom updates will appear here once the school database is back online."
                  : "Check back soon for the latest class news."
              }
            />
          ) : (
            <ul className="stack-list">
              {announcements.map((item) => (
                <li key={item.id}>{item.text}</li>
              ))}
            </ul>
          )}
        </section>

        <section className="card calendar-card">
          <div className="card-heading">
            <h2>School Calendar</h2>
            <p>
              Juniper Basin Elementary parent calendar. Also see{" "}
              <a href={SCHOOL_EVENTS_URL} target="_blank" rel="noreferrer">
                school events
              </a>{" "}
              and{" "}
              <a href={DISTRICT_CALENDARS_URL} target="_blank" rel="noreferrer">
                district calendars
              </a>
              .
            </p>
          </div>
          <iframe
            className="calendar-frame"
            src={calendarUrl}
            title="Juniper Basin Elementary calendar"
            loading="lazy"
          />
        </section>

        <section className="card">
          <h2>Assignments</h2>
          {loading ? (
            <p>Loading assignments…</p>
          ) : assignments.length === 0 ? (
            <EmptyState
              title="No assignments posted"
              detail={
                assignmentsOffline
                  ? "Assignments will show up here after the classroom database is connected."
                  : "There are no current assignments listed."
              }
            />
          ) : (
            <ul className="stack-list">
              {assignments.map((item) => (
                <li key={item.id}>{item.text}</li>
              ))}
            </ul>
          )}
        </section>

        <section className="card schedule-card">
          <h2>Class Schedule</h2>
          <img src={schedule} alt="Mr. McQueen's weekly class schedule" />
        </section>
      </div>
    </div>
  );
}
