import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
  adminRequest,
  fetchAdminStatus,
  type AdminStatus,
  type Announcement,
  type Assignment,
  type ResourceCard,
} from "../lib/api";
import { DEFAULT_CALENDAR_EMBED_URL, RESOURCE_CATEGORIES } from "../lib/content";

type Tab = "announcements" | "assignments" | "resources" | "calendar";

const emptyResource = {
  title: "",
  description: "",
  internalLink: "",
  externalLink: "",
  externalLinkTitle: "",
  photo: "",
  iframe: "",
  type: "student",
};

export default function Admin() {
  const [status, setStatus] = useState<AdminStatus | null>(null);
  const [unauthorized, setUnauthorized] = useState(false);
  const [tab, setTab] = useState<Tab>("announcements");
  const [message, setMessage] = useState("");
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [resources, setResources] = useState<ResourceCard[]>([]);
  const [calendarEmbedUrl, setCalendarEmbedUrl] = useState(
    DEFAULT_CALENDAR_EMBED_URL,
  );
  const [announcementText, setAnnouncementText] = useState("");
  const [assignmentText, setAssignmentText] = useState("");
  const [resourceForm, setResourceForm] = useState(emptyResource);
  const [editingAnnouncement, setEditingAnnouncement] = useState<number | null>(
    null,
  );
  const [editingAssignment, setEditingAssignment] = useState<number | null>(null);
  const [editingResource, setEditingResource] = useState<number | null>(null);

  const dbReady = Boolean(status?.dbConnected);

  const loadAll = async () => {
    const nextStatus = await fetchAdminStatus();
    if (!nextStatus) {
      setUnauthorized(true);
      return;
    }
    setUnauthorized(false);
    setStatus(nextStatus);

    if (!nextStatus.dbConnected) {
      setAnnouncements([]);
      setAssignments([]);
      setResources([]);
      return;
    }

    const [ann, asg, res, settings] = await Promise.all([
      adminRequest<{ items: Announcement[] }>("/api/admin/announcements"),
      adminRequest<{ items: Assignment[] }>("/api/admin/assignments"),
      adminRequest<{ items: ResourceCard[] }>("/api/admin/resources"),
      adminRequest<{ calendarEmbedUrl: string }>("/api/admin/settings"),
    ]);
    setAnnouncements(ann.items);
    setAssignments(asg.items);
    setResources(res.items);
    setCalendarEmbedUrl(settings.calendarEmbedUrl || DEFAULT_CALENDAR_EMBED_URL);
  };

  useEffect(() => {
    void loadAll().catch((error: unknown) => {
      setMessage(error instanceof Error ? error.message : "Unable to load admin data.");
    });
  }, []);

  const banner = useMemo(() => {
    if (unauthorized) {
      return "This dashboard is protected by Cloudflare Zero Trust Access. Sign in with an authorized account to continue.";
    }
    if (!status) return "Checking database connection…";
    if (!status.configured) {
      return "PostgreSQL is not configured yet. The public site still loads with empty classroom lists. Connect Hyperdrive after cluster-one is restored.";
    }
    if (!status.dbConnected) {
      return "PostgreSQL is configured but currently unreachable. Public pages will keep showing friendly empty states until the database is back.";
    }
    return `Connected to PostgreSQL${status.email ? ` as ${status.email}` : ""}.`;
  }, [status, unauthorized]);

  const run = async (action: () => Promise<void>, success: string) => {
    try {
      await action();
      setMessage(success);
      await loadAll();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Request failed.");
    }
  };

  const saveAnnouncement = (event: FormEvent) => {
    event.preventDefault();
    const text = announcementText.trim();
    if (!text) return;
    void run(async () => {
      if (editingAnnouncement) {
        const current = announcements.find((item) => item.id === editingAnnouncement);
        await adminRequest(`/api/admin/announcements/${editingAnnouncement}`, {
          method: "PUT",
          body: JSON.stringify({ text, order: current?.order ?? null }),
        });
      } else {
        await adminRequest("/api/admin/announcements", {
          method: "POST",
          body: JSON.stringify({ text }),
        });
      }
      setAnnouncementText("");
      setEditingAnnouncement(null);
    }, "Announcement saved.");
  };

  const saveAssignment = (event: FormEvent) => {
    event.preventDefault();
    const text = assignmentText.trim();
    if (!text) return;
    void run(async () => {
      if (editingAssignment) {
        const current = assignments.find((item) => item.id === editingAssignment);
        await adminRequest(`/api/admin/assignments/${editingAssignment}`, {
          method: "PUT",
          body: JSON.stringify({ text, order: current?.order ?? null }),
        });
      } else {
        await adminRequest("/api/admin/assignments", {
          method: "POST",
          body: JSON.stringify({ text }),
        });
      }
      setAssignmentText("");
      setEditingAssignment(null);
    }, "Assignment saved.");
  };

  const saveResource = (event: FormEvent) => {
    event.preventDefault();
    void run(async () => {
      const payload = { ...resourceForm };
      if (editingResource) {
        await adminRequest(`/api/admin/resources/${editingResource}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
      } else {
        await adminRequest("/api/admin/resources", {
          method: "POST",
          body: JSON.stringify(payload),
        });
      }
      setResourceForm(emptyResource);
      setEditingResource(null);
    }, "Resource card saved.");
  };

  return (
    <div className="page admin-page">
      <section className="page-hero">
        <p className="eyebrow">Teacher tools</p>
        <h1>Admin Dashboard</h1>
        <p>
          Manage announcements, assignments, resource cards, and the school
          calendar embed. Protect this route with Cloudflare Access in
          production.
        </p>
      </section>

      <div className={`status-banner ${dbReady ? "ok" : "warn"}`}>{banner}</div>
      {message ? <p className="admin-message">{message}</p> : null}

      <div className="chip-row">
        {(
          [
            ["announcements", "Announcements"],
            ["assignments", "Assignments"],
            ["resources", "Resource Cards"],
            ["calendar", "Calendar Embed URL"],
          ] as const
        ).map(([value, label]) => (
          <button
            key={value}
            type="button"
            className={tab === value ? "chip active" : "chip"}
            onClick={() => setTab(value)}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "announcements" ? (
        <section className="card">
          <h2>Announcements</h2>
          <form className="admin-form" onSubmit={saveAnnouncement}>
            <textarea
              value={announcementText}
              onChange={(event) => setAnnouncementText(event.target.value)}
              placeholder="Write an announcement"
              rows={3}
              disabled={!dbReady}
            />
            <button className="button" type="submit" disabled={!dbReady}>
              {editingAnnouncement ? "Update announcement" : "Add announcement"}
            </button>
          </form>
          <ul className="admin-list">
            {announcements.map((item) => (
              <li key={item.id}>
                <span>{item.text}</span>
                <div>
                  <button
                    type="button"
                    className="text-button"
                    onClick={() => {
                      setEditingAnnouncement(item.id);
                      setAnnouncementText(item.text);
                    }}
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    className="text-button"
                    disabled={!dbReady}
                    onClick={() =>
                      void run(
                        () =>
                          adminRequest(`/api/admin/announcements/${item.id}`, {
                            method: "DELETE",
                          }).then(() => undefined),
                        "Announcement deleted.",
                      )
                    }
                  >
                    Delete
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {tab === "assignments" ? (
        <section className="card">
          <h2>Assignments</h2>
          <form className="admin-form" onSubmit={saveAssignment}>
            <textarea
              value={assignmentText}
              onChange={(event) => setAssignmentText(event.target.value)}
              placeholder="Write an assignment"
              rows={3}
              disabled={!dbReady}
            />
            <button className="button" type="submit" disabled={!dbReady}>
              {editingAssignment ? "Update assignment" : "Add assignment"}
            </button>
          </form>
          <ul className="admin-list">
            {assignments.map((item) => (
              <li key={item.id}>
                <span>{item.text}</span>
                <div>
                  <button
                    type="button"
                    className="text-button"
                    onClick={() => {
                      setEditingAssignment(item.id);
                      setAssignmentText(item.text);
                    }}
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    className="text-button"
                    disabled={!dbReady}
                    onClick={() =>
                      void run(
                        () =>
                          adminRequest(`/api/admin/assignments/${item.id}`, {
                            method: "DELETE",
                          }).then(() => undefined),
                        "Assignment deleted.",
                      )
                    }
                  >
                    Delete
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {tab === "resources" ? (
        <section className="card">
          <h2>Resource Cards</h2>
          <form className="admin-form two-col" onSubmit={saveResource}>
            <input
              value={resourceForm.title}
              onChange={(event) =>
                setResourceForm((current) => ({
                  ...current,
                  title: event.target.value,
                }))
              }
              placeholder="Title"
              disabled={!dbReady}
            />
            <select
              value={resourceForm.type}
              onChange={(event) =>
                setResourceForm((current) => ({
                  ...current,
                  type: event.target.value,
                }))
              }
              disabled={!dbReady}
            >
              {RESOURCE_CATEGORIES.filter((category) => category.value !== "all").map(
                (category) => (
                  <option key={category.value} value={category.value}>
                    {category.label}
                  </option>
                ),
              )}
            </select>
            <textarea
              value={resourceForm.description}
              onChange={(event) =>
                setResourceForm((current) => ({
                  ...current,
                  description: event.target.value,
                }))
              }
              placeholder="Description"
              rows={3}
              disabled={!dbReady}
            />
            <input
              value={resourceForm.internalLink}
              onChange={(event) =>
                setResourceForm((current) => ({
                  ...current,
                  internalLink: event.target.value,
                }))
              }
              placeholder="Internal link, e.g. /pdf/handbook.pdf"
              disabled={!dbReady}
            />
            <input
              value={resourceForm.externalLink}
              onChange={(event) =>
                setResourceForm((current) => ({
                  ...current,
                  externalLink: event.target.value,
                }))
              }
              placeholder="External link or https://pdf.nicholasmcqueen.com/file.pdf"
              disabled={!dbReady}
            />
            <input
              value={resourceForm.externalLinkTitle}
              onChange={(event) =>
                setResourceForm((current) => ({
                  ...current,
                  externalLinkTitle: event.target.value,
                }))
              }
              placeholder="External link button label"
              disabled={!dbReady}
            />
            <input
              value={resourceForm.photo}
              onChange={(event) =>
                setResourceForm((current) => ({
                  ...current,
                  photo: event.target.value,
                }))
              }
              placeholder="Photo URL"
              disabled={!dbReady}
            />
            <input
              value={resourceForm.iframe}
              onChange={(event) =>
                setResourceForm((current) => ({
                  ...current,
                  iframe: event.target.value,
                }))
              }
              placeholder="Optional iframe URL"
              disabled={!dbReady}
            />
            <button className="button" type="submit" disabled={!dbReady}>
              {editingResource ? "Update resource" : "Add resource"}
            </button>
          </form>
          <ul className="admin-list">
            {resources.map((item) => (
              <li key={item.id}>
                <span>
                  <strong>{item.title}</strong> · {item.type}
                </span>
                <div>
                  <button
                    type="button"
                    className="text-button"
                    onClick={() => {
                      setEditingResource(item.id);
                      setResourceForm({
                        title: item.title,
                        description: item.description,
                        internalLink: item.internalLink ?? "",
                        externalLink: item.externalLink ?? "",
                        externalLinkTitle: item.externalLinkTitle ?? "",
                        photo: item.photo ?? "",
                        iframe: item.iframe ?? "",
                        type: item.type,
                      });
                    }}
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    className="text-button"
                    disabled={!dbReady}
                    onClick={() =>
                      void run(
                        () =>
                          adminRequest(`/api/admin/resources/${item.id}`, {
                            method: "DELETE",
                          }).then(() => undefined),
                        "Resource deleted.",
                      )
                    }
                  >
                    Delete
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {tab === "calendar" ? (
        <section className="card">
          <h2>Calendar Embed URL</h2>
          <p>
            Defaults to Juniper Basin Elementary's public parent Google Calendar.
            Save a different embed URL here if the class needs an override.
          </p>
          <form
            className="admin-form"
            onSubmit={(event) => {
              event.preventDefault();
              void run(
                () =>
                  adminRequest("/api/admin/settings", {
                    method: "PUT",
                    body: JSON.stringify({ calendarEmbedUrl }),
                  }).then(() => undefined),
                "Calendar URL saved.",
              );
            }}
          >
            <input
              value={calendarEmbedUrl}
              onChange={(event) => setCalendarEmbedUrl(event.target.value)}
              disabled={!dbReady}
            />
            <button className="button" type="submit" disabled={!dbReady}>
              Save calendar URL
            </button>
          </form>
        </section>
      ) : null}
    </div>
  );
}
