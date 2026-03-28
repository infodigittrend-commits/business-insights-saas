'use client';

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';
import { CleanedRow } from '@/lib/dataParser';

interface RevenueChartProps {
  data: CleanedRow[];
}

interface DailyRevenue {
  date: string;
  revenue: number;
}

function aggregateByDay(rows: CleanedRow[]): DailyRevenue[] {
  const map: Record<string, number> = {};
  for (const row of rows) {
    const rev = row.price * (row.quantity || 1);
    map[row.date] = (map[row.date] ?? 0) + rev;
  }
  return Object.entries(map)
    .map(([date, revenue]) => ({ date, revenue: Math.round(revenue * 100) / 100 }))
    .sort((a, b) => a.date.localeCompare(b.date));
}

function formatCurrency(value: number) {
  return `$${value.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;
}

interface TooltipPayloadItem {
  value: number;
}

function CustomTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: TooltipPayloadItem[];
  label?: string;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div
      style={{
        background: '#1f1f1f',
        border: '1px solid var(--border)',
        borderRadius: '8px',
        padding: '0.625rem 0.875rem',
      }}
    >
      <p style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)', marginBottom: '0.25rem' }}>
        {label}
      </p>
      <p style={{ fontSize: '0.9375rem', fontWeight: 600, color: 'var(--accent)' }}>
        {formatCurrency(payload[0].value)}
      </p>
    </div>
  );
}

export default function RevenueChart({ data }: RevenueChartProps) {
  const chartData = aggregateByDay(data);

  if (chartData.length === 0) {
    return (
      <p style={{ textAlign: 'center', color: 'var(--text-secondary)', padding: '2rem' }}>
        No chart data available.
      </p>
    );
  }

  return (
    <ResponsiveContainer width="100%" height={280}>
      <BarChart data={chartData} margin={{ top: 8, right: 8, left: 8, bottom: 8 }}>
        <CartesianGrid stroke="var(--border)" strokeDasharray="4 4" vertical={false} />
        <XAxis
          dataKey="date"
          tick={{ fill: 'var(--text-secondary)', fontSize: 11 }}
          tickLine={false}
          axisLine={false}
          interval="preserveStartEnd"
        />
        <YAxis
          tick={{ fill: 'var(--text-secondary)', fontSize: 11 }}
          tickLine={false}
          axisLine={false}
          tickFormatter={(v: number) => `$${v}`}
          width={55}
        />
        <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(255,255,255,0.04)' }} />
        <Bar dataKey="revenue" fill="#10b981" radius={[4, 4, 0, 0]} maxBarSize={48} />
      </BarChart>
    </ResponsiveContainer>
  );
}
