import { useState } from 'react';
import { GitFork, AlertTriangle, ChevronDown, ChevronRight, Search } from 'lucide-react';
import { useGateway } from '../store/gateway';
import EmptyState from '../components/EmptyState';

export default function SubagentsPage() {
  const { connected, subagents } = useGateway();
  const [expandedLogs, setExpandedLogs] = useState<Record<string, boolean>>({});
  const [filter, setFilter] = useState('');

  const filtered = subagents.filter(s =>
    s.parentAgent.toLowerCase().includes(filter.toLowerCase()) ||
    s.task.toLowerCase().includes(filter.toLowerCase())
  );

  return (
    <div className="content-area" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', height: '100%' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <h1 style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}><GitFork /> Subagent Board</h1>
          <p className="text-muted">Monitor all spawned subagents, their models, and execution status.</p>
        </div>
        {subagents.length > 0 && (
          <div style={{ position: 'relative' }}>
            <Search size={14} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
            <input className="setup-input" placeholder="Filter..." value={filter} onChange={e => setFilter(e.target.value)}
              style={{ margin: 0, paddingLeft: '2rem', width: '220px', fontSize: '0.85rem' }} />
          </div>
        )}
      </div>

      <div className="glass-panel" style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        {subagents.length === 0 ? (
          <EmptyState icon={GitFork} title="No subagents" description="Subagent data will populate when agents spawn child processes on a connected OpenClaw gateway." connected={connected} />
        ) : (
          <>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border-light)', background: 'rgba(0,0,0,0.1)' }}>
                  <th className="sub-th" style={{ width: '30px' }}></th>
                  <th className="sub-th">Parent</th>
                  <th className="sub-th">Task</th>
                  <th className="sub-th" style={{ width: '60px' }}>Depth</th>
                  <th className="sub-th">Requested</th>
                  <th className="sub-th">Actual</th>
                  <th className="sub-th" style={{ width: '80px' }}>Duration</th>
                  <th className="sub-th" style={{ width: '80px' }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(sub => {
                  const mismatch = sub.requestedModel !== sub.actualModel;
                  const isExpanded = expandedLogs[sub.id];
                  const statusColor = sub.status === 'running' ? '#00f0ff' : sub.status === 'complete' ? '#00ff66' : '#ff003c';
                  return (
                    <tr key={sub.id} style={{ borderBottom: '1px solid var(--border-light)', cursor: 'pointer' }}
                      onClick={() => setExpandedLogs(prev => ({ ...prev, [sub.id]: !prev[sub.id] }))}>
                      <td style={{ padding: '0.75rem 0.5rem', textAlign: 'center' }}>
                        {sub.log ? (isExpanded ? <ChevronDown size={14} color="var(--text-muted)" /> : <ChevronRight size={14} color="var(--text-muted)" />) : null}
                      </td>
                      <td style={{ padding: '0.75rem 1rem', fontWeight: 600, fontSize: '0.85rem' }}>{sub.parentAgent}</td>
                      <td style={{ padding: '0.75rem 1rem', fontSize: '0.85rem', maxWidth: '250px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{sub.task}</td>
                      <td style={{ padding: '0.75rem 1rem', textAlign: 'center', fontFamily: 'monospace', fontSize: '0.85rem' }}>{sub.depth}</td>
                      <td style={{ padding: '0.75rem 1rem', fontFamily: 'monospace', fontSize: '0.8rem' }}>{sub.requestedModel}</td>
                      <td style={{ padding: '0.75rem 1rem' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontFamily: 'monospace', fontSize: '0.8rem' }}>
                          <span style={{ color: mismatch ? '#ffaa00' : 'var(--text-primary)' }}>{sub.actualModel}</span>
                          {mismatch && <AlertTriangle size={12} color="#ffaa00" />}
                        </div>
                      </td>
                      <td style={{ padding: '0.75rem 1rem', fontSize: '0.85rem', fontFamily: 'monospace' }}>{sub.duration}</td>
                      <td style={{ padding: '0.75rem 1rem' }}>
                        <span style={{ fontSize: '0.75rem', fontWeight: 600, color: statusColor }}>{sub.status}</span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {/* Expanded log preview */}
            {filtered.map(sub => expandedLogs[sub.id] && sub.log && (
              <div key={`log-${sub.id}`} style={{ padding: '0.75rem 1.5rem', background: 'rgba(0,0,0,0.15)', borderBottom: '1px solid var(--border-light)', fontFamily: 'monospace', fontSize: '0.8rem', color: 'var(--text-muted)', whiteSpace: 'pre-wrap', lineHeight: 1.5, maxHeight: '120px', overflowY: 'auto' }}>
                {sub.log}
              </div>
            ))}
          </>
        )}
      </div>
    </div>
  );
}
