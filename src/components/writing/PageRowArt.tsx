import type { PageLayout, RowLayout } from "../../lib/tracing/pageLayout";
import { PAGE_W, ROW_VIEW_H, ROW_VIEW_TOP } from "../../lib/tracing/pageLayout";
import type { Ruling as RulingKind } from "../../lib/tracing/types";
import { Ruling } from "./Ruling";

export const ROW_VIEWBOX = `0 ${ROW_VIEW_TOP} ${PAGE_W} ${ROW_VIEW_H}`;

/** One worksheet row: paper lines, a solid model, then dotted copies (trace) or blank space (copy). */
export function PageRowArt({ layout, row, ruling }: { layout: PageLayout; row: RowLayout; ruling: RulingKind }) {
  return (
    <g>
      <Ruling kind={ruling} x1={0} x2={PAGE_W} twoLine={layout.twoLine} />
      {row.copies.map((c, i) =>
        c.solid ? (
          <text key={i} x={c.x} y={layout.baseline} fontFamily={layout.family} fontSize={layout.size} fill="#475569" style={{ userSelect: "none" }}>
            {row.row.text}
          </text>
        ) : (
          <text
            key={i}
            x={c.x}
            y={layout.baseline}
            fontFamily={layout.family}
            fontSize={layout.size}
            fill="#94a3b8"
            fillOpacity={0.18}
            stroke="#94a3b8"
            strokeWidth={2.5}
            strokeDasharray="3 7"
            strokeLinecap="round"
            style={{ userSelect: "none" }}
          >
            {row.row.text}
          </text>
        )
      )}
    </g>
  );
}
