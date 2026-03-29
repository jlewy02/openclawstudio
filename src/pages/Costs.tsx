import { DollarSign, Bot, Clock, BarChart3, GitFork, Zap, ArrowUpRight, ArrowDownRight } from 'lucide-react';
import { useGateway } from '../store/gateway';
import EmptyState from '../components/EmptyState';

function TokenBar({ input, output, max, theme }: { input: number; output: number; max: number; theme: string }) {
  const total = input + output;
  const pct = max > 0 ? (total / max) * 100 : 0;
  const inputPct = total > 0 ? (input / total) * 100 : 0;
  return (
    <div style={{ width: '100%', height: '18px', background: 'var(--bg-base)', borderRadius: '4px', overflow: 'hidden' }}>
      <div style={{ height: '100%', width: `${pct}%`, display: 'flex', borderRadius: '4px', overflow: 'hidden' }}>
        <div style={{ width: `${inputPct}%`, background: `${theme}60`, height: '100%' }} />
        <div style={{ flex: 1, background: theme, height: '100%' }} />
      </div>
    </div>
  );
}

export default function CostsPage() {
  const { connected, agentCosts, sessionCosts } = useGateway();

  const totalCost = agentCosts.reduce((s, a) => s + a.estimatedCost, 0);
  const totalTokens = agentCosts.reduce((s, a) => s + a.totalTokens, 0);
  const totalSessions = agentCosts.reduce((s, a) => s + a.sessions, 0);
  const maxTokens = Math.max(...agentCosts.map(a => a.totalTokens), 1);

  const hasData = agentCosts.length > 0;

  return (
    <div className="content-area" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', height: '100%' }}>
      <div>
        <h1 style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.25rem' }}><DollarSign /> Token & Cost Tracker</h1>
        <p className="text-muted">Monitor token usage and estimated costs across all agents and sessions.</p>
      </div>

      {/* Summary cards (always show, zeros when empty) */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
        <div className="glass-panel stat-card">
          <div className="stat-card-header"><DollarSign size={18} color="#00ff66" style={{ filter: 'drop-shadow(0 0 6px #00ff66)' }} /><span className="text-muted" style={{ fontSize: '0.8rem', fontWeight: 500 }}>Total Cost (Today)</span></div>
          <div className="stat-card-value" style={{ color: '#00ff66' }}>${totalCost.toFixed(2)}</div>
          <div className="stat-card-sub">Across all agents</div>
        </div>
        <div className="glass-panel stat-card">
          <div className="stat-card-header"><BarChart3 size={18} color="var(--accent-primary)" /><span className="text-muted" style={{ fontSize: '0.8rem', fontWeight: 500 }}>Total Tokens</span></div>
          <div className="stat-card-value">{totalTokens.toLocaleString()}</div>
          <div className="stat-card-sub">Input + output</div>
        </div>
        <div className="glass-panel stat-card">
          <div className="stat-card-header"><Clock size={18} color="#ff00ff" /><span className="text-muted" style={{ fontSize: '0.8rem', fontWeight: 500 }}>Sessions</span></div>
          <div className="stat-card-value" style={{ color: '#ff00ff' }}>{totalSessions}</div>
          <div className="stat-card-sub">{agentCosts.length} agents</div>
        </div>
        <div className="glass-panel stat-card">
          <div className="stat-card-header"><Zap size={18} color="#ffaa00" /><span className="text-muted" style={{ fontSize: '0.8rem', fontWeight: 500 }}>Avg Cost / Session</span></div>
          <div className="stat-card-value" style={{ color: '#ffaa00' }}>${totalSessions > 0 ? (totalCost / totalSessions).toFixed(3) : '0.000'}</div>
          <div className="stat-card-sub">Per session average</div>
        </div>
      </div>

      {!hasData ? (
        <div className="glass-panel" style={{ flex: 1 }}>
          <EmptyState icon={DollarSign} title="No cost data" description="Token usage and cost data will appear here when agents run on a connected OpenClaw gateway." connected={connected} />
        </div>
      ) : (
        <div style={{ display: 'flex', gap: '1.5rem', flex: 1, minHeight: 0 }}>
          <div className="glass-panel" style={{ flex: 1.2, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
            <div style={{ padding: '1rem 1.25rem', borderBottom: '1px solid var(--border-light)', background: 'rgba(0,0,0,0.2)', fontWeight: 600, fontSize: '0.9rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}><Bot size={16} /> Per-Agent Usage</div>
            <div style={{ flex: 1, overflowY: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border-light)', background: 'rgba(0,0,0,0.1)' }}>
                    <th className="sub-th">Agent</th><th className="sub-th">Model</th><th className="sub-th" style={{ width: '60px' }}>Sessions</th>
                    <th className="sub-th">Tokens (In / Out)</th><th className="sub-th" style={{ width: '200px' }}>Usage</th>
                    <th className="sub-th" style={{ width: '80px' }}>Cost</th><th className="sub-th" style={{ width: '80px' }}>Trend</th>
                  </tr>
                </thead>
                <tbody>
                  {agentCosts.map(a => (
                    <tr key={a.agent} style={{ borderBottom: '1px solid var(--border-light)' }}>
                      <td style={{ padding: '0.75rem 1rem' }}>
                        <div style={{ fontWeight: 600, fontSize: '0.85rem', color: a.theme }}>{a.agent}</div>
                        {a.subagentTokens > 0 && <div className="text-muted" style={{ fontSize: '0.7rem', display: 'flex', alignItems: 'center', gap: '0.25rem', marginTop: '0.15rem' }}><GitFork size={10} /> {a.subagentTokens.toLocaleString()} subagent tok</div>}
                      </td>
                      <td style={{ padding: '0.75rem 1rem', fontFamily: 'monospace', fontSize: '0.8rem' }} className="text-muted">{a.model}</td>
                      <td style={{ padding: '0.75rem 1rem', textAlign: 'center', fontSize: '0.85rem' }}>{a.sessions}</td>
                      <td style={{ padding: '0.75rem 1rem', fontSize: '0.8rem' }}>
                        <span style={{ color: `${a.theme}99` }}>{a.inputTokens.toLocaleString()}</span><span className="text-muted"> / </span><span style={{ color: a.theme }}>{a.outputTokens.toLocaleString()}</span>
                      </td>
                      <td style={{ padding: '0.75rem 1rem' }}><TokenBar input={a.inputTokens} output={a.outputTokens} max={maxTokens} theme={a.theme} /></td>
                      <td style={{ padding: '0.75rem 1rem', fontWeight: 600, fontSize: '0.85rem', color: '#00ff66' }}>${a.estimatedCost.toFixed(2)}</td>
                      <td style={{ padding: '0.75rem 1rem' }}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.15rem', fontSize: '0.75rem', fontWeight: 600, color: a.trend > 0 ? '#ff003c' : '#00ff66' }}>
                          {a.trend > 0 ? <ArrowUpRight size={12} /> : <ArrowDownRight size={12} />}{Math.abs(a.trend)}%
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          <div className="glass-panel" style={{ flex: 0.8, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
            <div style={{ padding: '1rem 1.25rem', borderBottom: '1px solid var(--border-light)', background: 'rgba(0,0,0,0.2)', fontWeight: 600, fontSize: '0.9rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}><Clock size={16} /> Recent Sessions</div>
            <div style={{ flex: 1, overflowY: 'auto', padding: '0.5rem' }}>
              {sessionCosts.length === 0 ? (
                <EmptyState title="No session history" description="Session cost data will appear here." connected={connected} />
              ) : sessionCosts.map(s => (
                <div key={s.id} style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.75rem', borderRadius: '6px', marginBottom: '0.25rem', transition: 'background 0.15s', cursor: 'pointer' }}
                  onMouseEnter={e => (e.currentTarget.style.background = 'rgba(255,255,255,0.02)')}
                  onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}>
                  <div style={{ width: '4px', height: '36px', borderRadius: '2px', background: s.theme, flexShrink: 0 }} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontWeight: 600, fontSize: '0.85rem', color: s.theme }}>{s.agent}</span>
                      <span style={{ fontWeight: 600, fontSize: '0.8rem', color: '#00ff66' }}>${s.cost.toFixed(2)}</span>
                    </div>
                    <div style={{ display: 'flex', gap: '0.75rem', fontSize: '0.7rem', marginTop: '0.15rem' }}>
                      <span className="text-muted">{s.time}</span><span className="text-muted">{s.duration}</span>
                      <span className="text-muted">{s.totalTokens.toLocaleString()} tok</span>
                      {s.subagents > 0 && <span style={{ color: '#ff00ff', fontSize: '0.65rem' }}><GitFork size={9} style={{ verticalAlign: 'middle' }} /> {s.subagents}</span>}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
