import { Wifi, AlertTriangle, Bot, GitFork, ListTodo, Zap } from 'lucide-react';
import { useGateway } from '../store/gateway';
import EmptyState from '../components/EmptyState';

export default function HomePage() {
  const { connected, defaultModel, activeAgentCount, activeSubagentCount, queuedTasks, recentErrors, activityFeed } = useGateway();

  return (
    <div className="content-area">
      <header className="section-header">
        <h1 className="section-title accent-gradient">System Overview</h1>
        <p className="section-subtitle">Real-time telemetry from the OpenClaw gateway.</p>
      </header>

      {/* Stats Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1.5rem', marginBottom: '2.5rem' }}>
        <div className="glass-panel stat-card hover-lift hover-glow">
          <div className="stat-card-header">
            <span className="text-secondary" style={{ fontSize: '0.85rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Gateway status</span>
            <div className="stat-icon">
              <Wifi size={18} color={connected ? 'var(--accent-primary)' : 'var(--accent-secondary)'} />
            </div>
          </div>
          <div className="stat-card-value" style={{ color: connected ? 'var(--accent-primary)' : 'var(--accent-secondary)' }}>
            {connected ? 'OPERATIONAL' : 'OFFLINE'}
          </div>
          <div className="stat-card-sub" style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            <div className={`status-dot ${connected ? 'subtle-pulse' : ''}`} style={{ width: '6px', height: '6px', background: connected ? 'var(--accent-primary)' : 'var(--accent-secondary)' }} />
            {defaultModel ? `Primary: ${defaultModel}` : 'No active model'}
          </div>
        </div>

        <div className="glass-panel stat-card hover-lift hover-glow">
          <div className="stat-card-header">
            <span className="text-secondary" style={{ fontSize: '0.85rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Active Agents</span>
            <div className="stat-icon">
              <Bot size={18} color="var(--accent-tertiary)" />
            </div>
          </div>
          <div className="stat-card-value text-gradient">{activeAgentCount}</div>
          <div className="stat-card-sub">Processes currently executing</div>
        </div>

        <div className="glass-panel stat-card hover-lift hover-glow">
          <div className="stat-card-header">
            <span className="text-secondary" style={{ fontSize: '0.85rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Subagent Fleet</span>
            <div className="stat-icon">
              <GitFork size={18} color="#ff00ff" />
            </div>
          </div>
          <div className="stat-card-value" style={{ color: '#ff00ff' }}>{activeSubagentCount}</div>
          <div className="stat-card-sub">Spawned autonomous workers</div>
        </div>

        <div className="glass-panel stat-card hover-lift hover-glow">
          <div className="stat-card-header">
            <span className="text-secondary" style={{ fontSize: '0.85rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Task Velocity</span>
            <div className="stat-icon">
              <ListTodo size={18} color="#ffa100" />
            </div>
          </div>
          <div className="stat-card-value" style={{ color: '#ffa100' }}>{queuedTasks}</div>
          <div className="stat-card-sub">Items in processing queue</div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '1.5rem', minHeight: '400px' }}>
        {/* Terminal / Errors */}
        <div className="glass-panel shimmer" style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ padding: '1.25rem 1.5rem', borderBottom: '1px solid var(--border-light)', background: 'rgba(255,255,255,0.02)', fontWeight: 700, fontSize: '0.95rem', display: 'flex', alignItems: 'center', gap: '0.75rem', fontFamily: 'var(--font-heading)' }}>
            <AlertTriangle size={18} color="var(--accent-secondary)" /> 
            <span className="accent-gradient">System Diagnostics</span>
          </div>
          <div style={{ flex: 1, overflowY: 'auto', padding: '1rem' }}>
            {recentErrors.length === 0 ? (
              <EmptyState icon={AlertTriangle} title="Clean Slate" description="No system anomalies or agent errors detected in the current session." connected={connected} />
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                {recentErrors.map((e, i) => (
                  <div key={i} className="error-row" style={{ display: 'flex', gap: '1rem', padding: '1rem', background: 'rgba(255,0,85,0.03)', border: '1px solid rgba(255,0,85,0.1)', borderRadius: 'var(--radius-sm)' }}>
                    <div className="severity-dot error" style={{ marginTop: '0.25rem' }} />
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.25rem' }}>
                        <span style={{ fontWeight: 700, color: 'var(--accent-secondary)', fontSize: '0.8rem' }}>{e.agent}</span>
                        <span className="text-muted" style={{ fontSize: '0.75rem', fontFamily: 'var(--font-mono)' }}>{e.time}</span>
                      </div>
                      <div className="text-secondary" style={{ fontSize: '0.9rem' }}>{e.message}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Activity Feed */}
        <div className="glass-panel" style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ padding: '1.25rem 1.5rem', borderBottom: '1px solid var(--border-light)', background: 'rgba(255,255,255,0.02)', fontWeight: 700, fontSize: '0.95rem', fontFamily: 'var(--font-heading)' }}>
            Live Stream
          </div>
          <div style={{ flex: 1, overflowY: 'auto', padding: '0.5rem' }}>
            {activityFeed.length === 0 ? (
              <div className="text-muted" style={{ padding: '3rem 1.5rem', textAlign: 'center', fontSize: '0.9rem' }}>
                Waiting for telemetry...
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                {activityFeed.map((a, i) => (
                  <div key={i} className="activity-row" style={{ borderBottom: '1px solid var(--border-light)', padding: '0.85rem 1rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.2rem' }}>
                      <span className="text-muted" style={{ fontSize: '0.7rem', fontWeight: 700, fontFamily: 'var(--font-mono)' }}>{a.time}</span>
                      <Zap size={10} color="var(--accent-primary)" />
                    </div>
                    <div style={{ fontSize: '0.85rem', color: 'var(--text-primary)' }}>{a.text}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
