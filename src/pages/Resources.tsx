import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import EmptyState from "../components/EmptyState";
import {
  fetchList,
  fetchSchoolStaticSites,
  staticSiteUrl,
  type ResourceCard,
  type StaticSite,
} from "../lib/api";
import { RESOURCE_CATEGORIES } from "../lib/content";

type GridItem = {
  key: string;
  title: string;
  description: string;
  type: string;
  photo?: string | null;
  iframe?: string | null;
  href?: string;
  external?: boolean;
  actionLabel?: string;
};

function normalizeType(value: string | undefined): string {
  const raw = (value || "student").toLowerCase().replace(/\s+/g, "-");
  if (raw === "studentwork") return "student-work";
  if (raw === "studentprojects") return "student-projects";
  return raw;
}

function resourceHref(card: ResourceCard): { href: string; external: boolean } | null {
  if (card.internalLink) {
    const link = card.internalLink.trim();
    if (link.startsWith("http://") || link.startsWith("https://")) {
      return { href: link, external: true };
    }
    if (link.includes("PdfDocument") || link.toLowerCase().endsWith(".pdf")) {
      const name = link.split("name=")[1] || link.split("/").pop() || "";
      return { href: `/pdf/${encodeURIComponent(name)}`, external: false };
    }
    if (link.startsWith("/")) return { href: link, external: false };
    return { href: `/resource/${link.replace(/^\/+/, "")}`, external: false };
  }
  if (card.externalLink) {
    return { href: card.externalLink, external: true };
  }
  return null;
}

export default function Resources() {
  const [params, setParams] = useSearchParams();
  const [cards, setCards] = useState<ResourceCard[]>([]);
  const [sites, setSites] = useState<StaticSite[]>([]);
  const [dbConnected, setDbConnected] = useState(true);
  const [loading, setLoading] = useState(true);

  const query = params.get("query") ?? "";
  const type = params.get("type") ?? "all";

  useEffect(() => {
    let cancelled = false;
    async function load() {
      const [resourceData, staticSites] = await Promise.all([
        fetchList<ResourceCard>("/api/resources"),
        fetchSchoolStaticSites(),
      ]);
      if (cancelled) return;
      setCards(resourceData.items);
      setDbConnected(resourceData.dbConnected);
      setSites(staticSites);
      setLoading(false);
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  const items = useMemo<GridItem[]>(() => {
    const fromDb: GridItem[] = cards.map((card) => {
      const target = resourceHref(card);
      return {
        key: `db-${card.id}`,
        title: card.title,
        description: card.description,
        type: normalizeType(card.type),
        photo: card.photo,
        iframe: card.iframe,
        href: target?.href,
        external: target?.external,
        actionLabel: card.externalLinkTitle || "Open",
      };
    });

    const fromStatic: GridItem[] = sites.map((site, index) => ({
      key: `static-${site.id || site.slug || index}`,
      title: site.title,
      description: site.description || "Classroom tool hosted on static.nicholasmcqueen.com",
      type: normalizeType(site.type || "student"),
      href: staticSiteUrl(site),
      external: true,
      actionLabel: "Open tool",
    }));

    return [...fromDb, ...fromStatic];
  }, [cards, sites]);

  const filtered = items.filter((item) => {
    const matchesType = type === "all" || item.type === type;
    const haystack = `${item.title} ${item.description}`.toLowerCase();
    const matchesQuery = haystack.includes(query.trim().toLowerCase());
    return matchesType && matchesQuery;
  });

  const updateParam = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    if (!value || (key === "type" && value === "all")) next.delete(key);
    else next.set(key, value);
    setParams(next);
  };

  return (
    <div className="page">
      <section className="page-hero">
        <p className="eyebrow">Classroom library</p>
        <h1>Resources</h1>
        <p>
          Search student, teacher, parent, and project materials. School tools
          from static.nicholasmcqueen.com appear here when they are marked for
          classroom use.
        </p>
      </section>

      <div className="toolbar">
        <label className="search-field">
          <span className="sr-only">Search resources</span>
          <input
            value={query}
            onChange={(event) => updateParam("query", event.target.value)}
            placeholder="Search resources…"
          />
        </label>
        <div className="chip-row" role="tablist" aria-label="Resource categories">
          {RESOURCE_CATEGORIES.map((category) => (
            <button
              key={category.value}
              type="button"
              role="tab"
              aria-selected={type === category.value}
              className={type === category.value ? "chip active" : "chip"}
              onClick={() => updateParam("type", category.value)}
            >
              {category.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <p>Loading resources…</p>
      ) : filtered.length === 0 ? (
        <EmptyState
          title={
            !dbConnected && cards.length === 0 && sites.length === 0
              ? "Resources will appear here soon"
              : "No matching resources"
          }
          detail={
            dbConnected
              ? "Try another search or category. New cards can be added from the admin dashboard."
              : "Classroom resource cards will show up after the school database is connected. School tools from static.nicholasmcqueen.com appear here when they are marked for classroom use."
          }
        />
      ) : (
        <div className="resource-grid">
          {filtered.map((item) => (
            <article key={item.key} className="card resource-card">
              <p className="badge">{item.type.replace("-", " ")}</p>
              <h2>{item.title}</h2>
              <p>{item.description}</p>
              {item.photo ? <img src={item.photo} alt="" /> : null}
              {item.iframe ? (
                <iframe src={item.iframe} title={item.title} loading="lazy" />
              ) : null}
              {item.href ? (
                item.external ? (
                  <a
                    className="button"
                    href={item.href}
                    target="_blank"
                    rel="noreferrer"
                  >
                    {item.actionLabel}
                  </a>
                ) : (
                  <Link className="button" to={item.href}>
                    {item.actionLabel}
                  </Link>
                )
              ) : null}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
