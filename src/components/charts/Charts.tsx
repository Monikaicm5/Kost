import { Bar, BarChart, CartesianGrid, Cell, LabelList, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { ChartTooltip } from './Tooltip';
import { AXIS_TICK, VIZ } from './theme';

export interface SeriesDef {
  key: string;
  name: string;
  color: string;
}

/** Vertical bars: one or more series per category (grouped), single y-axis. */
export function ColumnChart({
  data,
  series,
  xKey = 'label',
  height = 260,
  formatValue,
  formatTick,
  tooltipLabel,
}: {
  data: Record<string, string | number>[];
  series: SeriesDef[];
  xKey?: string;
  height?: number;
  formatValue: (n: number) => string;
  formatTick: (n: number) => string;
  tooltipLabel?: (label: string) => string;
}) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} barGap={2} barCategoryGap="22%" margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
        <CartesianGrid vertical={false} stroke={VIZ.grid} />
        <XAxis dataKey={xKey} tick={AXIS_TICK} tickLine={false} axisLine={{ stroke: VIZ.grid }} interval="preserveStartEnd" minTickGap={12} />
        <YAxis tick={AXIS_TICK} tickLine={false} axisLine={false} tickFormatter={formatTick} width={56} />
        <Tooltip
          cursor={{ fill: 'rgba(18,18,18,0.04)' }}
          content={<ChartTooltip formatValue={formatValue} formatLabel={tooltipLabel} />}
        />
        {series.map((s) => (
          <Bar key={s.key} dataKey={s.key} name={s.name} fill={s.color} radius={[4, 4, 0, 0]} maxBarSize={36} />
        ))}
      </BarChart>
    </ResponsiveContainer>
  );
}

/** Horizontal ranked bars with direct value labels. Negative values are red. */
export function BarList({
  data,
  name,
  formatValue,
  height,
}: {
  data: { label: string; value: number }[];
  name: string;
  formatValue: (n: number) => string;
  height?: number;
}) {
  const h = height ?? Math.max(120, data.length * 38 + 16);
  return (
    <ResponsiveContainer width="100%" height={h}>
      <BarChart data={data} layout="vertical" margin={{ top: 0, right: 76, left: 4, bottom: 0 }} barCategoryGap={8}>
        <XAxis type="number" hide domain={[(min: number) => Math.min(0, min), 'auto']} />
        <YAxis
          type="category"
          dataKey="label"
          tick={{ ...AXIS_TICK, fill: '#121212' }}
          tickLine={false}
          axisLine={false}
          width={132}
        />
        <Tooltip cursor={{ fill: 'rgba(18,18,18,0.04)' }} content={<ChartTooltip formatValue={formatValue} />} />
        <Bar dataKey="value" name={name} radius={[0, 4, 4, 0]} maxBarSize={22}>
          {data.map((d) => (
            <Cell key={d.label} fill={d.value < 0 ? VIZ.negative : VIZ.single} />
          ))}
          <LabelList
            dataKey="value"
            position="right"
            formatter={(v: number) => formatValue(v)}
            style={{ fill: '#121212', fontSize: 12, fontWeight: 600 }}
          />
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

/** Small single-series line chart (e.g. ingredient price history). */
export function SimpleLine({
  data,
  name,
  formatValue,
  formatTick,
  height = 180,
}: {
  data: { label: string; value: number }[];
  name: string;
  formatValue: (n: number) => string;
  formatTick: (n: number) => string;
  height?: number;
}) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={data} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
        <CartesianGrid vertical={false} stroke={VIZ.grid} />
        <XAxis dataKey="label" tick={AXIS_TICK} tickLine={false} axisLine={{ stroke: VIZ.grid }} />
        <YAxis tick={AXIS_TICK} tickLine={false} axisLine={false} tickFormatter={formatTick} width={64} domain={['auto', 'auto']} />
        <Tooltip content={<ChartTooltip formatValue={formatValue} />} />
        <Line
          type="stepAfter"
          dataKey="value"
          name={name}
          stroke={VIZ.single}
          strokeWidth={2}
          dot={{ r: 4, fill: VIZ.single, stroke: '#fff', strokeWidth: 2 }}
          activeDot={{ r: 6 }}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}
