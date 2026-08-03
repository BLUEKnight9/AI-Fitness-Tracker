import { Construction } from 'lucide-react';

export default function Placeholder({ title }) {
  return (
    <div style={{
      padding: '32px',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      minHeight: '60vh',
      gap: '16px',
      color: 'var(--text-muted)',
      textAlign: 'center',
    }}>
      <Construction size={48} />
      <h2 style={{ color: 'var(--text-heading)', margin: 0 }}>{title}</h2>
      <p style={{ fontSize: '14px' }}>This page is coming soon.</p>
    </div>
  );
}
