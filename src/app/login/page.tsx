'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { signToken } from '@/lib/auth';

const DEMO_EMAIL = 'demo@business.com';
const DEMO_PASSWORD = 'demo123';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');

    if (email.trim() !== DEMO_EMAIL || password !== DEMO_PASSWORD) {
      setError('البريد الإلكتروني أو كلمة المرور غير صحيحة. استخدم demo@business.com / demo123');
      return;
    }

    setLoading(true);
    try {
      const token = await signToken(email.trim());
      localStorage.setItem('token', token);
      router.push('/upload');
    } catch {
      setError('فشل التوثيق. يرجى المحاولة مرة أخرى.');
      setLoading(false);
    }
  }

  return (
    <main style={{ minHeight: '100vh', display: 'flex', background: 'var(--bg)' }}>
      {/* Visual / Value Prop Panel */}
      <div
        style={{
          flex: 1,
          display: 'none',
          flexDirection: 'column',
          justifyContent: 'center',
          padding: '4rem',
          background: 'radial-gradient(ellipse at bottom left, rgba(16, 185, 129, 0.15), transparent 60%)',
          borderLeft: '1px solid var(--card-border)',
          position: 'relative',
          overflow: 'hidden',
        }}
        className="hidden md:flex"
      >
        <div className="animate-fade-in-up" style={{ zIndex: 1, position: 'relative' }}>
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: '64px',
              height: '64px',
              background: 'var(--accent)',
              boxShadow: '0 0 40px var(--accent-glow)',
              borderRadius: '20px',
              marginBottom: '2rem',
              animation: 'float 6s ease-in-out infinite'
            }}
          >
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none">
              <path d="M3 3h18v2H3V3zm0 4h18v2H3V7zm0 4h12v2H3v-2zm0 4h12v2H3v-2zm14 0l3 3-3 3v-6z" fill="#022c22" />
            </svg>
          </div>
          <div style={{ display: 'inline-block' }}>
            <h1 className="typewriter" style={{ fontSize: '3.5rem', fontWeight: 800, lineHeight: 1.2, marginBottom: '1.5rem', color: '#fff' }}>
              ارتقِ بعملك إلى مستوى آخر.
            </h1>
          </div>
          <p style={{ fontSize: '1.25rem', color: 'var(--text-secondary)', maxWidth: '500px', lineHeight: 1.6 }}>
            تحليلات مالية متقدمة مدعومة بالذكاء الاصطناعي تمكنك من اتخاذ قرارات دقيقة تضاعف أرباحك وتزيد من كفاءة التشغيل بنقرة واحدة.
          </p>

          <div style={{ display: 'flex', gap: '2rem', marginTop: '3rem' }}>
            <div>
              <h3 style={{ fontSize: '2rem', fontWeight: 700, color: 'var(--accent)' }}>2x</h3>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>زيادة سريعة في الأرباح</p>
            </div>
            <div>
              <h3 style={{ fontSize: '2rem', fontWeight: 700, color: 'var(--accent)' }}>99%</h3>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>دقة قراءة البيانات</p>
            </div>
          </div>
        </div>

        {/* Abstract floating element */}
        <div style={{
          position: 'absolute',
          top: '20%',
          right: '-10%',
          width: '400px',
          height: '400px',
          background: 'var(--card)',
          borderRadius: '50%',
          filter: 'blur(80px)',
          opacity: 0.5,
          zIndex: 0
        }} />
      </div>

      {/* Login Panel */}
      <div
        style={{
          flex: 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '2rem',
          position: 'relative'
        }}
      >
        <div style={{ width: '100%', maxWidth: '420px', animation: 'fadeInUp 0.8s ease' }}>
          
          <div style={{ textAlign: 'center', marginBottom: '2.5rem' }} className="md:hidden">
            <h1 style={{ fontSize: '2rem', fontWeight: 700, color: 'var(--text-primary)' }}>رؤى الأعمال</h1>
            <p style={{ color: 'var(--accent)', marginTop: '0.5rem' }}>بوابة الذكاء الاصطناعي</p>
          </div>

          <div className="card">
            <h2 style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '0.5rem' }}>
              مرحباً بعودتك 👋
            </h2>
            <p style={{ color: 'var(--text-secondary)', marginBottom: '2rem', fontSize: '0.95rem' }}>
              قم بتسجيل الدخول للوصول إلى لوحة التحكم الخاصة بك.
            </p>

            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              <div>
                <label className="label" htmlFor="email">البريد الإلكتروني</label>
                <input
                  id="email"
                  type="email"
                  className="input"
                  placeholder="demo@business.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  autoComplete="email"
                />
              </div>

              <div>
                <label className="label" htmlFor="password">كلمة المرور</label>
                <input
                  id="password"
                  type="password"
                  className="input"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  autoComplete="current-password"
                />
              </div>

              {error && <p className="error-msg" role="alert">{error}</p>}

              <button type="submit" className="btn-primary" disabled={loading} style={{ marginTop: '0.5rem' }}>
                {loading ? (
                  <><span className="spinner" /> جاري الدخول...</>
                ) : (
                  'تسجيل الدخول'
                )}
              </button>
            </form>

            <div style={{ marginTop: '2rem', paddingTop: '1.5rem', borderTop: '1px solid var(--card-border)' }}>
              <p style={{ textAlign: 'center', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                بيانات التجربة المباشرة للتطبيق:<br/>
                <strong style={{ color: 'var(--accent)', display:'block', marginTop: '0.5rem' }}>demo@business.com / demo123</strong>
              </p>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
