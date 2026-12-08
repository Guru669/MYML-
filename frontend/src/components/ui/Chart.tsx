import { type ReactNode } from 'react';
import {
  ResponsiveContainer,
  LineChart, Line,
  AreaChart, Area,
  BarChart, Bar,
  PieChart, Pie, Cell,
  ScatterChart, Scatter,
  RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend,
} from 'recharts';
import { CHART_COLORS } from '../../constants';
import { useTheme } from '../../context/ThemeContext';

const axisStyle = { fontSize: 12 };

function ThemedTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-ink-200 dark:border-ink-700 bg-white/90 dark:bg-ink-800/90 backdrop-blur px-3 py-2 text-xs shadow-glass">
      {label && <p className="font-semibold mb-1 text-ink-900 dark:text-ink-50">{label}</p>}
      {payload.map((p: any, i: number) => (
        <p key={i} className="text-ink-600 dark:text-ink-300">
          <span className="inline-block h-2 w-2 rounded-full mr-1.5" style={{ background: p.color || p.fill }} />
          {p.name}: <span className="font-medium">{typeof p.value === 'number' ? p.value.toFixed(3) : p.value}</span>
        </p>
      ))}
    </div>
  );
}

interface ChartCardProps {
  title?: string;
  description?: string;
  children: ReactNode;
  height?: number;
  actions?: ReactNode;
  className?: string;
}

export function ChartCard({ title, description, children, height = 280, actions, className }: ChartCardProps) {
  return (
    <div className={`glass-card p-6 ${className || ''}`}>
      {(title || actions) && (
        <div className="flex items-start justify-between mb-4">
          <div>
            {title && <h3 className="font-bold text-ink-900 dark:text-ink-50">{title}</h3>}
            {description && <p className="text-sm text-ink-500 dark:text-ink-400 mt-0.5">{description}</p>}
          </div>
          {actions}
        </div>
      )}
      <div style={{ width: '100%', height }}>{children}</div>
    </div>
  );
}

export function LineChartCard({ data, xKey, lines }: any) {
  const { theme } = useTheme();
  const grid = theme === 'dark' ? '#1e293b' : '#e2e8f0';
  const axis = theme === 'dark' ? '#64748b' : '#94a3b8';
  return (
    <ResponsiveContainer>
      <LineChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -16 }}>
        <CartesianGrid strokeDasharray="3 3" stroke={grid} />
        <XAxis dataKey={xKey} stroke={axis} tick={axisStyle} />
        <YAxis stroke={axis} tick={axisStyle} />
        <Tooltip content={<ThemedTooltip />} />
        <Legend />
        {lines.map((l: any, i: number) => (
          <Line key={l.key} type="monotone" dataKey={l.key} name={l.name} stroke={l.color || CHART_COLORS[i]} strokeWidth={2.5} dot={false} />
        ))}
      </LineChart>
    </ResponsiveContainer>
  );
}

export function AreaChartCard({ data, xKey, areas }: any) {
  const { theme } = useTheme();
  const grid = theme === 'dark' ? '#1e293b' : '#e2e8f0';
  const axis = theme === 'dark' ? '#64748b' : '#94a3b8';
  return (
    <ResponsiveContainer>
      <AreaChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -16 }}>
        <defs>
          {areas.map((a: any, i: number) => (
            <linearGradient key={a.key} id={`grad-${a.key}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={a.color || CHART_COLORS[i]} stopOpacity={0.4} />
              <stop offset="100%" stopColor={a.color || CHART_COLORS[i]} stopOpacity={0} />
            </linearGradient>
          ))}
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke={grid} />
        <XAxis dataKey={xKey} stroke={axis} tick={axisStyle} />
        <YAxis stroke={axis} tick={axisStyle} />
        <Tooltip content={<ThemedTooltip />} />
        <Legend />
        {areas.map((a: any, i: number) => (
          <Area key={a.key} type="monotone" dataKey={a.key} name={a.name} stroke={a.color || CHART_COLORS[i]} strokeWidth={2} fill={`url(#grad-${a.key})`} dot={data.length === 1 ? { r: 4 } : false} />
        ))}
      </AreaChart>
    </ResponsiveContainer>
  );
}

export function BarChartCard({ data, xKey, bars, layout = 'horizontal' }: any) {
  const { theme } = useTheme();
  const grid = theme === 'dark' ? '#1e293b' : '#e2e8f0';
  const axis = theme === 'dark' ? '#64748b' : '#94a3b8';
  return (
    <ResponsiveContainer>
      <BarChart data={data} layout={layout} margin={{ top: 8, right: 8, bottom: 0, left: -16 }}>
        <CartesianGrid strokeDasharray="3 3" stroke={grid} />
        {layout === 'horizontal' ? (
          <>
            <XAxis dataKey={xKey} stroke={axis} tick={axisStyle} />
            <YAxis stroke={axis} tick={axisStyle} />
          </>
        ) : (
          <>
            <XAxis type="number" stroke={axis} tick={axisStyle} />
            <YAxis type="category" dataKey={xKey} stroke={axis} tick={axisStyle} width={120} />
          </>
        )}
        <Tooltip content={<ThemedTooltip />} cursor={{ fill: 'rgba(148,163,184,0.1)' }} />
        <Legend />
        {bars.map((b: any, i: number) => (
          <Bar key={b.key} dataKey={b.key} name={b.name} fill={b.color || CHART_COLORS[i]} radius={[6, 6, 0, 0]} />
        ))}
      </BarChart>
    </ResponsiveContainer>
  );
}

export function PieChartCard({ data, nameKey = 'name', valueKey = 'value' }: any) {
  return (
    <ResponsiveContainer>
      <PieChart>
        <Pie data={data} dataKey={valueKey} nameKey={nameKey} cx="50%" cy="50%" innerRadius={60} outerRadius={100} paddingAngle={3}>
          {data.map((_: any, i: number) => (
            <Cell key={i} fill={_.color || CHART_COLORS[i % CHART_COLORS.length]} />
          ))}
        </Pie>
        <Tooltip content={<ThemedTooltip />} />
        <Legend />
      </PieChart>
    </ResponsiveContainer>
  );
}

export function ScatterChartCard({ data, xKey = 'x', yKey = 'y' }: any) {
  const { theme } = useTheme();
  const grid = theme === 'dark' ? '#1e293b' : '#e2e8f0';
  const axis = theme === 'dark' ? '#64748b' : '#94a3b8';
  return (
    <ResponsiveContainer>
      <ScatterChart margin={{ top: 8, right: 8, bottom: 0, left: -16 }}>
        <CartesianGrid stroke={grid} />
        <XAxis type="number" dataKey={xKey} stroke={axis} tick={axisStyle} />
        <YAxis type="number" dataKey={yKey} stroke={axis} tick={axisStyle} />
        <Tooltip content={<ThemedTooltip />} cursor={{ strokeDasharray: '3 3' }} />
        <Scatter data={data} fill={CHART_COLORS[0]} />
      </ScatterChart>
    </ResponsiveContainer>
  );
}

export function RadarChartCard({ data, xKey, series }: any) {
  const { theme } = useTheme();
  const grid = theme === 'dark' ? '#1e293b' : '#e2e8f0';
  const axis = theme === 'dark' ? '#64748b' : '#94a3b8';
  return (
    <ResponsiveContainer>
      <RadarChart data={data}>
        <PolarGrid stroke={grid} />
        <PolarAngleAxis dataKey={xKey} stroke={axis} tick={axisStyle} />
        <PolarRadiusAxis stroke={axis} tick={axisStyle} />
        {series.map((s: any, i: number) => (
          <Radar key={s.key} name={s.name} dataKey={s.key} stroke={s.color || CHART_COLORS[i]} fill={s.color || CHART_COLORS[i]} fillOpacity={0.3} />
        ))}
        <Legend />
        <Tooltip content={<ThemedTooltip />} />
      </RadarChart>
    </ResponsiveContainer>
  );
}
