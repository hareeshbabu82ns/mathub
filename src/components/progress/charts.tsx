import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  } from "recharts";
import type { ProgressDay, ProgressReport } from "../../types/progress";

const axis = { stroke: "var(--viz-muted)", fontSize: 12, tickLine: false, axisLine: false } as const;
const grid = <CartesianGrid stroke="var(--viz-grid)" strokeDasharray="0" vertical={false} />;

const shortDate = (d: string) => {
  const dt = new Date(d + "T00:00:00");
  return dt.toLocaleDateString(undefined, { month: "short", day: "numeric" });
};

interface TipProps {
  active?: boolean;
  payload?: ReadonlyArray<{ dataKey?: unknown; name?: unknown; value?: unknown; color?: string }>;
  label?: unknown;
  unit?: string;
  labelFmt?: (l: string) => string;
}

function Tip({ active, payload, label, unit, labelFmt }: TipProps) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border-2 bg-card px-3 py-2 text-sm shadow-md">
      <div className="font-semibold">{labelFmt ? labelFmt(String(label)) : String(label ?? "")}</div>
      {payload.map((p) => (
        <div key={String(p.dataKey)} className="flex items-center gap-2 text-muted-foreground">
          <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: p.color }} />
          <span>{String(p.name ?? "")}</span>
          <span className="ml-auto font-bold tabular-nums text-foreground">
            {p.value == null ? "—" : String(p.value)}
            {unit}
          </span>
        </div>
      ))}
    </div>
  );
}

export function ChartCard({ title, subtitle, children, height = 220 }: { title: string; subtitle?: string; children: React.ReactElement; height?: number }) {
  return (
    <section className="card-kid viz-root">
      <h3 className="font-bold">{title}</h3>
      {subtitle && <p className="text-sm text-muted-foreground">{subtitle}</p>}
      <div className="mt-3" style={{ height }}>
        <ResponsiveContainer width="100%" height="100%">
          {children}
        </ResponsiveContainer>
      </div>
    </section>
  );
}

/** Thin out x ticks so labels never collide. */
const tickInterval = (n: number) => (n <= 8 ? 0 : Math.ceil(n / 7) - 1);

export function AccuracyChart({ daily }: { daily: ProgressDay[] }) {
  return (
    <ChartCard title="Accuracy over time" subtitle="Share of test questions answered correctly each day">
      <LineChart data={daily} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
        {grid}
        <XAxis dataKey="date" tickFormatter={shortDate} interval={tickInterval(daily.length)} {...axis} />
        <YAxis domain={[0, 100]} ticks={[0, 25, 50, 75, 100]} unit="%" {...axis} />
        <Tooltip content={(p) => <Tip {...p} unit="%" labelFmt={shortDate} />} cursor={{ stroke: "var(--viz-muted)", strokeWidth: 1 }} />
        <Line
          type="monotone"
          dataKey="accuracy"
          name="Accuracy"
          stroke="var(--series-1)"
          strokeWidth={2}
          connectNulls
          dot={{ r: 4, strokeWidth: 2, stroke: "var(--viz-surface)", fill: "var(--series-1)" }}
          activeDot={{ r: 6, strokeWidth: 2, stroke: "var(--viz-surface)" }}
          isAnimationActive={false}
        />
      </LineChart>
    </ChartCard>
  );
}

export function ActivityChart({ daily }: { daily: ProgressDay[] }) {
  return (
    <ChartCard title="Daily activity" subtitle="Tests, mini-games and writing finished per day">
      <BarChart data={daily} margin={{ top: 8, right: 12, left: -24, bottom: 0 }}>
        {grid}
        <XAxis dataKey="date" tickFormatter={shortDate} interval={tickInterval(daily.length)} {...axis} />
        <YAxis allowDecimals={false} {...axis} />
        <Tooltip content={(p) => <Tip {...p} labelFmt={shortDate} />} cursor={{ fill: "var(--viz-grid)", opacity: 0.4 }} />
        <Legend iconType="circle" iconSize={10} wrapperStyle={{ fontSize: 13, color: "var(--viz-text)" }} />
        <Bar dataKey="tests" name="Tests" stackId="a" maxBarSize={28} fill="var(--series-1)" stroke="var(--viz-surface)" strokeWidth={2} isAnimationActive={false} />
        <Bar dataKey="games" name="Games" stackId="a" maxBarSize={28} fill="var(--series-2)" stroke="var(--viz-surface)" strokeWidth={2} isAnimationActive={false} />
        <Bar dataKey="writing" name="Writing" stackId="a" maxBarSize={28} fill="var(--series-3)" stroke="var(--viz-surface)" strokeWidth={2} radius={[4, 4, 0, 0]} isAnimationActive={false} />
      </BarChart>
    </ChartCard>
  );
}

export function SpeedChart({ daily }: { daily: ProgressDay[] }) {
  return (
    <ChartCard title="Answer speed" subtitle="Average seconds per test question — lower means facts are becoming automatic" height={180}>
      <LineChart data={daily} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
        {grid}
        <XAxis dataKey="date" tickFormatter={shortDate} interval={tickInterval(daily.length)} {...axis} />
        <YAxis allowDecimals={false} unit="s" {...axis} />
        <Tooltip content={(p) => <Tip {...p} unit="s" labelFmt={shortDate} />} cursor={{ stroke: "var(--viz-muted)", strokeWidth: 1 }} />
        <Line type="monotone" dataKey="secPerQuestion" name="Seconds / question" stroke="var(--series-1)" strokeWidth={2} connectNulls dot={{ r: 4, strokeWidth: 2, stroke: "var(--viz-surface)", fill: "var(--series-1)" }} isAnimationActive={false} />
      </LineChart>
    </ChartCard>
  );
}

export function SkillsChart({ ops }: { ops: ProgressReport["byOperation"] }) {
  return (
    <ChartCard title="Accuracy by skill" subtitle="Across every test question in this period" height={Math.max(120, ops.length * 44 + 30)}>
      <BarChart data={ops} layout="vertical" margin={{ top: 0, right: 40, left: 8, bottom: 0 }} barCategoryGap={10}>
        <XAxis type="number" domain={[0, 100]} hide />
        <YAxis type="category" dataKey="label" width={110} {...axis} stroke="var(--viz-text)" />
        <Tooltip
          content={({ active, payload }) =>
            active && payload?.[0] ? (
              <div className="rounded-xl border-2 bg-card px-3 py-2 text-sm shadow-md">
                <div className="font-semibold">{payload[0].payload.label}</div>
                <div className="text-muted-foreground">
                  {payload[0].payload.correct} of {payload[0].payload.questions} right · <b className="text-foreground">{payload[0].payload.accuracy}%</b>
                </div>
              </div>
            ) : null
          }
          cursor={{ fill: "var(--viz-grid)", opacity: 0.4 }}
        />
        <Bar
          dataKey="accuracy"
          name="Accuracy"
          fill="var(--series-1)"
          radius={[0, 4, 4, 0]}
          minPointSize={3}
          isAnimationActive={false}
          label={{ position: "right", fill: "var(--viz-text)", fontSize: 12, formatter: (v: unknown) => `${v}%` }}
        />
      </BarChart>
    </ChartCard>
  );
}

export function WeekdayChart({ weekday }: { weekday: ProgressReport["weekday"] }) {
  return (
    <ChartCard title="Weekly rhythm" subtitle="Minutes practised on each weekday" height={170}>
      <BarChart data={weekday} margin={{ top: 8, right: 8, left: -24, bottom: 0 }}>
        {grid}
        <XAxis dataKey="day" {...axis} />
        <YAxis allowDecimals={false} {...axis} />
        <Tooltip content={(p) => <Tip {...p} unit=" min" />} cursor={{ fill: "var(--viz-grid)", opacity: 0.4 }} />
        <Bar dataKey="minutes" name="Minutes" fill="var(--series-1)" radius={[4, 4, 0, 0]} isAnimationActive={false} />
      </BarChart>
    </ChartCard>
  );
}
