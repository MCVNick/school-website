import { useEffect } from "react";

export default function LegacyResource({ href }: { href: string }) {
  useEffect(() => {
    window.location.replace(href);
  }, [href]);

  return (
    <section className="page-card">
      <h1>This activity moved</h1>
      <p>
        Redirecting to the classroom tool on static.nicholasmcqueen.com…
      </p>
      <p>
        <a href={href}>Open the activity</a>
      </p>
    </section>
  );
}
