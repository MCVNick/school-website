import { useMemo } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import { PDF_HOST } from "../lib/content";

function sanitizePdfName(raw: string | null): string | null {
  if (!raw) return null;
  const decoded = decodeURIComponent(raw).trim();
  if (!decoded || decoded.includes("..") || decoded.includes("/") || decoded.includes("\\")) {
    return null;
  }
  return decoded;
}

export default function PdfViewer() {
  const { name } = useParams();
  const [params] = useSearchParams();
  const filename = useMemo(
    () => sanitizePdfName(name ?? params.get("name")),
    [name, params],
  );

  if (!filename) {
    return (
      <section className="page-card">
        <h1>No PDF specified</h1>
        <p>
          Open a document with <code>/pdf/filename.pdf</code> or the legacy
          viewer path <code>/resource/general/PdfDocument?name=filename.pdf</code>.
        </p>
      </section>
    );
  }

  const pdfUrl = `${PDF_HOST}/${encodeURIComponent(filename)}`;

  return (
    <div className="page pdf-page">
      <div className="pdf-toolbar">
        <div>
          <p className="eyebrow">PDF viewer</p>
          <h1>{filename}</h1>
        </div>
        <a className="button" href={pdfUrl} target="_blank" rel="noreferrer">
          Open / Download PDF
        </a>
      </div>
      <iframe className="pdf-frame" src={pdfUrl} title={`PDF Viewer - ${filename}`} />
    </div>
  );
}
