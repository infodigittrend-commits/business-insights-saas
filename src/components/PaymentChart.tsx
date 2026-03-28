'use client';

import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { CleanedRow } from '@/lib/dataParser';

export default function PaymentChart({ data }: { data: CleanedRow[] }) {
  // Aggregate sales by payment method
  const methodMap = new Map<string, number>();

  data.forEach((row) => {
    let method = row.payment_method?.trim().toLowerCase() || 'غير معروف';
    
    // Normalize common Arabic/English terms for better grouping
    if (method.includes('cash') || method.includes('كاش') || method.includes('نقدي')) method = 'نقدي (Cash)';
    else if (method.includes('card') || method.includes('بطاقة') || method.includes('فيزا')) method = 'بطاقة بنكية (Card)';
    else if (method.includes('transfer') || method.includes('تحويل') || method.includes('فودافون') || method.includes('انستا')) method = 'تحويل رقمي';
    else method = 'أخرى';

    const curr = methodMap.get(method) || 0;
    methodMap.set(method, curr + row.price);
  });

  const chartData = Array.from(methodMap.entries())
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value);

  if (chartData.length === 0) return <p style={{ color: 'var(--text-secondary)' }}>لا توجد بيانات الدفع.</p>;

  // A futuristic gradient palette
  const COLORS = ['#10b981', '#3b82f6', '#f59e0b', '#8b5cf6'];

  return (
    <div style={{ width: '100%', height: '300px' }}>
      <ResponsiveContainer width="100%" height="100%">
        <PieChart margin={{ top: 0, right: 0, bottom: 0, left: 0 }}>
          <Pie
            data={chartData}
            cx="50%"
            cy="45%"
            innerRadius="60%"
            outerRadius="80%"
            paddingAngle={5}
            dataKey="value"
            stroke="none"
          >
            {chartData.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
            ))}
          </Pie>
          <Tooltip
            contentStyle={{
              background: 'rgba(15, 23, 42, 0.9)',
              border: '1px solid var(--card-border)',
              borderRadius: '8px',
              color: 'var(--text-primary)',
              backdropFilter: 'blur(8px)',
            }}
            itemStyle={{ color: 'var(--text-primary)' }}
            formatter={(value: any) => [`$${Number(value).toFixed(2)}`, 'الإيرادات']}
          />
          <Legend 
            verticalAlign="bottom" 
            height={36} 
            iconType="circle"
            formatter={(value) => <span style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>{value}</span>}
          />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}
