'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { verifyToken } from '@/lib/auth';
import { CleanedRow } from '@/lib/dataParser';
import { InsightsResponse } from '@/app/api/analyze/route';
import StatsRow from '@/components/StatsRow';
import RevenueChart from '@/components/RevenueChart';
import TopItemsChart from '@/components/TopItemsChart';
import InsightCard from '@/components/InsightCard';

export default function InsightsPage() {
  const router = useRouter();
  const [authChecked, setAuthChecked] = useState(false);
  const [data, setData] = useState<CleanedRow[] | null>(null);
  const [insights, setInsights] = useState<InsightsResponse | null>(null);
  const [businessType, setBusinessType] = useState('');
  const [businessProblem, setBusinessProblem] = useState('');
  
  // Chat state
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [chatMessages, setChatMessages] = useState<{ role: 'ai' | 'user'; content: string }[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [isChatLoading, setIsChatLoading] = useState(false);

  // Expenses state
  const [expenses, setExpenses] = useState<{ name: string; amount: number; date: string }[]>([]);
  const [expName, setExpName] = useState('');
  const [expAmount, setExpAmount] = useState('');
  const [expDate, setExpDate] = useState(new Date().toISOString().split('T')[0]);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      router.replace('/login');
      return;
    }

    verifyToken(token).then((payload) => {
      if (!payload) {
        localStorage.removeItem('token');
        router.replace('/login');
        return;
      }

      const rawData = localStorage.getItem('cleanedData');
      const rawInsights = localStorage.getItem('insights');

      if (!rawData) {
        router.replace('/upload');
        return;
      }

      try {
        setData(JSON.parse(rawData));
        if (rawInsights) setInsights(JSON.parse(rawInsights));
        
        const bType = localStorage.getItem('businessType');
        const bProblem = localStorage.getItem('businessProblem');
        if (bType) setBusinessType(bType);
        if (bProblem) setBusinessProblem(bProblem);

        const rawExpenses = localStorage.getItem('expenses');
        if (rawExpenses) {
          try {
            setExpenses(JSON.parse(rawExpenses));
          } catch (e) {
            console.error('Failed to parse expenses');
          }
        }
      } catch {
        router.replace('/upload');
        return;
      }

      setAuthChecked(true);
    });
  }, [router]);

  function handleAnalyzeNew() {
    localStorage.removeItem('cleanedData');
    localStorage.removeItem('insights');
    router.push('/upload');
  }

  function handlePrint() {
    window.print();
  }

  useEffect(() => {
    if (isChatOpen && chatMessages.length === 0) {
      setChatMessages([{
        role: 'ai',
        content: "مرحباً! أنا محاسبك الذكي. بناءً على بياناتك، أقدر أجاوب على أي سؤال عن أرقامك. اسألني!"
      }]);
    }
  }, [isChatOpen, chatMessages.length]);

  async function handleSendMessage() {
    if (!chatInput.trim() || isChatLoading) return;

    const userMsg = chatInput.trim();
    setChatMessages(prev => [...prev, { role: 'user', content: userMsg }]);
    setChatInput('');
    setIsChatLoading(true);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userMessage: userMsg,
          cleanedData: data, // Sending full data as requested
          insights: insights,
          businessType: businessType,
          businessProblem: businessProblem,
          totalRevenue: totalRevenue,
          totalOrders: totalOrders,
          avgOrderValue: avgOrderValue,
          bestDay: bestDay,
          topSellingItem: topSellingItem
        })
      });

      const json = await res.json();
      if (res.ok && json.answer) {
        setChatMessages(prev => [...prev, { role: 'ai', content: json.answer }]);
      } else {
        const errorMsg = json.error || "عذراً، حدث خطأ ما في معالجة طلبك.";
        setChatMessages(prev => [...prev, { role: 'ai', content: errorMsg }]);
      }
    } catch (err) {
      setChatMessages(prev => [...prev, { role: 'ai', content: "عذراً، لم أستطع الاتصال بالمحاسب الذكي. تأكد من اتصال الإنترنت." }]);
    } finally {
      setIsChatLoading(false);
    }
  }

  function handleAddExpense() {
    if (!expName || !expAmount || !expDate) return;
    const newExp = { name: expName, amount: parseFloat(expAmount), date: expDate };
    const updated = [...expenses, newExp];
    setExpenses(updated);
    localStorage.setItem('expenses', JSON.stringify(updated));
    setExpName('');
    setExpAmount('');
  }

  function handleDeleteExpense(index: number) {
    const updated = expenses.filter((_, i) => i !== index);
    setExpenses(updated);
    localStorage.setItem('expenses', JSON.stringify(updated));
  }

  const totalExpenses = expenses.reduce((sum, e) => sum + e.amount, 0);

  if (!authChecked || !data) {
    return (
      <main style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg)' }}>
        <span className="spinner" style={{ width: '2rem', height: '2rem', borderTopColor: 'var(--accent)' }} />
      </main>
    );
  }

  // KPIs
  const totalRevenue = data.reduce((sum, row) => sum + (row.price || 0), 0);
  const totalOrders = data.length;
  const avgOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0;

  // Top Selling Item
  const itemCount: Record<string, number> = {};
  for (const row of data) {
    if (row.item_name) {
      itemCount[row.item_name] = (itemCount[row.item_name] ?? 0) + (row.quantity || 1);
    }
  }
  const topSellingItem = Object.entries(itemCount).sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'N/A';

  // Best Day
  const dayRevenue: Record<string, number> = {};
  for (const row of data) {
    if (row.date) {
      dayRevenue[row.date] = (dayRevenue[row.date] ?? 0) + (row.price || 0) * (row.quantity || 1);
    }
  }
  const bestDay = Object.entries(dayRevenue).sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'N/A';

  const sectionHeaderStyle: React.CSSProperties = {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    marginBottom: '1.25rem',
  };
  const sectionTitleStyle: React.CSSProperties = {
    fontSize: '1.25rem',
    fontWeight: 700,
    color: 'var(--text-primary)',
  };
  const badgeBase: React.CSSProperties = {
    fontSize: '0.8rem',
    fontWeight: 600,
    padding: '0.2rem 0.6rem',
    borderRadius: '999px',
    letterSpacing: '0.03em',
  };

  return (
    <main style={{ minHeight: '100vh', background: 'var(--bg)', position: 'relative' }}>
      {/* Background ambient lighting */}
      <div className="no-print" style={{ position: 'fixed', top: '-20%', right: '-10%', width: '600px', height: '600px', background: 'var(--accent)', borderRadius: '50%', filter: 'blur(160px)', opacity: 0.05, pointerEvents: 'none' }} />

      {/* Nav */}
      <nav
        className="no-print"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '1rem 2rem',
          borderBottom: '1px solid var(--card-border)',
          position: 'sticky',
          top: 0,
          background: 'rgba(10,10,10,0.8)',
          backdropFilter: 'blur(12px)',
          WebkitBackdropFilter: 'blur(12px)',
          zIndex: 10,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <div style={{ width: '32px', height: '32px', background: 'var(--accent)', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M3 3h18v2H3V3zm0 4h18v2H3V7zm0 4h12v2H3v-2zm0 4h12v2H3v-2zm14 0l3 3-3 3v-6z" fill="#022c22" /></svg>
          </div>
          <span style={{ fontWeight: 700, fontSize: '1.125rem', color: 'var(--text-primary)' }}>
            رؤى الأعمال
          </span>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <button
            className="btn-ghost"
            style={{ width: 'auto', padding: '0.5rem 1rem', fontSize: '0.875rem' }}
            onClick={handlePrint}
          >
            🖨️ طباعة التقرير
          </button>
          <button
            className="btn-ghost"
            style={{ width: 'auto', padding: '0.5rem 1rem', fontSize: '0.875rem', color: '#10b981' }}
            onClick={handlePrint}
          >
            Download PDF Report
          </button>
          <button
            className="btn-ghost"
            style={{ width: 'auto', padding: '0.5rem 1rem', fontSize: '0.875rem' }}
            onClick={handleAnalyzeNew}
          >
            تحليل ملف جديد
          </button>
          <button
            className="btn-ghost"
            style={{ width: 'auto', padding: '0.5rem 1rem', fontSize: '0.875rem' }}
            onClick={() => {
              localStorage.removeItem('token');
              localStorage.removeItem('cleanedData');
              localStorage.removeItem('insights');
              router.push('/login');
            }}
          >
            تسجيل الخروج
          </button>
        </div>
      </nav>

      <div className="animate-fade-in-up" style={{ maxWidth: '1200px', margin: '0 auto', padding: '2.5rem 1.5rem', display: 'flex', flexDirection: 'column', gap: '2.5rem' }}>
        
        {/* Header */}
        <div className="print-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', borderBottom: '1px solid var(--card-border)', paddingBottom: '1.5rem', background: 'transparent' }}>
          <div>
            <h1 style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '0.5rem', letterSpacing: '-0.02em' }}>
              رؤى أعمالك التنفيذية
            </h1>
            <p style={{ fontSize: '1rem', color: 'var(--text-secondary)', marginBottom: '1rem' }}>
              بناءً على {totalOrders.toLocaleString()} معاملة منظفة — تحليل حصري بواسطة الذكاء الاصطناعي
            </p>
            <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
              {businessType && (
                <span style={{ ...badgeBase, background: 'rgba(16,185,129,0.1)', color: '#10b981', border: '1px solid rgba(16,185,129,0.2)' }}>
                  🏷️ {businessType}
                </span>
              )}
              {businessProblem && (
                <span style={{ ...badgeBase, background: 'rgba(239,68,68,0.1)', color: '#f87171', border: '1px solid rgba(239,68,68,0.2)' }}>
                  🎯 {businessProblem}
                </span>
              )}
            </div>
          </div>
          <div>
            <span style={{ background: 'rgba(16,185,129,0.1)', color: 'var(--accent)', padding: '0.4rem 1rem', borderRadius: '999px', fontSize: '0.85rem', fontWeight: 600, border: '1px solid rgba(16,185,129,0.2)' }}>
              تم المعالجة بنجاح ✓
            </span>
          </div>
        </div>

        {/* Global KPI Strip */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1.5rem' }}>
          <div className="card print-card" style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', fontWeight: 600 }}>إجمالي الإيرادات</span>
            <span style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--text-primary)' }}>${totalRevenue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
          </div>
          <div className="card print-card" style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', fontWeight: 600 }}>صافي الربح</span>
            <span style={{ fontSize: '2rem', fontWeight: 800, color: (totalRevenue - totalExpenses) >= 0 ? '#10b981' : '#f87171' }}>
              {(totalRevenue - totalExpenses) < 0 ? '-$' : '$'}
              {Math.abs(totalRevenue - totalExpenses).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </span>
          </div>
          <div className="card print-card" style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', fontWeight: 600 }}>عدد المعاملات</span>
            <span style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--text-primary)' }}>{totalOrders.toLocaleString()}</span>
          </div>
          <div className="card print-card" style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', fontWeight: 600 }}>متوسط قيمة الطلب</span>
            <span style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--text-primary)' }}>${avgOrderValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
          </div>
        </div>

        {/* Manual Expenses Section */}
        <section className="print-card card" style={{ padding: '1.5rem', background: 'rgba(255,255,255,0.02)' }}>
          <div style={sectionHeaderStyle}>
            <div style={{ width: '32px', height: '32px', background: 'rgba(16,185,129,0.1)', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <span style={{ fontSize: '1.2rem' }}>💸</span>
            </div>
            <h2 style={sectionTitleStyle}>سجّل مصروفاتك</h2>
          </div>

          <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', alignItems: 'flex-end', marginBottom: '1.5rem' }}>
            <div style={{ flex: 1, minWidth: '150px' }}>
              <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>اسم المصروف</label>
              <input 
                type="text" 
                className="input" 
                value={expName} 
                onChange={e => setExpName(e.target.value)} 
                placeholder="مثلاً: إيجار، رواتب..." 
                style={{ padding: '0.6rem 1rem', fontSize: '0.9rem' }}
              />
            </div>
            <div style={{ width: '120px' }}>
              <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>المبلغ</label>
              <input 
                type="number" 
                className="input" 
                value={expAmount} 
                onChange={e => setExpAmount(e.target.value)} 
                placeholder="0.00" 
                style={{ padding: '0.6rem 1rem', fontSize: '0.9rem' }}
              />
            </div>
            <div style={{ width: '150px' }}>
              <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>التاريخ</label>
              <input 
                type="date" 
                className="input" 
                value={expDate} 
                onChange={e => setExpDate(e.target.value)} 
                style={{ padding: '0.6rem 1rem', fontSize: '0.9rem' }}
              />
            </div>
            <button className="btn-primary" onClick={handleAddExpense} style={{ height: '42px', width: 'auto', padding: '0 1.5rem', borderRadius: '10px' }}>إضافة</button>
          </div>

          {expenses.length > 0 && (
            <div style={{ overflowX: 'auto', borderTop: '1px solid var(--card-border)', paddingTop: '1rem' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'right', fontSize: '0.9rem' }}>
                <thead>
                  <tr style={{ color: 'var(--text-secondary)' }}>
                    <th style={{ padding: '0.5rem' }}>الاسم</th>
                    <th style={{ padding: '0.5rem' }}>المبلغ</th>
                    <th style={{ padding: '0.5rem' }}>التاريخ</th>
                    <th style={{ padding: '0.5rem' }}>حذف</th>
                  </tr>
                </thead>
                <tbody>
                  {expenses.map((exp, idx) => (
                    <tr key={idx} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                      <td style={{ padding: '0.75rem 0.5rem', color: 'var(--text-primary)' }}>{exp.name}</td>
                      <td style={{ padding: '0.75rem 0.5rem', color: '#f87171' }}>${exp.amount.toLocaleString()}</td>
                      <td style={{ padding: '0.75rem 0.5rem', color: 'var(--text-secondary)' }}>{exp.date}</td>
                      <td style={{ padding: '0.75rem 0.5rem' }}>
                        <button onClick={() => handleDeleteExpense(idx)} style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer' }}>🗑️</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Stats Row (Daily metrics legacy) */}
        <div className="card print-card" style={{ background: 'rgba(0,0,0,0.2)', borderRadius: '16px', padding: '1.5rem', border: '1px solid var(--card-border)' }}>
          <h3 style={{ fontSize: '1rem', color: 'var(--text-secondary)', marginBottom: '1rem', fontWeight: 600 }}>تحليل الأداء اليومي</h3>
          <StatsRow data={data} totalExpenses={totalExpenses} />
        </div>

        {/* Charts Section */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: '1.5rem' }}>
          {/* Revenue Chart */}
          <div className="card print-card" style={{ flex: 2 }}>
            <h2 style={{ fontSize: '1.125rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '1.5rem' }}>
              اتجاه الإيرادات اليومية 📈
            </h2>
            <RevenueChart data={data} />
            <div className="print-only" style={{ marginTop: '1rem', color: 'black' }}>
               <strong>ملخص اتجاه الإيرادات:</strong>
               <ul style={{ listStyle: 'none', padding: 0, marginTop: '0.5rem' }}>
                 {Object.entries(dayRevenue)
                   .sort((a, b) => b[0].localeCompare(a[0]))
                   .slice(0, 7)
                   .map(([date, revenue]) => (
                     <li key={date} style={{ marginBottom: '0.2rem' }}>
                       {date}: ${revenue.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                     </li>
                   ))}
               </ul>
            </div>
          </div>

          {/* Top Items Chart */}
          <div className="card print-card" style={{ flex: 1 }}>
            <h2 style={{ fontSize: '1.125rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '1.5rem' }}>
              أفضل 5 عناصر مبيعاً 🏆
            </h2>
            <TopItemsChart data={data} />
            <div className="print-only" style={{ marginTop: '1rem', color: 'black' }}>
               <strong>أفضل 5 عناصر:</strong>
               <ul style={{ listStyle: 'none', padding: 0, marginTop: '0.5rem' }}>
                 {Object.entries(itemCount)
                   .sort((a, b) => b[1] - a[1])
                   .slice(0, 5)
                   .map(([name, qty]) => (
                     <li key={name} style={{ marginBottom: '0.2rem' }}>
                       {name}: {qty} وحدة
                     </li>
                   ))}
               </ul>
            </div>
          </div>
        </div>

        {/* AI Insights Section */}
        {insights ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '2.5rem', marginTop: '1rem' }}>
            
            {/* Problems */}
            {insights.problems?.length > 0 && (
              <section className="card print-card" style={{ padding: '2rem', background: 'rgba(239, 68, 68, 0.02)', borderRadius: '16px', border: '1px solid rgba(239, 68, 68, 0.1)' }}>
                <div style={sectionHeaderStyle}>
                  <h2 style={sectionTitleStyle}>المشاكل المكتشفة</h2>
                  <span
                    style={{
                      ...badgeBase,
                      background: 'rgba(239,68,68,0.12)',
                      color: '#fca5a5',
                      border: '1px solid rgba(239,68,68,0.25)',
                    }}
                  >
                    🔴 {insights.problems.length} {insights.problems.length === 1 ? 'مشكلة' : 'مشاكل'}
                  </span>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  {insights.problems.map((item, i) => (
                    <InsightCard
                      key={i}
                      variant="problem"
                      title={item.title}
                      description={item.description}
                    />
                  ))}
                </div>
              </section>
            )}

            {/* Opportunities */}
            {insights.opportunities?.length > 0 && (
              <section className="card print-card" style={{ padding: '2rem', background: 'rgba(245, 158, 11, 0.02)', borderRadius: '16px', border: '1px solid rgba(245, 158, 11, 0.1)' }}>
                <div style={sectionHeaderStyle}>
                  <h2 style={sectionTitleStyle}>فرص النمو الذهبية</h2>
                  <span
                    style={{
                      ...badgeBase,
                      background: 'rgba(245,158,11,0.12)',
                      color: '#fcd34d',
                      border: '1px solid rgba(245,158,11,0.25)',
                    }}
                  >
                    🟡 {insights.opportunities.length} {insights.opportunities.length === 1 ? 'فرصة' : 'فرص'}
                  </span>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  {insights.opportunities.map((item, i) => (
                    <InsightCard
                      key={i}
                      variant="opportunity"
                      title={item.title}
                      description={item.description}
                    />
                  ))}
                </div>
              </section>
            )}

            {/* Next Steps */}
            {insights.nextSteps?.length > 0 && (
              <section className="card print-card" style={{ padding: '2rem', background: 'rgba(16, 185, 129, 0.02)', borderRadius: '16px', border: '1px solid rgba(16, 185, 129, 0.1)' }}>
                <div style={sectionHeaderStyle}>
                  <h2 style={sectionTitleStyle}>خطة العمل التشغيلية</h2>
                  <span
                    style={{
                      ...badgeBase,
                      background: 'rgba(16,185,129,0.12)',
                      color: '#6ee7b7',
                      border: '1px solid rgba(16,185,129,0.25)',
                    }}
                  >
                    🟢 {insights.nextSteps.length} {insights.nextSteps.length === 1 ? 'إجراء' : 'إجراءات'}
                  </span>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  {insights.nextSteps.map((item, i) => (
                    <InsightCard
                      key={i}
                      variant="nextStep"
                      title={item.action}
                      description={item.reason}
                    />
                  ))}
                </div>
              </section>
            )}
          </div>
        ) : (
          <div className="card print-card" style={{ textAlign: 'center', padding: '3.5rem 2rem' }}>
            <p style={{ color: 'var(--text-secondary)', marginBottom: '0.75rem', fontSize: '1.25rem', fontWeight: 600 }}>
              تعذر تحميل رؤى الذكاء الاصطناعي.
            </p>
            <p style={{ fontSize: '0.95rem', color: 'var(--text-secondary)' }}>
              تأكد من إعداد <code style={{ color: 'var(--accent)', background: 'rgba(16,185,129,0.1)', padding: '0.2rem 0.5rem', borderRadius: '4px' }}>OPENROUTER_API_KEY</code> في ملف البيئة.
            </p>
          </div>
        )}

        {/* Bottom CTA */}
        <div className="no-print" style={{ padding: '2rem 0', display: 'flex', justifyContent: 'center', gap: '1rem' }}>
          <button className="btn-ghost" onClick={handlePrint} style={{ width: 'auto' }}>
            🖨️ طباعة كـ PDF
          </button>
          <button className="btn-primary" onClick={handleAnalyzeNew} style={{ maxWidth: '320px' }}>
            تحليل بيانات جديدة 🚀
          </button>
        </div>

      </div>

      {/* --- AI Chat Feature --- */}
      <div className="no-print" style={{ position: 'fixed', bottom: '2rem', right: '2rem', zIndex: 1000 }}>
        {/* Chat Bubble Button */}
        <button
          onClick={() => setIsChatOpen(!isChatOpen)}
          style={{
            width: '56px',
            height: '56px',
            borderRadius: '50%',
            background: 'var(--accent)',
            boxShadow: '0 4px 20px rgba(16, 185, 129, 0.4)',
            border: 'none',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '1.5rem',
            transition: 'transform 0.2s',
          }}
          onMouseDown={(e) => (e.currentTarget.style.transform = 'scale(0.9)')}
          onMouseUp={(e) => (e.currentTarget.style.transform = 'scale(1)')}
        >
          {isChatOpen ? '✕' : '💬'}
        </button>

        {/* Chat Panel */}
        {isChatOpen && (
          <div
            style={{
              position: 'absolute',
              bottom: '70px',
              right: 0,
              width: '400px',
              height: '500px',
              background: '#1a1a1a',
              border: '1px solid #2a2a2a',
              borderRadius: '16px',
              boxShadow: '0 10px 40px rgba(0,0,0,0.5)',
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
              animation: 'fade-in-up 0.3s ease-out',
            }}
          >
            {/* Header */}
            <div style={{ padding: '1rem', borderBottom: '1px solid #2a2a2a', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#222' }}>
              <span style={{ fontWeight: 700, color: 'var(--text-primary)', fontSize: '0.95rem' }}>اسألني عن بيزنسك</span>
              <button onClick={() => setIsChatOpen(false)} style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', fontSize: '1.25rem' }}>×</button>
            </div>

            {/* Messages */}
            <div style={{ flex: 1, padding: '1rem', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {chatMessages.map((msg, idx) => (
                <div
                  key={idx}
                  style={{
                    alignSelf: msg.role === 'user' ? 'flex-end' : 'flex-start',
                    maxWidth: '85%',
                    padding: '0.75rem 1rem',
                    borderRadius: '12px',
                    fontSize: '0.875rem',
                    lineHeight: 1.4,
                    background: msg.role === 'user' ? 'var(--accent)' : '#2a2a2a',
                    color: 'white',
                    boxShadow: '0 2px 5px rgba(0,0,0,0.1)',
                  }}
                >
                  {msg.content}
                </div>
              ))}
              {isChatLoading && (
                <div style={{ alignSelf: 'flex-start', background: '#2a2a2a', padding: '0.5rem 1rem', borderRadius: '12px', color: 'white' }}>
                  <span className="typing-dots">...</span>
                </div>
              )}
            </div>

            {/* InputArea */}
            <div style={{ padding: '1rem', borderTop: '1px solid #2a2a2a', display: 'flex', gap: '0.5rem' }}>
              <input
                type="text"
                placeholder="اسأل المحاسب الذكي..."
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
                style={{
                  flex: 1,
                  background: '#0a0a0a',
                  border: '1px solid #333',
                  borderRadius: '10px',
                  padding: '0.5rem 0.875rem',
                  color: 'white',
                  fontSize: '0.875rem',
                  outline: 'none',
                }}
              />
              <button
                onClick={handleSendMessage}
                disabled={isChatLoading || !chatInput.trim()}
                style={{
                  padding: '0 1rem',
                  background: 'var(--accent)',
                  border: 'none',
                  borderRadius: '10px',
                  color: '#022c22',
                  fontWeight: 700,
                  cursor: (isChatLoading || !chatInput.trim()) ? 'not-allowed' : 'pointer',
                  opacity: (isChatLoading || !chatInput.trim()) ? 0.5 : 1,
                }}
              >
                إرسال
              </button>
            </div>
          </div>
        )}
      </div>

      <style jsx>{`
        .typing-dots {
          animation: blink 1.4s infinite both;
          font-weight: bold;
        }
        @keyframes blink {
          0% { opacity: .2; }
          20% { opacity: 1; }
          100% { opacity: .2; }
        }
      `}</style>
    </main>
  );
}
