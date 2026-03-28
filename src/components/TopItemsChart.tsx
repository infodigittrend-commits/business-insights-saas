'use client';

import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { CleanedRow } from '@/lib/dataParser';

export default function TopItemsChart({ data }: { data: CleanedRow[] }) {
  // Aggregate sales by item
  const itemMap = new Map<string, { qty: number; revenue: number }>();

  data.forEach((row) => {
    const item = row.item_name || 'عنصر غير معروف';
    const curr = itemMap.get(item) || { qty: 0, revenue: 0 };
    curr.qty += row.quantity || 1;
    curr.revenue += row.price;
    itemMap.set(item, curr);
  });

  const topItems = Array.from(itemMap.entries())
    .map(([name, stats]) => ({ name, ...stats }))
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 5);

  if (topItems.length === 0) return <p style={{ color: 'var(--text-secondary)' }}>لا توجد بيانات عناصر كافية.</p>;

  // A premium green gradient palette for the bars
  const colors = ['#10b981', '#34d399', '#6ee7b7', '#a7f3d0', '#d1fae5'];

  return (
    <div style={{ width: '100%', height: '300px' }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={topItems}
          layout="vertical"
          margin={{ top: 10, right: 30, left: 40, bottom: 5 }}
        >
          <XAxis type="number" hide />
          <YAxis 
            dataKey="name" 
            type="category" 
            axisLine={false} 
            tickLine={false} 
            tick={{ fill: 'var(--text-secondary)', fontSize: 13 }} 
            width={100}
          />
          <Tooltip
            cursor={{ fill: 'rgba(255,255,255,0.05)' }}
            contentStyle={{
              background: 'var(--card)',
              border: '1px solid var(--card-border)',
              borderRadius: '8px',
              color: 'var(--text-primary)',
            }}
            formatter={(value: any) => [`$${Number(value).toFixed(2)}`, 'الإيرادات']}
          />
          <Bar dataKey="revenue" radius={[0, 4, 4, 0]} barSize={24}>
            {topItems.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={colors[index % colors.length]} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
