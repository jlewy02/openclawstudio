import { useState } from 'react';
import { CircuitBoard, Plus, Save, Trash2, ShieldAlert, Settings, ToggleLeft, ToggleRight, AlertTriangle } from 'lucide-react';
import { useGateway, type HITLTrigger } from '../store/gateway';
import EmptyState from '../components/EmptyState';

export default function TriggersPage() {
  const { hitlTriggers, setHITLTriggers, toggleHITLTrigger, agentConfigs } = useGateway();
  const [selectedId, setSelectedId] = useState<string | null>(hitlTriggers[0]?.id || null);
  const [editingTrigger, setEditingTrigger] = useState<HITLTrigger | null>(null);

  const handleSelectTrigger = (id: string) => {
    setSelectedId(id);
    const trigger = hitlTriggers.find(t => t.id === id);
    if (trigger) setEditingTrigger(JSON.parse(JSON.stringify(trigger)));
  };

  if (selectedId && !editingTrigger) {
    handleSelectTrigger(selectedId);
  }

  const handleSave = () => {
    if (!editingTrigger) return;
    const isNew = !hitlTriggers.find(t => t.id === editingTrigger.id);
    if (isNew) {
      setHITLTriggers([...hitlTriggers, editingTrigger]);
    } else {
      setHITLTriggers(hitlTriggers.map(t => t.id === editingTrigger.id ? editingTrigger : t));
    }
  };

  const handleCreate = () => {
    const newTrigger: HITLTrigger = {
      id: `trig-${Date.now()}`,
      name: 'New Intercept Rule',
      agentId: 'all',
      conditionType: 'tool_intent',
      operator: 'contains',
      value: '',
      action: 'pause_and_notify',
      enabled: false
    };
    setHITLTriggers([...hitlTriggers, newTrigger]);
    setSelectedId(newTrigger.id);
  };

  const handleDelete = (id: string) => {
    const remaining = hitlTriggers.filter(t => t.id !== id);
    setHITLTriggers(remaining);
    if (selectedId === id) setSelectedId(remaining[0]?.id || null);
  };

  const conditionLabels = {
    tool_intent: 'Tool Execution Intent',
    confidence: 'Confidence Score',
    cost: 'Execution Cost',
    regex: 'Regex Output Match'
  };

  return (
    <div className="content-area" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', height: '100%' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <h1 style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.25rem' }}><CircuitBoard /> Workflow Triggers</h1>
          <p className="text-muted">Programmable interceptors for Human-in-the-Loop workflows. Pause execution before critical API calls.</p>
        </div>
        <button onClick={handleCreate} className="btn-primary" style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
          <Plus size={14} /> New Interceptor
        </button>
      </div>

      <div style={{ display: 'flex', gap: '1.5rem', flex: 1, minHeight: 0 }}>
        {/* Left Sidebar - Triggers List */}
        <div style={{ width: '300px', display: 'flex', flexDirection: 'column', gap: '0.5rem', flexShrink: 0, overflowY: 'auto' }}>
          {hitlTriggers.length === 0 && (
            <div style={{ padding: '1.5rem', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.85rem' }}>No active rules defined.</div>
          )}
          {hitlTriggers.map(trigger => (
            <div key={trigger.id} className="glass-panel" onClick={() => handleSelectTrigger(trigger.id)}
                 style={{ padding: '1rem', cursor: 'pointer', borderLeft: `3px solid ${selectedId === trigger.id ? '#ff00ff' : 'transparent'}`, outline: selectedId === trigger.id ? '1px solid #ff00ff' : 'none', transition: 'all 0.2s', background: selectedId === trigger.id ? 'rgba(0,0,0,0.2)' : 'var(--bg-surface)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.35rem' }}>
                <span style={{ fontWeight: 600, fontSize: '0.9rem', color: selectedId === trigger.id ? '#ff00ff' : 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <ShieldAlert size={14} /> {trigger.name}
                </span>
                <span onClick={(e) => { e.stopPropagation(); toggleHITLTrigger(trigger.id); }} style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', color: trigger.enabled ? '#00ff66' : 'var(--text-muted)' }}>
                  {trigger.enabled ? <ToggleRight size={20} /> : <ToggleLeft size={20} />}
                </span>
              </div>
              <div className="text-muted" style={{ fontSize: '0.75rem', marginTop: '0.5rem', background: 'var(--bg-base)', padding: '0.4rem 0.6rem', borderRadius: '4px', border: '1px solid var(--border-light)' }}>
                IF <strong style={{color: 'var(--accent-primary)'}}>{conditionLabels[trigger.conditionType as keyof typeof conditionLabels]}</strong>
              </div>
            </div>
          ))}
        </div>

        {/* Editor Area */}
        {editingTrigger ? (
          <div style={{ flex: 1, display: 'flex', gap: '1.5rem', overflow: 'hidden' }}>
            <div className="glass-panel" style={{ flex: '1', display: 'flex', flexDirection: 'column', overflowY: 'auto' }}>
              <div style={{ padding: '1rem 1.25rem', borderBottom: '1px solid var(--border-light)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.5rem' }}><Settings size={16} color="#ff00ff" /> Configure Rule Logic</div>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <button onClick={() => handleDelete(editingTrigger.id)} style={{ padding: '0.35rem 0.65rem', background: 'var(--bg-base)', border: '1px solid #ff003c30', color: '#ff003c', borderRadius: '4px', fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}><Trash2 size={13} /> Delete</button>
                  <button onClick={handleSave} className="btn-primary" style={{ padding: '0.35rem 1rem', fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.4rem', border: '1px solid #ff00ff', background: 'rgba(255,0,255,0.1)' }}><Save size={13} /> Save Rule</button>
                </div>
              </div>

              <div style={{ padding: '2rem', display: 'flex', flexDirection: 'column', gap: '2rem', maxWidth: '800px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '0.35rem' }}>Rule Name</label>
                  <input type="text" className="setup-input" value={editingTrigger.name} onChange={e => setEditingTrigger({ ...editingTrigger, name: e.target.value })} placeholder="e.g. Prevent API Billing Surge" style={{ fontSize: '1.25rem', padding: '0.75rem 1rem' }} />
                </div>

                <div style={{ background: 'var(--bg-base)', border: '1px solid var(--border-light)', borderRadius: '8px', padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <div style={{ width: '40px', height: '40px', borderRadius: '50%', background: 'rgba(0,229,255,0.1)', color: '#00e5ff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold' }}>1</div>
                    <h3 style={{ fontSize: '1rem', fontWeight: 600, margin: 0 }}>Target Agent</h3>
                  </div>
                  <div style={{ paddingLeft: '3.2rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Apply this interceptor to which executing agents?</div>
                    <select className="setup-input" value={editingTrigger.agentId} onChange={e => setEditingTrigger({ ...editingTrigger, agentId: e.target.value })} style={{ maxWidth: '300px' }}>
                      <option value="all">Every Agent in Workspace</option>
                      {agentConfigs.map(a => <option key={a.id} value={a.id}>Agent: {a.name}</option>)}
                    </select>
                  </div>
                </div>

                <div style={{ background: 'var(--bg-base)', border: '1px solid var(--border-light)', borderRadius: '8px', padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <div style={{ width: '40px', height: '40px', borderRadius: '50%', background: 'rgba(255,170,0,0.1)', color: '#ffaa00', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold' }}>2</div>
                    <h3 style={{ fontSize: '1rem', fontWeight: 600, margin: 0 }}>Trigger Condition</h3>
                  </div>
                  <div style={{ paddingLeft: '3.2rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>When should human intervention be requested?</div>
                    
                    <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
                      <select className="setup-input" value={editingTrigger.conditionType} onChange={e => setEditingTrigger({ ...editingTrigger, conditionType: e.target.value as any })} style={{ width: '220px' }}>
                        <option value="tool_intent">Tool Execution Request</option>
                        <option value="confidence">Model Confidence Score (%)</option>
                        <option value="cost">Cumulative Session Cost ($)</option>
                        <option value="regex">Regex Output Match</option>
                      </select>
                      
                      <select className="setup-input" value={editingTrigger.operator} onChange={e => setEditingTrigger({ ...editingTrigger, operator: e.target.value as any })} style={{ width: '150px' }}>
                        <option value="contains">Contains / Like</option>
                        <option value="equals">Equals</option>
                        <option value="greater_than">Greater Than &gt;</option>
                        <option value="less_than">Less Than &lt;</option>
                      </select>
                      
                      <input type="text" className="setup-input" value={editingTrigger.value} onChange={e => setEditingTrigger({ ...editingTrigger, value: e.target.value })} placeholder={editingTrigger.conditionType === 'confidence' ? '0.85' : 'e.g. modify_db'} style={{ flex: 1 }} />
                    </div>
                  </div>
                </div>

                <div style={{ background: 'var(--bg-base)', border: '1px solid var(--border-light)', borderRadius: '8px', padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <div style={{ width: '40px', height: '40px', borderRadius: '50%', background: 'rgba(255,0,255,0.1)', color: '#ff00ff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold' }}>3</div>
                    <h3 style={{ fontSize: '1rem', fontWeight: 600, margin: 0 }}>Execution Policy</h3>
                  </div>
                  <div style={{ paddingLeft: '3.2rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>What happens when the condition is met?</div>
                    <select className="setup-input" value={editingTrigger.action} onChange={e => setEditingTrigger({ ...editingTrigger, action: e.target.value as any })} style={{ maxWidth: '400px', fontSize: '0.9rem', color: '#ff00ff' }}>
                      <option value="pause_and_notify">PAUSE execution + Request Slack Approval</option>
                      <option value="pause_only">PAUSE execution + Add to Approval Queue</option>
                      <option value="notify_only">CONTINUE execution + Send Slack Warning</option>
                    </select>
                  </div>
                </div>

                <div style={{ padding: '1rem', border: '1px dashed rgba(255, 170, 0, 0.4)', borderRadius: '8px', background: 'rgba(255, 170, 0, 0.05)', display: 'flex', gap: '1rem', alignItems: 'flex-start' }}>
                  <AlertTriangle size={24} color="#ffaa00" style={{ flexShrink: 0, marginTop: '0.2rem' }} />
                  <div>
                    <h4 style={{ color: '#ffaa00', margin: '0 0 0.5rem 0', fontSize: '0.85rem' }}>Interceptor Warning</h4>
                    <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-primary)', lineHeight: 1.5 }}>
                      Over-aggressive rule conditions can result in a paralyzed fleet. Agents will spin endlessly waiting for operator approval if the queue isn't actively monitored.
                    </p>
                  </div>
                </div>

              </div>
            </div>

          </div>
        ) : (
          <div className="glass-panel" style={{ flex: 1 }}>
            <EmptyState icon={CircuitBoard} title="No Rule Selected" description="Select a workflow interceptor from the sidebar or define a new condition." connected={true} />
          </div>
        )}
      </div>
    </div>
  );
}
