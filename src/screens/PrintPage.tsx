import { useMemo, useState } from "react";
import { useNavigate, useParams } from "@/lib/router";
import { useWritingPage } from "../api/writing";
import { usePageLayout, layoutRow } from "../lib/tracing/pageLayout";
import { safeDecode } from "../lib/tracing/ui";
import { PageRowArt, ROW_VIEWBOX } from "../components/writing/PageRowArt";

/** Printable worksheet: the page's rows plus blank practice rows. Use the browser's "Save as PDF". */
export default function PrintPage() {
  const id = safeDecode(useParams<{ id: string }>().id);
  const navigate = useNavigate();
  const { data: page } = useWritingPage(id);
  const layout = usePageLayout(page);
  const [extra, setExtra] = useState(2);
  const blanks = useMemo(() => (page && layout ? Array.from({ length: extra }, () => layoutRow({ text: " ", mode: "copy", repeat: 1 }, page.script)) : []), [page, layout, extra]);

  if (!page || !layout) return <div className="card-kid animate-pulse py-20 text-center">Preparing…</div>;

  return (
    <div className="bg-white text-slate-800">
      <div className="mb-4 flex flex-wrap items-center gap-2 print:hidden">
        <button className="btn-ghost px-4 py-2" onClick={() => navigate(-1)}>
          ◀ Back
        </button>
        <label className="flex items-center gap-2 text-sm font-semibold">
          Blank rows
          <select className="rounded-lg border-2 bg-card px-2 py-1" value={extra} onChange={(e) => setExtra(Number(e.target.value))}>
            {[0, 1, 2, 3, 4, 6].map((n) => (
              <option key={n} value={n}>{n}</option>
            ))}
          </select>
        </label>
        <div className="flex-1" />
        <button className="btn-primary px-5 py-2" onClick={() => window.print()}>
          🖨️ Print / Save PDF
        </button>
      </div>
      <div className="print-sheet mx-auto max-w-[210mm]">
        <div className="mb-2 flex items-end justify-between border-b-2 border-slate-300 pb-1">
          <h1 className="text-xl font-bold">{page.title}</h1>
          <span className="text-sm">Name: ______________ Date: {page.date}</span>
        </div>
        {page.note && <p className="mb-2 text-sm">{page.note}</p>}
        {[...layout.rows, ...blanks].map((row, i) => (
          <svg key={i} viewBox={ROW_VIEWBOX} className="mb-1 block w-full break-inside-avoid">
            <PageRowArt layout={layout} row={row} ruling={page.ruling} />
          </svg>
        ))}
      </div>
    </div>
  );
}
