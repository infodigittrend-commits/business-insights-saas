import { CleanedRow } from '@/lib/dataParser';

interface StatsRowProps {
  data: CleanedRow[];
  totalExpenses?: number;
}

function formatCurrency(value: number) {
  const symbol = value < 0 ? '-$' : '$';
  return symbol + Math.abs(value).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function computeStats(data: CleanedRow[]) {
  // Total Revenue
  const totalRevenue = data.reduce((sum, row) => sum + row.price * (row.quantity || 1), 0);

  // Total Orders = row count
  const totalOrders = data.length;

  // Top Selling Item — most frequent item_name
  const itemCount: Record<string, number> = {};
  for (const row of data) {
    if (row.item_name) {
      itemCount[row.item_name] = (itemCount[row.item_name] ?? 0) + (row.quantity || 1);
    }
  }
  const topItem =
    Object.entries(itemCount).sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'N/A';

  // Best Day — date with highest total revenue
  const dayRevenue: Record<string, number> = {};
  for (const row of data) {
    dayRevenue[row.date] = (dayRevenue[row.date] ?? 0) + row.price * (row.quantity || 1);
  }
  const bestDay =
    Object.entries(dayRevenue).sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'N/A';

  return { totalRevenue, totalOrders, topItem, bestDay };
}

interface StatCardProps {
  label: string;
  value: string;
  icon: React.ReactNode;
  accent?: string;
}

function StatCard({ label, value, icon, accent = 'var(--accent)' }: StatCardProps) {
  return (
    <div
      className="card"
      style={{
        background: 'var(--card)',
        border: '1px solid var(--border)',
        borderRadius: 'var(--radius)',
        padding: '1.25rem 1.5rem',
        display: 'flex',
        flexDirection: 'column',
        gap: '0.75rem',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <span style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)', fontWeight: 500 }}>
          {label}
        </span>
        <div
          style={{
            width: '34px',
            height: '34px',
            borderRadius: '8px',
            background: `${accent}18`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {icon}
        </div>
      </div>
      <p
        style={{
          fontSize: '1.375rem',
          fontWeight: 700,
          color: 'var(--text-primary)',
          lineHeight: 1.1,
          wordBreak: 'break-word',
        }}
      >
        {value}
      </p>
    </div>
  );
}

export default function StatsRow({ data, totalExpenses = 0 }: StatsRowProps) {
  const { totalRevenue, totalOrders, topItem, bestDay } = computeStats(data);
  const netProfit = totalRevenue - totalExpenses;
  const isProfit = netProfit >= 0;

  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
        gap: '1rem',
      }}
    >
      <StatCard
        label="Total Revenue"
        value={formatCurrency(totalRevenue)}
        icon={
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
            <path
              d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-4H9l3-6 3 6h-2v4z"
              fill="var(--accent)"
            />
          </svg>
        }
        accent="#10b981"
      />
      <StatCard
        label="صافي الربح"
        value={formatCurrency(netProfit)}
        icon={
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
            <path
              d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h-3v-2h3v-2h-3V9h3V7h2v10h-2z"
              fill={isProfit ? "#10b981" : "#ef4444"}
            />
          </svg>
        }
        accent={isProfit ? "#10b981" : "#ef4444"}
      />
      <StatCard
        label="Total Orders"
        value={totalOrders.toLocaleString()}
        icon={
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
            <path
              d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"
              stroke="#818cf8"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        }
        accent="#818cf8"
      />
      <StatCard
        label="Top Selling Item"
        value={topItem}
        icon={
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
            <path
              d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"
              stroke="#f59e0b"
              strokeWidth="2"
              fill="none"
            />
          </svg>
        }
        accent="#f59e0b"
      />
      <StatCard
        label="Best Day"
        value={bestDay}
        icon={
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
            <rect x="3" y="4" width="18" height="18" rx="2" stroke="#f472b6" strokeWidth="2" />
            <path d="M16 2v4M8 2v4M3 10h18" stroke="#f472b6" strokeWidth="2" strokeLinecap="round" />
          </svg>
        }
        accent="#f472b6"
      />
    </div>
  );
}
