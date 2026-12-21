export type Announcement = {
  id: number;
  text: string;
  order: number | null;
};

export type Assignment = {
  id: number;
  text: string;
  order: number | null;
};

export type ResourceCard = {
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

export type ListResponse<T> = {
  items: T[];
  dbConnected: boolean;
};

export type SettingsResponse = {
  calendarEmbedUrl: string;
  dbConnected: boolean;
};

export type AdminStatus = {
  email: string | null;
  configured: boolean;
  dbConnected: boolean;
};

export type StaticSite = {
  id?: string;
  slug?: string;
  title: string;
  description?: string;
  category?: string;
  tags?: string[];
  href?: string;
  url?: string;
  school?: boolean;
  type?: string;
};

async function parseJson<T>(response: Response): Promise<T> {
  return (await response.json()) as T;
}

export async function fetchList<T>(path: string): Promise<ListResponse<T>> {
  try {
    const response = await fetch(path);
    if (!response.ok) {
      return { items: [], dbConnected: false };
    }
    const data = await parseJson<Partial<ListResponse<T>>>(response);
    return {
      items: Array.isArray(data.items) ? data.items : [],
      dbConnected: Boolean(data.dbConnected),
    };
  } catch {
    return { items: [], dbConnected: false };
  }
}

export async function fetchSettings(): Promise<SettingsResponse> {
  try {
    const response = await fetch("/api/settings");
    if (!response.ok) {
      return {
        calendarEmbedUrl: "",
        dbConnected: false,
      };
    }
    return await parseJson<SettingsResponse>(response);
  } catch {
    return { calendarEmbedUrl: "", dbConnected: false };
  }
}

export async function fetchAdminStatus(): Promise<AdminStatus | null> {
  try {
    const response = await fetch("/api/admin/status");
    if (response.status === 401) return null;
    if (!response.ok) {
      return { email: null, configured: false, dbConnected: false };
    }
    return await parseJson<AdminStatus>(response);
  } catch {
    return { email: null, configured: false, dbConnected: false };
  }
}

export async function adminRequest<T>(
  path: string,
  init?: RequestInit,
): Promise<T> {
  const response = await fetch(path, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });
  const data = (await response.json()) as T & { error?: string };
  if (!response.ok) {
    throw new Error(data.error || `Request failed (${response.status})`);
  }
  return data;
}

function schoolSitesFromPayload(payload: unknown): StaticSite[] {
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

  return list.filter((site): site is StaticSite => {
    if (!site || typeof site !== "object") return false;
    const record = site as StaticSite;
    return record.school === true && typeof record.title === "string";
  });
}

export async function fetchSchoolStaticSites(): Promise<StaticSite[]> {
  // Prefer the Worker proxy so the browser is not blocked by CORS on the
  // static.nicholasmcqueen.com feed. The Worker reads STATIC_SITES_FEED_URL.
  try {
    const response = await fetch("/api/static-sites");
    if (response.ok) {
      const data = await parseJson<{ items?: StaticSite[] }>(response);
      return schoolSitesFromPayload(data.items ?? data);
    }
  } catch {
    // Fall through to a direct feed request when the Worker proxy is unavailable.
  }

  const feedUrl =
    import.meta.env.VITE_STATIC_SITES_FEED_URL ||
    "https://static.nicholasmcqueen.com/sites.json";

  try {
    const response = await fetch(feedUrl);
    if (!response.ok) return [];
    return schoolSitesFromPayload(await response.json());
  } catch {
    return [];
  }
}

export function staticSiteUrl(site: StaticSite): string {
  const raw = site.url || site.href || "";
  if (!raw) return "https://static.nicholasmcqueen.com/";
  if (raw.startsWith("http://") || raw.startsWith("https://")) return raw;
  return `https://static.nicholasmcqueen.com${raw.startsWith("/") ? raw : `/${raw}`}`;
}
