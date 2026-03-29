import { Unplug, Wifi } from 'lucide-react';

interface EmptyStateProps {
  icon?: any;
  title: string;
  description: string;
  connected: boolean;
}

export default function EmptyState({ icon: Icon, title, description, connected }: EmptyStateProps) {
  return (
    <div className="shimmer" style={{
      display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
      padding: '4rem 2rem', textAlign: 'center', flex: 1, minHeight: '300px',
      background: 'rgba(255,255,255,0.01)', borderRadius: 'var(--radius-lg)',
      border: '1px dashed var(--border-light)',
    }}>
      <div style={{
        width: '80px', height: '80px', borderRadius: '24px',
        background: connected ? 'rgba(0,242,255,0.08)' : 'rgba(255,0,85,0.08)',
        display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '1.5rem',
        boxShadow: connected ? '0 0 30px rgba(0,242,255,0.1)' : '0 0 30px rgba(255,0,85,0.1)',
        border: `1px solid ${connected ? 'rgba(0,242,255,0.2)' : 'rgba(255,0,85,0.2)'}`,
      }}>
        {Icon ? <Icon size={32} color={connected ? 'var(--accent-primary)' : 'var(--accent-secondary)'} /> :
          connected ? <Wifi size={32} color="var(--accent-primary)" /> : <Unplug size={32} color="var(--accent-secondary)" />}
      </div>
      <h3 style={{ 
        margin: '0 0 0.75rem', 
        fontSize: '1.35rem', 
        fontWeight: 700,
        fontFamily: 'var(--font-heading)',
        color: 'var(--text-primary)' 
      }}>{title}</h3>
      <p className="text-secondary" style={{ 
        fontSize: '1rem', 
        lineHeight: 1.6, 
        maxWidth: '420px',
        margin: 0
      }}>{description}</p>
      {!connected && (
        <div style={{ 
          marginTop: '2rem', 
          padding: '0.75rem 1.25rem', 
          background: 'rgba(255,170,0,0.1)', 
          borderRadius: 'var(--radius-sm)',
          border: '1px solid rgba(255,170,0,0.2)',
          fontSize: '0.85rem', 
          color: '#ffaa00', 
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem'
        }}>
          <Wifi size={14} />
          Connect to an OpenClaw gateway in Setup to populate data.
        </div>
      )}
    </div>
  );
}
