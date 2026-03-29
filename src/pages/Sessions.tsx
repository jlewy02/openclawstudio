import { useState, useEffect } from 'react';
import { FileText, Bot, Wrench, User, AlertTriangle, Copy, CheckCircle, Bug, GitBranch } from 'lucide-react';
import { useGateway } from '../store/gateway';
import EmptyState from '../components/EmptyState';

const roleConfig: Record<string, { color: string; icon: any; label: string }> = {
  user: { color: '#00f0ff', icon: User, label: 'USER' },
  assistant: { color: '#ff00ff', icon: Bot, label: 'ASSISTANT' },
  tool: { color: '#ffaa00', icon: Wrench, label: 'TOOL' },
  system: { color: '#00ff66', icon: AlertTriangle, label: 'SYSTEM' },
};

export default function SessionsPage() {
  const { connected, sessions, forkSession } = useGateway();
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);

  const [isDebugging, setIsDebugging] = useState(false);
  const [activeStep, setActiveStep] = useState<number | null>(null);
  const [editContent, setEditContent] = useState('');

  const selectedSession = sessions[selectedIdx] || null;

  useEffect(() => {
    setActiveStep(null);
    setEditContent('');
  }, [selectedIdx, isDebugging]);

  const handleCopy = (content: string, idx: number) => {
    navigator.clipboard.writeText(content);
    setCopiedIdx(idx);
    setTimeout(() => setCopiedIdx(null), 1500);
  };

  const handleFork = () => {
    if (selectedSession && activeStep !== null) {
      forkSession(selectedSession.id, activeStep, editContent);
      setSelectedIdx(0); // The new fork is prepended to the array
    }
  };

  return (
    <div className="content-area" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', height: '100%' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <h1 style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.25rem' }}><FileText /> Session Transcripts</h1>
          <p className="text-muted">Full message history for each agent session.</p>
        </div>
      </div>

      {sessions.length === 0 ? (
        <div className="glass-panel" style={{ flex: 1 }}>
          <EmptyState icon={FileText} title="No sessions" description="Session transcripts will appear here when agents begin processing tasks on a connected OpenClaw gateway." connected={connected} />
        </div>
      ) : (
        <div style={{ display: 'flex', gap: '1.5rem', flex: 1, minHeight: 0 }}>
          {/* Sidebar */}
          <div style={{ width: '280px', display: 'flex', flexDirection: 'column', gap: '0.5rem', flexShrink: 0, overflowY: 'auto' }}>
            {sessions.map((sess, i) => (
              <div key={sess.id} className="glass-panel" onClick={() => setSelectedIdx(i)}
                style={{ padding: '1rem', cursor: 'pointer', borderLeft: `3px solid ${sess.theme}`, outline: selectedIdx === i ? `1px solid ${sess.theme}` : 'none', transition: 'all 0.2s', background: selectedIdx === i ? 'rgba(0,0,0,0.2)' : 'var(--bg-surface)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.35rem' }}>
                  <span style={{ fontWeight: 600, fontSize: '0.9rem', color: sess.theme, display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                    {sess.isFork && <GitBranch size={12} />}
                    {sess.agent}
                  </span>
                  <span style={{ fontSize: '0.65rem', fontWeight: 600, padding: '0.1rem 0.4rem', borderRadius: '3px',
                    background: sess.status === 'active' ? 'rgba(0,240,255,0.1)' : sess.status === 'complete' ? 'rgba(0,255,102,0.1)' : 'rgba(255,0,60,0.1)',
                    color: sess.status === 'active' ? '#00f0ff' : sess.status === 'complete' ? '#00ff66' : '#ff003c' }}>{sess.status}</span>
                </div>
                <div className="text-muted" style={{ fontSize: '0.75rem' }}>{sess.model} {sess.isFork && '(Forked)'}</div>
                <div style={{ display: 'flex', gap: '1rem', marginTop: '0.5rem', fontSize: '0.7rem' }}>
                  <span className="text-muted">{sess.messageCount} msgs</span>
                  <span className="text-muted">{sess.totalTokens.toLocaleString()} tok</span>
                  <span className="text-muted">{sess.duration}</span>
                </div>
              </div>
            ))}
          </div>

          {/* Transcript Area */}
          {selectedSession && (
            <div className="glass-panel" style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
              
              {/* Header */}
              <div style={{ padding: '1rem 1.25rem', borderBottom: '1px solid var(--border-light)', background: 'rgba(0,0,0,0.2)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <span style={{ width: '10px', height: '10px', borderRadius: '50%', background: selectedSession.theme, boxShadow: `0 0 8px ${selectedSession.theme}` }} />
                  <span style={{ fontWeight: 600, color: selectedSession.theme }}>{selectedSession.agent}</span>
                  <span className="text-muted" style={{ fontSize: '0.8rem' }}>· {selectedSession.id}</span>
                </div>
                
                <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                  <button onClick={() => setIsDebugging(!isDebugging)} className="btn-primary" style={{ padding: '0.4rem 0.75rem', background: isDebugging ? 'rgba(255,0,255,0.15)' : 'var(--bg-surface)', color: isDebugging ? '#ff00ff' : 'var(--text-muted)', border: `1px solid ${isDebugging ? '#ff00ff' : 'var(--border-light)'}`, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <Bug size={14} /> Time-Travel Debugger {isDebugging ? 'ON' : 'OFF'}
                  </button>
                  <div style={{ width: '1px', height: '24px', background: 'var(--border-light)' }} />
                  <span className="text-muted" style={{ fontSize: '0.8rem' }}>Started {selectedSession.startTime}</span>
                  <span style={{ padding: '0.2rem 0.5rem', background: 'var(--bg-base)', borderRadius: '4px', fontFamily: 'monospace', fontSize: '0.75rem' }}>{selectedSession.totalTokens.toLocaleString()} tokens</span>
                </div>
              </div>

              {/* Debug Controls (when active) */}
              {isDebugging && (
                <div style={{ padding: '0.75rem 1.25rem', background: 'rgba(255,0,255,0.05)', borderBottom: '1px solid rgba(255,0,255,0.2)', display: 'flex', alignItems: 'center', gap: '1rem' }}>
                   <div style={{ fontSize: '0.8rem', color: '#ff00ff', fontWeight: 600 }}>Debugger Active</div>
                   <span className="text-muted" style={{ fontSize: '0.75rem' }}>Click any message below to set it as the active step. You can edit the intent and fork a new session from that point.</span>
                </div>
              )}

              {/* Message List */}
              <div style={{ flex: 1, overflowY: 'auto', padding: '1rem 1.25rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {selectedSession.messages.map((msg, i) => {
                  const rc = roleConfig[msg.role] || roleConfig.system;
                  const Icon = rc.icon;
                  const isActive = isDebugging && activeStep === i;
                  const isDimmed = isDebugging && activeStep !== null && i > activeStep;

                  return (
                    <div key={i} className="transcript-message" 
                      onClick={() => {
                        if (isDebugging) {
                          setActiveStep(i);
                          setEditContent(msg.content);
                        }
                      }}
                      style={{ 
                        borderLeft: `2px solid ${rc.color}`,
                        opacity: isDimmed ? 0.3 : 1,
                        cursor: isDebugging ? 'pointer' : 'default',
                        outline: isActive ? `1px solid #ff00ff` : 'none',
                        background: isActive ? 'rgba(255,0,255,0.05)' : 'var(--bg-surface)',
                        transition: 'all 0.2s ease',
                      }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                          <span style={{ fontFamily: 'monospace', fontSize: '0.65rem', color: 'var(--text-muted)', width: '20px' }}>#{i}</span>
                          <Icon size={13} color={rc.color} />
                          <span style={{ fontSize: '0.7rem', fontWeight: 700, color: rc.color, textTransform: 'uppercase' }}>{rc.label}</span>
                          {msg.toolName && <span style={{ fontSize: '0.65rem', padding: '0.05rem 0.35rem', background: 'rgba(255,170,0,0.1)', color: '#ffaa00', borderRadius: '3px', fontFamily: 'monospace' }}>{msg.toolName}</span>}
                          {isActive && <span style={{ marginLeft: '0.5rem', fontSize: '0.65rem', padding: '0.1rem 0.4rem', background: '#ff00ff', color: '#fff', borderRadius: '4px', fontWeight: 700 }}>ACTIVE STEP</span>}
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                          {msg.tokens !== undefined && msg.tokens > 0 && <span className="text-muted" style={{ fontSize: '0.65rem', fontFamily: 'monospace' }}>{msg.tokens} tok</span>}
                          <span className="text-muted" style={{ fontSize: '0.65rem' }}>{msg.timestamp}</span>
                          <button onClick={(e) => { e.stopPropagation(); handleCopy(msg.content, i); }} style={{ color: 'var(--text-muted)', display: 'flex', padding: '2px' }}>
                            {copiedIdx === i ? <CheckCircle size={12} color="#00ff66" /> : <Copy size={12} />}
                          </button>
                        </div>
                      </div>

                      {/* Content Area */}
                      {isActive ? (
                        <div style={{ marginTop: '0.5rem' }} onClick={e => e.stopPropagation()}>
                          <textarea
                            value={editContent}
                            onChange={(e) => setEditContent(e.target.value)}
                            style={{
                              width: '100%', minHeight: '120px', padding: '0.75rem', background: 'var(--bg-base)',
                              border: '1px solid #ff00ff50', borderRadius: '6px', color: 'var(--text-primary)',
                              fontSize: msg.role === 'tool' ? '0.8rem' : '0.85rem',
                              fontFamily: msg.role === 'tool' ? 'monospace' : 'inherit',
                              resize: 'vertical', display: 'block'
                            }}
                          />
                          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '0.75rem' }}>
                            <button onClick={(e) => { e.stopPropagation(); setActiveStep(null); }} style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>Cancel</button>
                            <button onClick={handleFork} className="btn-primary" style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', background: '#ff00ff', color: '#fff', border: 'none' }}>
                              <GitBranch size={14} /> Fork & Replay from Here
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div style={{
                          lineHeight: 1.6, whiteSpace: 'pre-wrap',
                          fontFamily: msg.role === 'tool' ? 'monospace' : 'inherit',
                          color: msg.role === 'tool' ? 'var(--text-muted)' : 'var(--text-secondary)',
                          fontSize: msg.role === 'tool' ? '0.8rem' : '0.85rem',
                        }}>{msg.content}</div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
