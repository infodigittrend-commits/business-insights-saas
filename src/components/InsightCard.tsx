interface InsightCardProps {
  variant: 'problem' | 'opportunity' | 'nextStep';
  title: string;
  description: string;
}

const VARIANT_STYLES = {
  problem: {
    borderColor: 'var(--problem)',
    iconBg: 'rgba(239,68,68,0.15)',
    titleColor: '#fca5a5',
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
        <path
          d="M12 9v4M12 17h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"
          stroke="#ef4444"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    ),
  },
  opportunity: {
    borderColor: 'var(--opportunity)',
    iconBg: 'rgba(245,158,11,0.15)',
    titleColor: '#fcd34d',
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
        <path
          d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"
          stroke="#f59e0b"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    ),
  },
  nextStep: {
    borderColor: 'var(--accent)',
    iconBg: 'rgba(16,185,129,0.15)',
    titleColor: '#6ee7b7',
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
        <path
          d="M9 12l2 2 4-4M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
          stroke="#10b981"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    ),
  },
};

export default function InsightCard({ variant, title, description }: InsightCardProps) {
  const styles = VARIANT_STYLES[variant];

  return (
    <div
      className="card"
      style={{
        background: 'var(--card)',
        border: '1px solid var(--border)',
        borderLeft: `3px solid ${styles.borderColor}`,
        borderRadius: 'var(--radius)',
        padding: '1.25rem 1.5rem',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.75rem' }}>
        <div
          style={{
            flexShrink: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: '34px',
            height: '34px',
            borderRadius: '8px',
            background: styles.iconBg,
            marginTop: '1px',
          }}
        >
          {styles.icon}
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <h4
            style={{
              fontSize: '0.9375rem',
              fontWeight: 600,
              color: styles.titleColor,
              marginBottom: '0.375rem',
              lineHeight: 1.3,
            }}
          >
            {title}
          </h4>
          <p
            style={{
              fontSize: '0.875rem',
              color: 'var(--text-secondary)',
              lineHeight: 1.6,
            }}
          >
            {description}
          </p>
        </div>
      </div>
    </div>
  );
}
