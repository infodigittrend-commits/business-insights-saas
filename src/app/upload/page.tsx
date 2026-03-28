'use client';

import { useEffect, useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { verifyToken } from '@/lib/auth';
import { parseAndClean } from '@/lib/dataParser';
import FileUpload from '@/components/FileUpload';

const SAMPLE_CSV = "date,item_or_service,quantity,price,payment_method\n2023-11-01,Consultation,2,125.00,card\n2023-11-01,Product A,1,40.00,cash\n2023-11-01,Service B,3,25.00,card\n2023-11-02,Membership,1,180.00,card\n2023-11-02,Retail Item,1,90.00,cash";

export default function UploadPage() {
  const router = useRouter();
  const [authChecked, setAuthChecked] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [businessType, setBusinessType] = useState('');
  const [businessProblem, setBusinessProblem] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [statusText, setStatusText] = useState('');
  const abortRef = useRef(false);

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
      } else {
        setAuthChecked(true);
      }
    });
  }, [router]);

  async function handleAnalyze() {
    if (!file) return;
    setError('');
    setLoading(true);
    setStatusText('جاري قراءة ملفك...');
    abortRef.current = false;

    try {
      const buffer = await file.arrayBuffer();
      setStatusText('جاري تنظيف بياناتك...');
      const cleaned = parseAndClean(buffer, file.name);

      if (cleaned.length === 0) {
        setError(
          'لم يتم العثور على صفوف صالحة بعد التنظيف. تأكد من أن ملفك يحتوي على أعمدة "التاريخ" و"السعر" ببيانات صالحة.'
        );
        setLoading(false);
        return;
      }

      localStorage.setItem('cleanedData', JSON.stringify(cleaned));

      setStatusText('جاري توليد رؤى الذكاء الاصطناعي... قد يستغرق هذا بعض الوقت');

      const res = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          data: cleaned,
          businessType,
          businessProblem
        }),
      });

      const json = await res.json();

      if (!res.ok || json.error) {
        setError(json.error ?? 'فشل التحليل. يرجى المحاولة مرة أخرى.');
        setLoading(false);
        return;
      }

      localStorage.setItem('insights', JSON.stringify(json));
      localStorage.setItem('businessType', businessType);
      localStorage.setItem('businessProblem', businessProblem);
      router.push('/insights');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unknown error';
      setError(`فشلت معالجة ملفك: ${msg}`);
      setLoading(false);
    }
  }

  function downloadSampleData() {
    const blob = new Blob([SAMPLE_CSV], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'sample_business_data.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  if (!authChecked) {
    return (
      <main style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg)' }}>
        <span className="spinner" style={{ width: '2rem', height: '2rem', borderTopColor: 'var(--accent)' }} />
      </main>
    );
  }

  return (
    <main
      style={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        background: 'var(--bg)',
        position: 'relative',
        overflow: 'hidden'
      }}
    >
      {/* Background Orbs */}
      <div style={{ position: 'absolute', top: '-10%', left: '-5%', width: '500px', height: '500px', background: 'var(--accent)', borderRadius: '50%', filter: 'blur(150px)', opacity: 0.1, zIndex: 0, pointerEvents: 'none' }} />
      
      {/* Nav */}
      <nav
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '1rem 2rem',
          borderBottom: '1px solid var(--card-border)',
          background: 'rgba(10, 10, 10, 0.6)',
          backdropFilter: 'blur(12px)',
          zIndex: 10,
          position: 'sticky',
          top: 0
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
      </nav>

      <div
        style={{
          flex: 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '3rem 1.5rem',
          zIndex: 1
        }}
        className="animate-fade-in-up"
      >
        <div style={{ width: '100%', maxWidth: '900px', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '3rem', alignItems: 'center' }}>
          
          {/* Left Column: Info & Steps */}
          <div style={{ paddingRight: '1rem' }}>
            <h1
              style={{
                fontSize: '2.5rem',
                fontWeight: 800,
                color: 'var(--text-primary)',
                marginBottom: '1rem',
                lineHeight: 1.2
              }}
            >
              افهم مبيعاتك<br/> <span style={{ color: 'var(--accent)' }}>بدون مجهود.</span>
            </h1>
            <p
              style={{
                fontSize: '1rem',
                color: 'var(--text-secondary)',
                marginBottom: '2rem',
                lineHeight: 1.6
              }}
            >
              ارفع بيانات مبيعاتك أو عملياتك بصيغة Excel أو CSV. ستقوم خوارزمياتنا بتنظيف البيانات واستخراج أكثر الرؤى قيمة للنمو في دقائق.
            </p>

            {/* How it works steps */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', marginBottom: '2.5rem' }}>
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: '1rem' }}>
                <div style={{ width: '28px', height: '28px', borderRadius: '50%', background: 'rgba(255,255,255,0.05)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--accent)', fontWeight: 700, fontSize: '0.875rem', flexShrink: 0 }}>1</div>
                <div>
                  <h4 style={{ color: 'var(--text-primary)', fontWeight: 600, fontSize: '0.95rem', marginBottom: '0.2rem' }}>ارفع ملف المبيعات</h4>
                  <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>ندعم ملفات CSV و Excel.</p>
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: '1rem' }}>
                <div style={{ width: '28px', height: '28px', borderRadius: '50%', background: 'rgba(255,255,255,0.05)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--accent)', fontWeight: 700, fontSize: '0.875rem', flexShrink: 0 }}>2</div>
                <div>
                  <h4 style={{ color: 'var(--text-primary)', fontWeight: 600, fontSize: '0.95rem', marginBottom: '0.2rem' }}>المعالجة التلقائية</h4>
                  <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>يتم تنظيف البيانات عبر الذكاء الاصطناعي محلياً.</p>
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: '1rem' }}>
                <div style={{ width: '28px', height: '28px', borderRadius: '50%', background: 'var(--accent-glow)', border: '1px solid var(--accent)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--accent)', fontWeight: 700, fontSize: '0.875rem', flexShrink: 0 }}>3</div>
                <div>
                  <h4 style={{ color: 'var(--text-primary)', fontWeight: 600, fontSize: '0.95rem', marginBottom: '0.2rem' }}>احصل على الرؤى</h4>
                  <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>لوحة تحكم كاملة تكشف الفرص والمشاكل.</p>
                </div>
              </div>
            </div>

            {/* Sample Data Button */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <button 
                className="btn-ghost" 
                onClick={downloadSampleData} 
                style={{ width: 'auto', fontSize: '0.9rem', padding: '0.5rem 1.25rem' }}
              >
                تنزيل بيانات تجريبية (CSV) 📥
              </button>
            </div>
          </div>

          {/* Right Column: Upload Card */}
          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', background: 'rgba(20,20,20,0.8)' }}>
            
            <h3 style={{ fontSize: '1.125rem', fontWeight: 600, color: 'var(--text-primary)', textAlign: 'center' }}>
              خطوة اختيارية: عرفنا على بيزنسك
            </h3>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              <div>
                <label className="label" htmlFor="business-type">ما نوع بيزنسك؟</label>
                <select 
                  id="business-type"
                  className="input" 
                  value={businessType} 
                  onChange={(e) => setBusinessType(e.target.value)}
                  style={{ cursor: 'pointer', appearance: 'none', background: 'rgba(0,0,0,0.5) url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'24\' height=\'24\' viewBox=\'0 0 24 24\' fill=\'none\' stroke=\'%2394a3b8\' stroke-width=\'2\' stroke-linecap=\'round\' stroke-linejoin=\'round\'%3E%3Cpolyline points=\'6 9 12 15 18 9\'%3E%3C/polyline%3E%3C/svg%3E") no-repeat left 1rem center' }}
                >
                  <option value="" disabled>اختر نوع بيزنسك</option>
                  <option value="مطعم أو كافيه">🍽️ مطعم أو كافيه</option>
                  <option value="عيادة أو مركز طبي">🏥 عيادة أو مركز طبي</option>
                  <option value="جيم أو سنتر رياضي">💪 جيم أو سنتر رياضي</option>
                  <option value="متجر تجزئة">🛍️ متجر تجزئة</option>
                  <option value="صالون أو سبا">💇 صالون أو سبا</option>
                  <option value="فندق أو شقق مفروشة">🏨 فندق أو شقق مفروشة</option>
                  <option value="غيره">📦 غيره</option>
                </select>
              </div>

              <div>
                <label className="label" htmlFor="business-problem">إيه أكبر مشكلة عندك دلوقتي؟</label>
                <select 
                  id="business-problem"
                  className="input" 
                  value={businessProblem} 
                  onChange={(e) => setBusinessProblem(e.target.value)}
                  style={{ cursor: 'pointer', appearance: 'none', background: 'rgba(0,0,0,0.5) url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'24\' height=\'24\' viewBox=\'0 0 24 24\' fill=\'none\' stroke=\'%2394a3b8\' stroke-width=\'2\' stroke-linecap=\'round\' stroke-linejoin=\'round\'%3E%3Cpolyline points=\'6 9 12 15 18 9\'%3E%3C/polyline%3E%3C/svg%3E") no-repeat left 1rem center' }}
                >
                  <option value="" disabled>اختر أكبر مشكلة</option>
                  <option value="المبيعات نازلة">📉 المبيعات نازلة</option>
                  <option value="التكاليف عالية">💸 التكاليف عالية</option>
                  <option value="عدد العملاء قليل">👥 عدد العملاء قليل</option>
                  <option value="العملاء مش بيرجعوا">🔄 العملاء مش بيرجعوا</option>
                  <option value="مش عارف أقرأ الأرقام">📊 مش عارف أقرأ الأرقام</option>
                  <option value="مش عارف المشكلة فين">❓ مش عارف المشكلة فين</option>
                </select>
              </div>
            </div>

            <h3 style={{ fontSize: '1.125rem', fontWeight: 600, color: 'var(--text-primary)', textAlign: 'center', marginTop: '0.5rem' }}>
              ابدأ التحليل الآن
            </h3>

            <FileUpload onFile={setFile} disabled={loading} />

            {/* Column hint */}
            <div
              style={{
                background: 'rgba(255,255,255,0.02)',
                border: '1px solid var(--card-border)',
                borderRadius: '12px',
                padding: '1rem',
              }}
            >
              <p style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)', marginBottom: '0.75rem', fontWeight: 600 }}>
                الأعمدة المطلوبة (سيتم استنتاج الباقي):
              </p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                {['التاريخ ✓', 'المنتج أو الخدمة', 'الكمية', 'السعر ✓', 'طريقة الدفع'].map((col) => (
                  <span
                    key={col}
                    style={{
                      fontSize: '0.75rem',
                      fontWeight: col.includes('✓') ? 700 : 500,
                      padding: '0.3rem 0.75rem',
                      background: col.includes('✓') ? 'rgba(16,185,129,0.15)' : 'rgba(255,255,255,0.05)',
                      border: `1px solid ${col.includes('✓') ? 'rgba(16,185,129,0.3)' : 'var(--card-border)'}`,
                      borderRadius: '999px',
                      color: col.includes('✓') ? '#34d399' : 'var(--text-secondary)',
                    }}
                  >
                    {col}
                  </span>
                ))}
              </div>
            </div>

            {error && <p className="error-msg" role="alert">{error}</p>}

            {loading ? (
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '0.75rem',
                  padding: '1rem 0',
                }}
              >
                <span className="spinner" style={{ width: '2rem', height: '2rem', borderTopColor: 'var(--accent)' }} />
                <p style={{ fontSize: '0.95rem', fontWeight: 500, color: 'var(--accent)' }}>{statusText}</p>
              </div>
            ) : (
              <button
                className="btn-primary"
                onClick={handleAnalyze}
                disabled={!file || !businessType || !businessProblem || loading}
                style={{ height: '3.5rem', fontSize: '1.05rem', opacity: (!file || !businessType || !businessProblem) ? 0.5 : 1 }}
              >
                تحليل بياناتي السحابية 🚀
              </button>
            )}
          </div>

        </div>
      </div>
    </main>
  );
}
