import { useState } from 'react';
import { Wrench, Plus, Save, Trash2, Play, Settings, Activity } from 'lucide-react';
import { useGateway, type SkillDefinition, type SkillParameter } from '../store/gateway';
import EmptyState from '../components/EmptyState';

export default function SkillsPage() {
  const { customSkills, setCustomSkills } = useGateway();
  const [selectedId, setSelectedId] = useState<string | null>(customSkills[0]?.id || null);
  const [editingSkill, setEditingSkill] = useState<SkillDefinition | null>(null);

  // Sandbox state
  const [testInputs, setTestInputs] = useState<Record<string, string>>({});
  const [testResponse, setTestResponse] = useState<string>('');
  const [isTesting, setIsTesting] = useState(false);
  const [testStatus, setTestStatus] = useState<number | null>(null);

  // Load selected skill into editor
  const handleSelectSkill = (id: string) => {
    setSelectedId(id);
    const skill = customSkills.find(s => s.id === id);
    if (skill) setEditingSkill(JSON.parse(JSON.stringify(skill)));
    setTestInputs({});
    setTestResponse('');
    setTestStatus(null);
  };

  // If no skill is editing but one is selected, initialize
  if (selectedId && !editingSkill) {
    handleSelectSkill(selectedId);
  }

  const handleSave = () => {
    if (!editingSkill) return;
    const isNew = !customSkills.find(s => s.id === editingSkill.id);
    if (isNew) {
      setCustomSkills([...customSkills, editingSkill]);
    } else {
      setCustomSkills(customSkills.map(s => s.id === editingSkill.id ? editingSkill : s));
    }
  };

  const handleCreate = () => {
    const newSkill: SkillDefinition = {
      id: `skill-${Date.now()}`,
      name: 'new_skill',
      description: 'A new custom tool.',
      method: 'GET',
      endpoint: 'https://api.example.com/data',
      parameters: []
    };
    setCustomSkills([...customSkills, newSkill]);
    setSelectedId(newSkill.id);
  };

  const handleDelete = (id: string) => {
    const remaining = customSkills.filter(s => s.id !== id);
    setCustomSkills(remaining);
    if (selectedId === id) setSelectedId(remaining[0]?.id || null);
  };

  const updateParam = (idx: number, updates: Partial<SkillParameter>) => {
    if (!editingSkill) return;
    const p = [...editingSkill.parameters];
    p[idx] = { ...p[idx], ...updates };
    setEditingSkill({ ...editingSkill, parameters: p });
  };

  const removeParam = (idx: number) => {
    if (!editingSkill) return;
    setEditingSkill({ ...editingSkill, parameters: editingSkill.parameters.filter((_, i) => i !== idx) });
  };

  const addParam = () => {
    if (!editingSkill) return;
    setEditingSkill({
      ...editingSkill,
      parameters: [...editingSkill.parameters, { name: 'new_param', type: 'string', description: '', required: false }]
    });
  };

  const handleTest = async () => {
    if (!editingSkill) return;
    setIsTesting(true);
    setTestResponse('Executing...');
    setTestStatus(null);

    let finalEndpoint = editingSkill.endpoint;
    
    // Replace URL path metrics like {{id}}
    for (const [key, val] of Object.entries(testInputs)) {
      finalEndpoint = finalEndpoint.replace(`{{${key}}}`, encodeURIComponent(val));
    }

    try {
      const options: RequestInit = { method: editingSkill.method };
      
      // If POST, append un-replaced params as JSON payload
      if (editingSkill.method === 'POST') {
        const payload: Record<string, string> = {};
        for (const p of editingSkill.parameters) {
          if (!editingSkill.endpoint.includes(`{{${p.name}}}`)) {
             payload[p.name] = testInputs[p.name] || '';
          }
        }
        options.headers = { 'Content-Type': 'application/json' };
        options.body = JSON.stringify(payload);
      }

      const res = await fetch(finalEndpoint, options);
      setTestStatus(res.status);
      
      const contentType = res.headers.get("content-type");
      if (contentType && contentType.includes("application/json")) {
        const json = await res.json();
        setTestResponse(JSON.stringify(json, null, 2));
      } else {
        const text = await res.text();
        setTestResponse(text.slice(0, 1000) + (text.length > 1000 ? '\n...[truncated]' : ''));
      }
    } catch (e: any) {
      setTestStatus(0);
      setTestResponse(`Error: ${e.message}`);
    } finally {
      setIsTesting(false);
    }
  };

  return (
    <div className="content-area" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', height: '100%' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <h1 style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.25rem' }}><Wrench /> Custom Tool Builder</h1>
          <p className="text-muted">Equip your agents with custom API integrations and data-fetching hooks.</p>
        </div>
        <button onClick={handleCreate} className="btn-primary" style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
          <Plus size={14} /> New Tool
        </button>
      </div>

      <div style={{ display: 'flex', gap: '1.5rem', flex: 1, minHeight: 0 }}>
        {/* Left Sidebar - Skill List */}
        <div style={{ width: '280px', display: 'flex', flexDirection: 'column', gap: '0.5rem', flexShrink: 0, overflowY: 'auto' }}>
          {customSkills.length === 0 && (
            <div style={{ padding: '1.5rem', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.85rem' }}>No tools defined.</div>
          )}
          {customSkills.map(skill => (
            <div key={skill.id} className="glass-panel" onClick={() => handleSelectSkill(skill.id)}
                 style={{ padding: '1rem', cursor: 'pointer', borderLeft: `3px solid ${selectedId === skill.id ? '#ffaa00' : 'transparent'}`, outline: selectedId === skill.id ? '1px solid #ffaa00' : 'none', transition: 'all 0.2s', background: selectedId === skill.id ? 'rgba(0,0,0,0.2)' : 'var(--bg-surface)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.35rem' }}>
                <span style={{ fontWeight: 600, fontSize: '0.9rem', color: selectedId === skill.id ? '#ffaa00' : 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <Wrench size={12} /> {skill.name}
                </span>
                <span style={{ fontSize: '0.6rem', padding: '0.1rem 0.35rem', background: 'rgba(255,255,255,0.1)', borderRadius: '3px', fontWeight: 700 }}>{skill.method}</span>
              </div>
              <div className="text-muted" style={{ fontSize: '0.75rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{skill.description}</div>
            </div>
          ))}
        </div>

        {/* Editor Area */}
        {editingSkill ? (
          <div style={{ flex: 1, display: 'flex', gap: '1.5rem', overflow: 'hidden' }}>
            
            {/* Editor Form */}
            <div className="glass-panel" style={{ flex: '1', display: 'flex', flexDirection: 'column', overflowY: 'auto' }}>
              <div style={{ padding: '1rem 1.25rem', borderBottom: '1px solid var(--border-light)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.5rem' }}><Settings size={16} color="var(--accent-primary)" /> Configure Tool Schema</div>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <button onClick={() => handleDelete(editingSkill.id)} style={{ padding: '0.35rem 0.65rem', background: 'var(--bg-base)', border: '1px solid #ff003c30', color: '#ff003c', borderRadius: '4px', fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}><Trash2 size={13} /> Delete</button>
                  <button onClick={handleSave} className="btn-primary" style={{ padding: '0.35rem 1rem', fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}><Save size={13} /> Save Schema</button>
                </div>
              </div>

              <div style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '0.35rem' }}>Tool Name (e.g. `get_stock_price`)</label>
                  <input type="text" className="setup-input" value={editingSkill.name} onChange={e => setEditingSkill({ ...editingSkill, name: e.target.value })} style={{ fontFamily: 'monospace' }} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '0.35rem' }}>Description (Given to the LLM context to understand the tool)</label>
                  <input type="text" className="setup-input" value={editingSkill.description} onChange={e => setEditingSkill({ ...editingSkill, description: e.target.value })} />
                </div>
                
                <div style={{ borderTop: '1px solid var(--border-light)', paddingTop: '1.25rem' }}>
                  <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '0.35rem' }}>Endpoint Mapping</label>
                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <select className="setup-input" value={editingSkill.method} onChange={e => setEditingSkill({ ...editingSkill, method: e.target.value as any })} style={{ width: '100px', fontWeight: 700 }}>
                      <option>GET</option>
                      <option>POST</option>
                    </select>
                    <input type="text" className="setup-input" value={editingSkill.endpoint} onChange={e => setEditingSkill({ ...editingSkill, endpoint: e.target.value })} style={{ flex: 1, fontFamily: 'monospace' }} placeholder="https://api.example.com/v1/data/{{paramId}}" />
                  </div>
                  <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: '0.35rem' }}>Hint: Use `{"{{parameter_name}}"}` to inject variables into the URL path.</div>
                </div>

                <div style={{ borderTop: '1px solid var(--border-light)', paddingTop: '1.25rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                    <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600 }}>JSON Parameters</label>
                    <button onClick={addParam} style={{ fontSize: '0.7rem', color: 'var(--accent-primary)', display: 'flex', alignItems: 'center', gap: '0.2rem' }}><Plus size={12} /> Add Field</button>
                  </div>
                  
                  {editingSkill.parameters.length === 0 ? (
                    <div style={{ padding: '1rem', textAlign: 'center', background: 'var(--bg-base)', border: '1px dashed var(--border-light)', borderRadius: '6px', fontSize: '0.75rem', color: 'var(--text-muted)' }}>No input parameters required</div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                      {editingSkill.parameters.map((p, i) => (
                        <div key={i} style={{ display: 'flex', gap: '0.5rem', padding: '0.75rem', background: 'var(--bg-base)', border: '1px solid var(--border-light)', borderRadius: '6px' }}>
                          <input type="text" className="setup-input" value={p.name} onChange={e => updateParam(i, { name: e.target.value })} placeholder="field_name" style={{ width: '120px', fontFamily: 'monospace', fontSize: '0.75rem' }} />
                          <select className="setup-input" value={p.type} onChange={e => updateParam(i, { type: e.target.value as any })} style={{ width: '100px', fontSize: '0.75rem' }}>
                            <option>string</option>
                            <option>number</option>
                            <option>boolean</option>
                            <option>object</option>
                          </select>
                          <input type="text" className="setup-input" value={p.description} onChange={e => updateParam(i, { description: e.target.value })} placeholder="Purpose of field" style={{ flex: 1, fontSize: '0.75rem' }} />
                          <label style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.7rem', color: 'var(--text-muted)', width: '70px' }}>
                            <input type="checkbox" checked={p.required} onChange={e => updateParam(i, { required: e.target.checked })} /> Req.
                          </label>
                          <button onClick={() => removeParam(i)} style={{ color: '#ff003c', display: 'flex', alignItems: 'center', padding: '0 0.5rem' }}><X size={14} /></button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Testing Sandbox */}
            <div className="glass-panel" style={{ width: '380px', display: 'flex', flexDirection: 'column', flexShrink: 0, overflow: 'hidden' }}>
              <div style={{ padding: '1rem', borderBottom: '1px solid var(--border-light)', background: 'rgba(0,0,0,0.2)' }}>
                <div style={{ fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.5rem' }}><Activity size={16} color="#00ff66" /> Testing Sandbox</div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>Mock the tool execution environment</div>
              </div>

              <div style={{ flex: 1, overflowY: 'auto', padding: '1.25rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {editingSkill.parameters.length > 0 && (
                  <div>
                    <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '0.5rem' }}>Mock Variables</label>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                      {editingSkill.parameters.map(p => (
                        <div key={p.name}>
                          <input type="text" className="setup-input" placeholder={`Enter ${p.name}...`} value={testInputs[p.name] || ''} onChange={e => setTestInputs(prev => ({ ...prev, [p.name]: e.target.value }))} style={{ fontSize: '0.8rem' }} />
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <button onClick={handleTest} disabled={isTesting} className="btn-primary" style={{ width: '100%', padding: '0.75rem', display: 'flex', justifyContent: 'center', gap: '0.4rem', border: '1px solid #00ff66', background: 'rgba(0,255,102,0.1)', color: '#00ff66' }}>
                  <Play size={14} /> {isTesting ? 'Fetching...' : 'Test Tool Execution'}
                </button>

                {testStatus !== null && (
                  <div>
                    <div style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '0.5rem', display: 'flex', justifyContent: 'space-between' }}>
                      Response Payload
                      <span style={{ color: testStatus >= 200 && testStatus < 300 ? '#00ff66' : '#ff003c' }}>HTTP {testStatus}</span>
                    </div>
                    <pre style={{ margin: 0, padding: '0.75rem', background: 'rgba(0,0,0,0.3)', border: '1px solid var(--border-light)', borderRadius: '6px', fontSize: '0.7rem', color: testStatus >= 200 && testStatus < 300 ? 'var(--text-primary)' : '#ff003c', overflowX: 'auto', whiteSpace: 'pre-wrap', maxHeight: '300px' }}>
                      {testResponse}
                    </pre>
                  </div>
                )}
              </div>
            </div>

          </div>
        ) : (
          <div className="glass-panel" style={{ flex: 1 }}>
            <EmptyState icon={Wrench} title="No Tool Selected" description="Select a skill from the sidebar or create a new one to modify its schema." connected={true} />
          </div>
        )}
      </div>

    </div>
  );
}

// Temporary inline icon for remove since I missed X in imports above
const X = ({ size }: { size: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
);
