import { useState } from 'react';
import { LobsterTank } from '../components/LobsterTank';
import { Terminal, AlertCircle, StopCircle, RefreshCw, Crosshair, MessageSquare, Wrench, Bot } from 'lucide-react';
import { useGateway } from '../store/gateway';
import EmptyState from '../components/EmptyState';

// Transform gateway agentTree into the flat array the LobsterTank component expects
function flattenTree(tree: any, depth = 0): any[] {
  if (!tree) return [];
  const result: any[] = [];
  // Only add non-root nodes (agents/subagents)
  if (depth > 0) {
    result.push({
      id: tree.id,
      name: tree.name,
      theme: tree.theme,
      status: tree.status === 'running' ? 'Thinking...' : tree.status === 'idle' ? 'Idle' : tree.status === 'approval' ? 'Needs Approval' : 'Error',
      state: tree.status === 'running' ? 'thinking' : tree.status,
      currentTask: tree.currentTask || '',
      model: tree.model,
      hasSubagent: tree.children.length > 0,
      recentChat: '',
      workspace: '',
      sessionId: '',
      recentMessages: [],
      liveTools: tree.tools || [],
      subagents: tree.children.map((c: any) => ({ name: c.name, model: c.model, status: c.status })),
      lastResult: '',
    });
  }
  for (const child of tree.children || []) {
    result.push(...flattenTree(child, depth + 1));
  }
  return result;
}

const TankPage: React.FC = () => {
  const { connected, agentTree, activityFeed } = useGateway();
  const agents = agentTree ? flattenTree(agentTree) : [];
  const [selectedAgent] = useState<any>(null);

  const handleControl = (action: string) => {
    if (!selectedAgent) return;
    console.log(`[OpenClaw] ${action} agent:`, selectedAgent.id);
  };

  const roleColor = (role: string) => {
    if (role === 'user') return '#00f0ff';
    if (role === 'tool') return '#ffaa00';
    if (role === 'system') return '#ff00ff';
    return 'var(--text-secondary)';
  };

  return (
    <div className="tank-layout">
      <div className="tank-main">
        <div className="tank-container glass-panel shimmer">
          {agents.length > 0 ? (
            <LobsterTank agents={agents} />
          ) : (
            <EmptyState title="The Tank is Empty" description="Agents will appear as autonomous entities here when connected to the OpenClaw gateway." connected={connected} />
          )}
        </div>

        {/* Event Ticker */}
        <div className="event-ticker glass-panel">
          <div className="ticker-header">
            <Terminal size={16} color="var(--accent-primary)" />
            <span className="text-secondary" style={{ fontSize: '0.85rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Telemetry Stream</span>
          </div>
          <div className="ticker-content" style={{ background: 'rgba(0,0,0,0.2)' }}>
            {activityFeed.length === 0 ? (
              <div className="text-muted" style={{ fontSize: '0.8rem', padding: '1rem', fontStyle: 'italic' }}>Awaiting gateway telemetry synchronization...</div>
            ) : activityFeed.map((evt, i) => (
              <div key={i} style={{ fontFamily: 'var(--font-mono)', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '0.5rem', padding: '0 0.5rem', borderLeft: '2px solid var(--border-light)' }}>
                <span style={{ color: 'var(--accent-primary)', opacity: 0.6 }}>[{evt.time}]</span> {evt.text}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Agent Detail Panel */}
      <div className="agent-details glass-panel" style={{ width: '400px', display: 'flex', flexDirection: 'column' }}>
        <div style={{ padding: '1.5rem', flex: 1, overflowY: 'auto' }}>
          {/* Approval Queue */}
          {agents.some(a => a.state === 'approval') && (
            <div className="subtle-pulse" style={{ padding: '1.25rem', background: 'rgba(255, 0, 85, 0.08)', border: '1px solid rgba(255,0,85,0.3)', borderRadius: 'var(--radius-md)', marginBottom: '1.5rem' }}>
              <h4 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', margin: '0 0 1rem', color: 'var(--accent-secondary)', fontSize: '0.95rem', fontWeight: 800, fontFamily: 'var(--font-heading)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                <AlertCircle size={18} /> Approval Required ({agents.filter(a => a.state === 'approval').length})
              </h4>
              {agents.filter(a => a.state === 'approval').map(a => (
                <div key={a.id} style={{ padding: '1rem', background: 'var(--bg-deep)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-light)' }}>
                  <div style={{ fontWeight: 700, fontSize: '1rem', marginBottom: '0.25rem' }}>{a.name}</div>
                  <div className="text-secondary" style={{ fontSize: '0.85rem', marginBottom: '1rem' }}>{a.currentTask || 'Awaiting human verification...'}</div>
                  <div style={{ display: 'flex', gap: '0.75rem' }}>
                    <button className="btn-primary" style={{ flex: 1, padding: '0.65rem', fontSize: '0.85rem' }} onClick={() => handleControl('approve')}>Authorize</button>
                    <button style={{ flex: 1, padding: '0.65rem', fontSize: '0.85rem', background: 'var(--bg-elevated)', border: '1px solid var(--border-light)', color: 'white', borderRadius: 'var(--radius-sm)', cursor: 'pointer', fontWeight: 600 }} onClick={() => handleControl('kill')}>Terminate</button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {selectedAgent ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
              <header>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.5rem' }}>
                  <div style={{ width: '14px', height: '14px', borderRadius: '50%', background: selectedAgent.theme, boxShadow: `0 0 12px ${selectedAgent.theme}` }} />
                  <h3 style={{ margin: 0, color: 'var(--text-primary)', fontSize: '1.5rem', fontFamily: 'var(--font-heading)' }}>
                    {selectedAgent.name}
                  </h3>
                </div>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <span style={{ padding: '0.25rem 0.65rem', background: 'var(--bg-elevated)', borderRadius: '20px', fontSize: '0.7rem', fontWeight: 700, color: 'var(--text-secondary)', border: '1px solid var(--border-light)' }}>
                    ID: {selectedAgent.id.slice(0, 8)}
                  </span>
                  <span style={{ padding: '0.25rem 0.65rem', background: 'var(--accent-hover)', borderRadius: '20px', fontSize: '0.7rem', fontWeight: 700, color: 'var(--accent-primary)', border: '1px solid var(--border-accent)' }}>
                    {selectedAgent.status}
                  </span>
                </div>
              </header>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div style={{ padding: '0.75rem 1rem', background: 'var(--bg-deep)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-light)' }}>
                  <div className="text-muted" style={{ fontSize: '0.65rem', fontWeight: 700, textTransform: 'uppercase', marginBottom: '0.25rem' }}>Core Model</div>
                  <div style={{ fontWeight: 700, fontSize: '0.9rem', fontFamily: 'var(--font-mono)' }}>{selectedAgent.model}</div>
                </div>
                <div style={{ padding: '0.75rem 1rem', background: 'var(--bg-deep)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-light)' }}>
                  <div className="text-muted" style={{ fontSize: '0.65rem', fontWeight: 700, textTransform: 'uppercase', marginBottom: '0.25rem' }}>Heartbeat</div>
                  <div style={{ fontWeight: 700, fontSize: '0.9rem', color: 'var(--accent-primary)' }}>ACTIVE</div>
                </div>
              </div>

              {selectedAgent.currentTask && (
                <div className="glass-panel" style={{ padding: '1rem', background: 'rgba(255,255,255,0.02)' }}>
                  <div className="drawer-section-title">Current Objective</div>
                  <div style={{ fontSize: '0.95rem', lineHeight: 1.5, color: 'var(--text-primary)', borderLeft: `4px solid ${selectedAgent.theme}`, paddingLeft: '1rem' }}>
                    {selectedAgent.currentTask}
                  </div>
                </div>
              )}

              <section>
                <div className="drawer-section-title"><Wrench size={14} /> Active Capabilities</div>
                {selectedAgent.liveTools.length > 0 ? (
                  <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                    {selectedAgent.liveTools.map((t: string) => (
                      <span key={t} style={{ padding: '0.35rem 0.75rem', background: 'var(--bg-elevated)', border: '1px solid var(--border-light)', color: 'var(--text-primary)', borderRadius: 'var(--radius-sm)', fontSize: '0.75rem', fontWeight: 600, fontFamily: 'var(--font-mono)' }}>{t}</span>
                    ))}
                  </div>
                ) : (
                  <div className="text-muted" style={{ fontSize: '0.85rem' }}>No specialized tools in use.</div>
                )}
              </section>

              {selectedAgent.recentMessages.length > 0 && (
                <section>
                  <div className="drawer-section-title"><MessageSquare size={14} /> Communication Logs</div>
                  <div style={{ maxHeight: '200px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.5rem', paddingRight: '0.5rem' }}>
                    {selectedAgent.recentMessages.map((msg: any, i: number) => (
                      <div key={i} style={{ padding: '0.85rem', background: 'var(--bg-deep)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-light)', borderLeft: `3px solid ${roleColor(msg.role)}` }}>
                        <div style={{ fontSize: '0.65rem', fontWeight: 800, color: roleColor(msg.role), textTransform: 'uppercase', marginBottom: '0.25rem', letterSpacing: '0.05em' }}>{msg.role}</div>
                        <div style={{ fontSize: '0.85rem', lineHeight: 1.5 }}>{msg.text}</div>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              <footer style={{ marginTop: 'auto', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                <div style={{ display: 'flex', gap: '0.75rem' }}>
                  <button onClick={() => handleControl('retry')} className="hover-lift" style={{ flex: 1, padding: '0.75rem', background: 'var(--bg-elevated)', border: '1px solid var(--border-light)', borderRadius: 'var(--radius-sm)', color: 'white', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '0.5rem', fontSize: '0.85rem', cursor: 'pointer', fontWeight: 600 }}>
                    <RefreshCw size={14} /> Retry
                  </button>
                  <button onClick={() => handleControl('steer')} className="hover-lift" style={{ flex: 1, padding: '0.75rem', background: 'var(--bg-elevated)', border: '1px solid var(--border-light)', borderRadius: 'var(--radius-sm)', color: 'white', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '0.5rem', fontSize: '0.85rem', cursor: 'pointer', fontWeight: 600 }}>
                    <Crosshair size={14} /> Steer
                  </button>
                </div>
                <button onClick={() => handleControl('kill')}
                  className="hover-glow"
                  style={{ width: '100%', padding: '0.85rem', background: 'rgba(255, 0, 85, 0.12)', border: '1px solid rgba(255,0,85,0.3)', borderRadius: 'var(--radius-sm)', color: 'var(--accent-secondary)', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '0.65rem', fontWeight: 800, fontSize: '0.85rem', cursor: 'pointer', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  <StopCircle size={16} /> Terminate Agent
                </button>
              </footer>
            </div>
          ) : (
            <div style={{ height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center', padding: '2rem' }}>
              <Bot size={48} color="var(--border-strong)" style={{ marginBottom: '1.5rem' }} />
              <h3 style={{ fontSize: '1.1rem', color: 'var(--text-secondary)' }}>No Agent Selected</h3>
              <p className="text-muted" style={{ fontSize: '0.85rem', maxWidth: '240px' }}>
                {agents.length > 0 ? 'Select an active agent from the tank to view detailed telemetry.' : 'Establish a gateway connection to begin agent monitoring.'}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default TankPage;
