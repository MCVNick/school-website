import { Hono } from "hono";
import { cors } from "hono/cors";
import { getAdminEmail, requireAdmin } from "./auth";
import {
  CALENDAR_SETTING_KEY,
  DEFAULT_CALENDAR_EMBED_URL,
  DEFAULT_STATIC_SITES_FEED_URL,
} from "./defaults";
import { isDatabaseConfigured, withDatabase, type DatabaseEnv } from "./db";

type AppEnv = {
  Bindings: DatabaseEnv & {
    ASSETS: Fetcher;
    ADMIN_DEV_BYPASS?: string;
    STATIC_SITES_FEED_URL?: string;
  };
};

type AnnouncementRow = { id: number; text: string; order: number | null };
type AssignmentRow = { id: number; text: string; order: number | null };
type ResourceRow = {
  id: number;
  title: string;
  description: string;
  internalLink: string | null;
  externalLink: string | null;
  externalLinkTitle: string | null;
  photo: string | null;
  iframe: string | null;
  type: string;
};

const RESOURCE_SELECT = `
  SELECT
    id,
    title,
    description,
    "internalLink",
    "externalLink",
    "externalLinkTitle",
    photo,
    iframe,
    type
  FROM resource_cards
`;

const app = new Hono<AppEnv>();

app.use("/api/*", cors());

function offlineList() {
  return { items: [], dbConnected: false };
}

function asInt(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  const parsed = Number(value);
  return Number.isInteger(parsed) ? parsed : null;
}

function asText(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function asOptionalText(value: unknown): string | null {
  const text = asText(value);
  return text ? text : null;
}

function isHttpsUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "https:";
  } catch {
    return false;
  }
}

app.get("/api/health", async (c) => {
  const configured = isDatabaseConfigured(c.env);
  if (!configured) {
    return c.json({ ok: true, dbConnected: false, configured: false });
  }

  const result = await withDatabase(c.env, async (client) => {
    await client.query("SELECT 1");
    return true;
  });

  return c.json({
    ok: true,
    dbConnected: result.ok,
    configured: true,
  });
});

app.get("/api/announcements", async (c) => {
  const result = await withDatabase(c.env, async (client) => {
    const query = await client.query<AnnouncementRow>(
      'SELECT id, text, "order" FROM announcements WHERE "order" IS NOT NULL ORDER BY "order" ASC, id ASC',
    );
    return query.rows;
  });

  if (!result.ok) return c.json(offlineList());
  return c.json({ items: result.data, dbConnected: true });
});

app.get("/api/assignments", async (c) => {
  const result = await withDatabase(c.env, async (client) => {
    const query = await client.query<AssignmentRow>(
      'SELECT id, text, "order" FROM assignments WHERE "order" IS NOT NULL ORDER BY "order" ASC, id ASC',
    );
    return query.rows;
  });

  if (!result.ok) return c.json(offlineList());
  return c.json({ items: result.data, dbConnected: true });
});

app.get("/api/resources", async (c) => {
  const result = await withDatabase(c.env, async (client) => {
    const query = await client.query<ResourceRow>(
      `${RESOURCE_SELECT} ORDER BY id ASC`,
    );
    return query.rows;
  });

  if (!result.ok) return c.json(offlineList());
  return c.json({ items: result.data, dbConnected: true });
});

app.get("/api/settings", async (c) => {
  const result = await withDatabase(c.env, async (client) => {
    const query = await client.query<{ value: string }>(
      "SELECT value FROM site_settings WHERE key = $1",
      [CALENDAR_SETTING_KEY],
    );
    return query.rows[0]?.value ?? DEFAULT_CALENDAR_EMBED_URL;
  });

  if (!result.ok) {
    return c.json({
      calendarEmbedUrl: DEFAULT_CALENDAR_EMBED_URL,
      dbConnected: false,
    });
  }

  return c.json({
    calendarEmbedUrl: result.data || DEFAULT_CALENDAR_EMBED_URL,
    dbConnected: true,
  });
});

app.get("/api/static-sites", async (c) => {
  const feedUrl =
    c.env.STATIC_SITES_FEED_URL || DEFAULT_STATIC_SITES_FEED_URL;

  try {
    const response = await fetch(feedUrl, {
      headers: { Accept: "application/json" },
    });
    if (!response.ok) {
      return c.json({ items: [] });
    }
    const payload: unknown = await response.json();
    return c.json({ items: filterSchoolSites(payload) });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(
      JSON.stringify({ message: "static sites feed failed", error: message }),
    );
    return c.json({ items: [] });
  }
});

app.use("/api/admin/*", async (c, next) => {
  const denied = requireAdmin(c.req.raw, c.env);
  if (denied) return denied;
  await next();
});

app.get("/api/admin/status", async (c) => {
  const email = getAdminEmail(c.req.raw, c.env);
  const configured = isDatabaseConfigured(c.env);
  let dbConnected = false;

  if (configured) {
    const result = await withDatabase(c.env, async (client) => {
      await client.query("SELECT 1");
      return true;
    });
    dbConnected = result.ok;
  }

  return c.json({
    email,
    configured,
    dbConnected,
  });
});

app.get("/api/admin/announcements", async (c) => {
  const result = await withDatabase(c.env, async (client) => {
    const query = await client.query<AnnouncementRow>(
      'SELECT id, text, "order" FROM announcements ORDER BY "order" ASC NULLS LAST, id ASC',
    );
    return query.rows;
  });
  if (!result.ok) {
    return c.json({ items: [], dbConnected: false }, 503);
  }
  return c.json({ items: result.data, dbConnected: true });
});

app.post("/api/admin/announcements", async (c) => {
  const body = await c.req.json<Record<string, unknown>>();
  const text = asText(body.text);
  if (!text) return c.json({ error: "Announcement text is required." }, 400);

  const result = await withDatabase(c.env, async (client) => {
    const order =
      asInt(body.order) ??
      (
        await client.query<{ next: number }>(
          'SELECT COALESCE(MAX("order"), 0) + 1 AS next FROM announcements',
        )
      ).rows[0].next;
    const query = await client.query<AnnouncementRow>(
      'INSERT INTO announcements (text, "order") VALUES ($1, $2) RETURNING id, text, "order"',
      [text, order],
    );
    return query.rows[0];
  });

  if (!result.ok) return c.json({ error: "Database is not connected.", dbConnected: false }, 503);
  return c.json({ item: result.data, dbConnected: true }, 201);
});

app.put("/api/admin/announcements/:id", async (c) => {
  const id = asInt(c.req.param("id"));
  if (!id) return c.json({ error: "Invalid announcement id." }, 400);
  const body = await c.req.json<Record<string, unknown>>();
  const text = asText(body.text);
  if (!text) return c.json({ error: "Announcement text is required." }, 400);

  const result = await withDatabase(c.env, async (client) => {
    const query = await client.query<AnnouncementRow>(
      'UPDATE announcements SET text = $1, "order" = $2 WHERE id = $3 RETURNING id, text, "order"',
      [text, asInt(body.order), id],
    );
    return query.rows[0] ?? null;
  });

  if (!result.ok) return c.json({ error: "Database is not connected.", dbConnected: false }, 503);
  if (!result.data) return c.json({ error: "Announcement not found." }, 404);
  return c.json({ item: result.data, dbConnected: true });
});

app.delete("/api/admin/announcements/:id", async (c) => {
  const id = asInt(c.req.param("id"));
  if (!id) return c.json({ error: "Invalid announcement id." }, 400);

  const result = await withDatabase(c.env, async (client) => {
    const query = await client.query("DELETE FROM announcements WHERE id = $1", [id]);
    return query.rowCount ?? 0;
  });

  if (!result.ok) return c.json({ error: "Database is not connected.", dbConnected: false }, 503);
  if (!result.data) return c.json({ error: "Announcement not found." }, 404);
  return c.json({ ok: true, dbConnected: true });
});

app.get("/api/admin/assignments", async (c) => {
  const result = await withDatabase(c.env, async (client) => {
    const query = await client.query<AssignmentRow>(
      'SELECT id, text, "order" FROM assignments ORDER BY "order" ASC NULLS LAST, id ASC',
    );
    return query.rows;
  });
  if (!result.ok) {
    return c.json({ items: [], dbConnected: false }, 503);
  }
  return c.json({ items: result.data, dbConnected: true });
});

app.post("/api/admin/assignments", async (c) => {
  const body = await c.req.json<Record<string, unknown>>();
  const text = asText(body.text);
  if (!text) return c.json({ error: "Assignment text is required." }, 400);

  const result = await withDatabase(c.env, async (client) => {
    const order =
      asInt(body.order) ??
      (
        await client.query<{ next: number }>(
          'SELECT COALESCE(MAX("order"), 0) + 1 AS next FROM assignments',
        )
      ).rows[0].next;
    const query = await client.query<AssignmentRow>(
      'INSERT INTO assignments (text, "order") VALUES ($1, $2) RETURNING id, text, "order"',
      [text, order],
    );
    return query.rows[0];
  });

  if (!result.ok) return c.json({ error: "Database is not connected.", dbConnected: false }, 503);
  return c.json({ item: result.data, dbConnected: true }, 201);
});

app.put("/api/admin/assignments/:id", async (c) => {
  const id = asInt(c.req.param("id"));
  if (!id) return c.json({ error: "Invalid assignment id." }, 400);
  const body = await c.req.json<Record<string, unknown>>();
  const text = asText(body.text);
  if (!text) return c.json({ error: "Assignment text is required." }, 400);

  const result = await withDatabase(c.env, async (client) => {
    const query = await client.query<AssignmentRow>(
      'UPDATE assignments SET text = $1, "order" = $2 WHERE id = $3 RETURNING id, text, "order"',
      [text, asInt(body.order), id],
    );
    return query.rows[0] ?? null;
  });

  if (!result.ok) return c.json({ error: "Database is not connected.", dbConnected: false }, 503);
  if (!result.data) return c.json({ error: "Assignment not found." }, 404);
  return c.json({ item: result.data, dbConnected: true });
});

app.delete("/api/admin/assignments/:id", async (c) => {
  const id = asInt(c.req.param("id"));
  if (!id) return c.json({ error: "Invalid assignment id." }, 400);

  const result = await withDatabase(c.env, async (client) => {
    const query = await client.query("DELETE FROM assignments WHERE id = $1", [id]);
    return query.rowCount ?? 0;
  });

  if (!result.ok) return c.json({ error: "Database is not connected.", dbConnected: false }, 503);
  if (!result.data) return c.json({ error: "Assignment not found." }, 404);
  return c.json({ ok: true, dbConnected: true });
});

app.get("/api/admin/resources", async (c) => {
  const result = await withDatabase(c.env, async (client) => {
    const query = await client.query<ResourceRow>(`${RESOURCE_SELECT} ORDER BY id ASC`);
    return query.rows;
  });
  if (!result.ok) {
    return c.json({ items: [], dbConnected: false }, 503);
  }
  return c.json({ items: result.data, dbConnected: true });
});

function readResourceBody(body: Record<string, unknown>) {
  return {
    title: asText(body.title),
    description: asText(body.description),
    internalLink: asOptionalText(body.internalLink),
    externalLink: asOptionalText(body.externalLink),
    externalLinkTitle: asOptionalText(body.externalLinkTitle),
    photo: asOptionalText(body.photo),
    iframe: asOptionalText(body.iframe),
    type: asText(body.type) || "student",
  };
}

app.post("/api/admin/resources", async (c) => {
  const body = readResourceBody(await c.req.json<Record<string, unknown>>());
  if (!body.title || !body.description) {
    return c.json({ error: "Title and description are required." }, 400);
  }

  const result = await withDatabase(c.env, async (client) => {
    const query = await client.query<ResourceRow>(
      `INSERT INTO resource_cards
        (title, description, "internalLink", "externalLink", "externalLinkTitle", photo, iframe, type)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING id, title, description, "internalLink", "externalLink", "externalLinkTitle", photo, iframe, type`,
      [
        body.title,
        body.description,
        body.internalLink,
        body.externalLink,
        body.externalLinkTitle,
        body.photo,
        body.iframe,
        body.type,
      ],
    );
    return query.rows[0];
  });

  if (!result.ok) return c.json({ error: "Database is not connected.", dbConnected: false }, 503);
  return c.json({ item: result.data, dbConnected: true }, 201);
});

app.put("/api/admin/resources/:id", async (c) => {
  const id = asInt(c.req.param("id"));
  if (!id) return c.json({ error: "Invalid resource id." }, 400);
  const body = readResourceBody(await c.req.json<Record<string, unknown>>());
  if (!body.title || !body.description) {
    return c.json({ error: "Title and description are required." }, 400);
  }

  const result = await withDatabase(c.env, async (client) => {
    const query = await client.query<ResourceRow>(
      `UPDATE resource_cards SET
        title = $1,
        description = $2,
        "internalLink" = $3,
        "externalLink" = $4,
        "externalLinkTitle" = $5,
        photo = $6,
        iframe = $7,
        type = $8
       WHERE id = $9
       RETURNING id, title, description, "internalLink", "externalLink", "externalLinkTitle", photo, iframe, type`,
      [
        body.title,
        body.description,
        body.internalLink,
        body.externalLink,
        body.externalLinkTitle,
        body.photo,
        body.iframe,
        body.type,
        id,
      ],
    );
    return query.rows[0] ?? null;
  });

  if (!result.ok) return c.json({ error: "Database is not connected.", dbConnected: false }, 503);
  if (!result.data) return c.json({ error: "Resource not found." }, 404);
  return c.json({ item: result.data, dbConnected: true });
});

app.delete("/api/admin/resources/:id", async (c) => {
  const id = asInt(c.req.param("id"));
  if (!id) return c.json({ error: "Invalid resource id." }, 400);

  const result = await withDatabase(c.env, async (client) => {
    const query = await client.query("DELETE FROM resource_cards WHERE id = $1", [id]);
    return query.rowCount ?? 0;
  });

  if (!result.ok) return c.json({ error: "Database is not connected.", dbConnected: false }, 503);
  if (!result.data) return c.json({ error: "Resource not found." }, 404);
  return c.json({ ok: true, dbConnected: true });
});

app.get("/api/admin/settings", async (c) => {
  const result = await withDatabase(c.env, async (client) => {
    const query = await client.query<{ value: string }>(
      "SELECT value FROM site_settings WHERE key = $1",
      [CALENDAR_SETTING_KEY],
    );
    return query.rows[0]?.value ?? DEFAULT_CALENDAR_EMBED_URL;
  });

  if (!result.ok) {
    return c.json(
      {
        calendarEmbedUrl: DEFAULT_CALENDAR_EMBED_URL,
        dbConnected: false,
      },
      503,
    );
  }

  return c.json({
    calendarEmbedUrl: result.data || DEFAULT_CALENDAR_EMBED_URL,
    dbConnected: true,
  });
});

app.put("/api/admin/settings", async (c) => {
  const body = await c.req.json<Record<string, unknown>>();
  const calendarEmbedUrl = asText(body.calendarEmbedUrl);
  if (!calendarEmbedUrl || !isHttpsUrl(calendarEmbedUrl)) {
    return c.json({ error: "Calendar embed URL must be an https URL." }, 400);
  }

  const result = await withDatabase(c.env, async (client) => {
    await client.query(
      `INSERT INTO site_settings (key, value)
       VALUES ($1, $2)
       ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value`,
      [CALENDAR_SETTING_KEY, calendarEmbedUrl],
    );
    return calendarEmbedUrl;
  });

  if (!result.ok) return c.json({ error: "Database is not connected.", dbConnected: false }, 503);
  return c.json({ calendarEmbedUrl: result.data, dbConnected: true });
});

app.notFound((c) => c.json({ error: "Not found" }, 404));

function filterSchoolSites(payload: unknown): Array<Record<string, unknown>> {
  const list = Array.isArray(payload)
    ? payload
    : payload &&
        typeof payload === "object" &&
        Array.isArray((payload as { sites?: unknown }).sites)
      ? (payload as { sites: unknown[] }).sites
      : payload &&
          typeof payload === "object" &&
          Array.isArray((payload as { items?: unknown }).items)
        ? (payload as { items: unknown[] }).items
        : [];

  return list.filter((site): site is Record<string, unknown> => {
    if (!site || typeof site !== "object") return false;
    return (site as { school?: unknown }).school === true;
  });
}

export default {
  fetch: app.fetch,
} satisfies ExportedHandler<AppEnv["Bindings"]>;
