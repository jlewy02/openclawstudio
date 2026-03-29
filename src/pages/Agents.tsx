import { useState } from 'react';
import { Users, Plus, X, Settings, Bot, Cloud } from 'lucide-react';
import { useGateway } from '../store/gateway';
import EmptyState from '../components/EmptyState';
import { OLLAMA_CATALOG } from '../data/ollamaCatalog';
import { CLOUD_PROVIDERS } from '../data/cloudProviders';

export default function AgentsPage() {
  const { connected, agentConfigs, setAgentConfigs, installedModels, cloudConfigs } = useGateway();
  const [selectedAgent, setSelectedAgent] = useState<string | null>(null);
  const selectedIndices = agentConfigs.findIndex(a => a.id === selectedAgent);
  const selected = agentConfigs[selectedIndices];

  const updateModel = (modelId: string) => {
    if (!selected) return;
    const newConfigs = [...agentConfigs];
    newConfigs[selectedIndices] = { ...selected, model: modelId };
    setAgentConfigs(newConfigs);
  };

  return (
    <div className="content-area" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', height: '100%' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}><Users /> Agent Manager</h1>
          <p className="text-muted">Create, configure, and manage agent profiles.</p>
        </div>
        <button className="btn-primary" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Plus size={16} /> Create Agent
        </button>
      </div>

      <div style={{ display: 'flex', gap: '1.5rem', flex: 1, minHeight: 0 }}>
        {/* Agent Grid */}
        <div style={{ flex: 1, overflowY: 'auto' }}>
          {agentConfigs.length === 0 ? (
            <div className="glass-panel" style={{ height: '100%' }}>
              <EmptyState icon={Users} title="No agents registered" description="Agents will appear here when connected to an OpenClaw gateway. You can also create agents manually." connected={connected} />
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '1rem' }}>
              {agentConfigs.map(agent => (
                <div key={agent.id} className="glass-panel" onClick={() => setSelectedAgent(agent.id)}
                  style={{ padding: '1.25rem', cursor: 'pointer', borderLeft: `3px solid ${agent.theme}`, outline: selectedAgent === agent.id ? `1px solid ${agent.theme}` : 'none', transition: 'all 0.2s' }}>
                  <div style={{ fontWeight: 600, fontSize: '1rem', color: agent.theme, marginBottom: '0.25rem' }}>{agent.name}</div>
                  <div className="text-muted" style={{ fontSize: '0.8rem', marginBottom: '0.75rem' }}>{agent.role} · {agent.department}</div>
                  <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
                    <span style={{ fontSize: '0.7rem', padding: '0.15rem 0.4rem', background: 'var(--bg-base)', borderRadius: '3px', fontFamily: 'monospace', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                      {agent.model.startsWith('cloud:') ? <Cloud size={10} color="var(--accent-primary)" /> : <Bot size={10} color="#00ff66" />}
                      {agent.model.replace('cloud:', '').split(':').pop()}
                    </span>
                    <span style={{ fontSize: '0.7rem', padding: '0.15rem 0.4rem', background: 'var(--bg-base)', borderRadius: '3px' }}>{agent.workspace}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Config Drawer */}
        {selected && (
          <div className="glass-panel" style={{ width: '340px', display: 'flex', flexDirection: 'column', overflow: 'hidden', flexShrink: 0 }}>
            <div style={{ padding: '1rem 1.25rem', borderBottom: '1px solid var(--border-light)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(0,0,0,0.2)' }}>
              <h3 style={{ margin: 0, color: selected.theme }}>{selected.name}</h3>
              <button onClick={() => setSelectedAgent(null)} style={{ color: 'var(--text-muted)' }}><X size={16} /></button>
            </div>
            <div style={{ flex: 1, overflowY: 'auto', padding: '1.25rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <div className="drawer-section-title"><Settings size={13} /> Configuration</div>
                <div style={{ fontSize: '0.85rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}><span className="text-muted">Workspace</span><span style={{ fontFamily: 'monospace' }}>{selected.workspace}</span></div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginTop: '0.5rem' }}>
                    <div className="text-muted" style={{ fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                      <Bot size={12} /> Active Model
                    </div>
                    <select 
                      className="setup-input" 
                      style={{ margin: 0, fontSize: '0.85rem', fontFamily: 'monospace' }}
                      value={selected.model}
                      onChange={(e) => updateModel(e.target.value)}
                    >
                      <optgroup label="💻 Local (Ollama)">
                        {installedModels.length === 0 && <option disabled>No local models installed</option>}
                        {installedModels.map(id => (
                          <option key={id} value={id}>
                            {id} {OLLAMA_CATALOG.find(m => m.id === id)?.vramGB ? `(${OLLAMA_CATALOG.find(m => m.id === id)?.vramGB}GB)` : ''}
                          </option>
                        ))}
                      </optgroup>
                      <optgroup label="☁️ Cloud Providers">
                        {CLOUD_PROVIDERS.map(cp => {
                          const cfg = cloudConfigs.find(c => c.id === cp.id);
                          if (!cfg?.enabled) return null;
                          return cp.supportedModels.map(mid => {
                            const mInfo = OLLAMA_CATALOG.find(m => m.id === mid);
                            return (
                              <option key={`${cp.id}:${mid}`} value={`cloud:${cp.id}:${mid}`}>
                                {cp.name}: {mInfo?.name || mid} {mInfo ? `(${mInfo.provider})` : ''}
                              </option>
                            );
                          });
                        })}
                      </optgroup>
                    </select>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '0.5rem' }}><span className="text-muted">Department</span><span>{selected.department}</span></div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}><span className="text-muted">Role</span><span>{selected.role}</span></div>
                </div>
              </div>
              <div>
                <div className="drawer-section-title">Channels</div>
                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                  {Object.entries(selected.channels).map(([ch, on]) => (
                    <span key={ch} style={{ padding: '0.2rem 0.5rem', borderRadius: '4px', fontSize: '0.75rem', fontWeight: 600, background: on ? 'rgba(0,255,102,0.08)' : 'var(--bg-base)', color: on ? '#00ff66' : 'var(--text-muted)' }}>
                      {ch} {on ? '✓' : '✗'}
                    </span>
                  ))}
                </div>
              </div>
              <div>
                <div className="drawer-section-title">Permissions</div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                  {Object.entries(selected.permissions).map(([perm, on]) => (
                    <div key={perm} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.8rem' }}>
                      <span className="text-muted">{perm.replace(/([A-Z])/g, ' $1').trim()}</span>
                      <span style={{ color: on ? '#00ff66' : '#ff003c', fontWeight: 600, fontSize: '0.75rem' }}>{on ? 'Allowed' : 'Denied'}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
