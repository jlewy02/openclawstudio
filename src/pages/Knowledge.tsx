import { useState } from 'react';
import { BookOpen, Plus, Save, Trash2, Database, Link, UploadCloud, RefreshCw, FileText, Settings } from 'lucide-react';
import { useGateway, type KnowledgeBase } from '../store/gateway';
import EmptyState from '../components/EmptyState';

export default function KnowledgePage() {
  const { knowledgeBases, setKnowledgeBases, agentConfigs } = useGateway();
  const [selectedId, setSelectedId] = useState<string | null>(knowledgeBases[0]?.id || null);
  const [editingKb, setEditingKb] = useState<KnowledgeBase | null>(null);

  const handleSelectKb = (id: string) => {
    setSelectedId(id);
    const kb = knowledgeBases.find(k => k.id === id);
    if (kb) setEditingKb(JSON.parse(JSON.stringify(kb)));
  };

  if (selectedId && !editingKb) {
    handleSelectKb(selectedId);
  }

  const handleSave = () => {
    if (!editingKb) return;
    const isNew = !knowledgeBases.find(k => k.id === editingKb.id);
    if (isNew) {
      setKnowledgeBases([...knowledgeBases, editingKb]);
    } else {
      setKnowledgeBases(knowledgeBases.map(k => k.id === editingKb.id ? editingKb : k));
    }
  };

  const handleCreate = () => {
    const newKb: KnowledgeBase = {
      id: `kb-${Date.now()}`,
      name: 'New Knowledge Base',
      type: 'pdf',
      source: '',
      chunkStrategy: 'semantic',
      embeddingModel: 'text-embedding-3-small',
      attachedAgents: [],
      status: 'syncing',
      lastSynced: 'Pending'
    };
    setKnowledgeBases([...knowledgeBases, newKb]);
    setSelectedId(newKb.id);
  };

  const handleDelete = (id: string) => {
    const remaining = knowledgeBases.filter(k => k.id !== id);
    setKnowledgeBases(remaining);
    if (selectedId === id) setSelectedId(remaining[0]?.id || null);
  };

  const getIconForType = (type: string) => {
    switch (type) {
      case 'pdf': return <FileText size={14} />;
      case 'url': return <Link size={14} />;
      case 'github': return <Database size={14} />;
      default: return <Database size={14} />;
    }
  };

  return (
    <div className="content-area" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', height: '100%' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <h1 style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.25rem' }}><BookOpen /> Memory Fleet Manager</h1>
          <p className="text-muted">Manage vector databases, configure chunking strategies, and attach memory to agents.</p>
        </div>
        <button onClick={handleCreate} className="btn-primary" style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
          <Plus size={14} /> New Knowledge Base
        </button>
      </div>

      <div style={{ display: 'flex', gap: '1.5rem', flex: 1, minHeight: 0 }}>
        {/* Left Sidebar - KB List */}
        <div style={{ width: '280px', display: 'flex', flexDirection: 'column', gap: '0.5rem', flexShrink: 0, overflowY: 'auto' }}>
          {knowledgeBases.length === 0 && (
            <div style={{ padding: '1.5rem', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.85rem' }}>No memory fleets defined.</div>
          )}
          {knowledgeBases.map(kb => (
            <div key={kb.id} className="glass-panel" onClick={() => handleSelectKb(kb.id)}
                 style={{ padding: '1rem', cursor: 'pointer', borderLeft: `3px solid ${selectedId === kb.id ? '#00e5ff' : 'transparent'}`, outline: selectedId === kb.id ? '1px solid #00e5ff' : 'none', transition: 'all 0.2s', background: selectedId === kb.id ? 'rgba(0,0,0,0.2)' : 'var(--bg-surface)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.35rem' }}>
                <span style={{ fontWeight: 600, fontSize: '0.9rem', color: selectedId === kb.id ? '#00e5ff' : 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  {getIconForType(kb.type)} {kb.name}
                </span>
                <span style={{ fontSize: '0.6rem', padding: '0.1rem 0.35rem', background: kb.status === 'ready' ? 'rgba(0,255,102,0.1)' : 'rgba(255,170,0,0.1)', color: kb.status === 'ready' ? '#00ff66' : '#ffaa00', borderRadius: '3px', fontWeight: 700 }}>{kb.status.toUpperCase()}</span>
              </div>
              <div className="text-muted" style={{ fontSize: '0.75rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{kb.source || 'No source specified'}</div>
              <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: '0.4rem', borderTop: '1px solid var(--border-light)', paddingTop: '0.3rem' }}>
                {kb.attachedAgents.length} Agents Attached
              </div>
            </div>
          ))}
        </div>

        {/* Editor Area */}
        {editingKb ? (
          <div style={{ flex: 1, display: 'flex', gap: '1.5rem', overflow: 'hidden' }}>
            <div className="glass-panel" style={{ flex: '1', display: 'flex', flexDirection: 'column', overflowY: 'auto' }}>
              <div style={{ padding: '1rem 1.25rem', borderBottom: '1px solid var(--border-light)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.5rem' }}><Settings size={16} color="var(--accent-primary)" /> Configure Knowledge Base</div>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <button onClick={() => handleDelete(editingKb.id)} style={{ padding: '0.35rem 0.65rem', background: 'var(--bg-base)', border: '1px solid #ff003c30', color: '#ff003c', borderRadius: '4px', fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}><Trash2 size={13} /> Delete</button>
                  <button onClick={handleSave} className="btn-primary" style={{ padding: '0.35rem 1rem', fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}><Save size={13} /> Save Config</button>
                </div>
              </div>

              <div style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                <div style={{ display: 'flex', gap: '1rem' }}>
                  <div style={{ flex: 1 }}>
                    <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '0.35rem' }}>Name</label>
                    <input type="text" className="setup-input" value={editingKb.name} onChange={e => setEditingKb({ ...editingKb, name: e.target.value })} placeholder="e.g. Core API Docs" />
                  </div>
                  <div style={{ width: '150px' }}>
                    <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '0.35rem' }}>Source Type</label>
                    <select className="setup-input" value={editingKb.type} onChange={e => setEditingKb({ ...editingKb, type: e.target.value as any })}>
                      <option value="pdf">PDF Upload</option>
                      <option value="url">Web Scrape</option>
                      <option value="github">GitHub Repo</option>
                      <option value="drive">Google Drive</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '0.35rem' }}>Source Identifier / Path</label>
                  {editingKb.type === 'pdf' ? (
                    <div 
                      onDragOver={(e) => { e.preventDefault(); e.currentTarget.style.borderColor = 'var(--primary-color)'; e.currentTarget.style.background = 'rgba(0, 240, 255, 0.05)'; }}
                      onDragLeave={(e) => { e.preventDefault(); e.currentTarget.style.borderColor = 'var(--border-light)'; e.currentTarget.style.background = 'var(--bg-base)'; }}
                      onDrop={(e) => {
                        e.preventDefault();
                        e.currentTarget.style.borderColor = 'var(--border-light)';
                        e.currentTarget.style.background = 'var(--bg-base)';
                        const file = e.dataTransfer.files[0];
                        if (file) {
                          setEditingKb({ ...editingKb, source: `local://${file.name}`, status: 'syncing' });
                          setTimeout(() => {
                             setEditingKb(prev => prev && prev.id === editingKb.id ? { ...prev, status: 'ready', lastSynced: new Date().toLocaleTimeString() } : prev);
                          }, 2000);
                        }
                      }}
                      style={{ border: '2px dashed var(--border-light)', borderRadius: '8px', padding: '2rem', textAlign: 'center', background: 'var(--bg-base)', cursor: 'pointer', transition: 'all 0.2s' }}>
                      <UploadCloud size={24} color="var(--primary-color)" style={{ marginBottom: '0.5rem' }} />
                      <div style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-primary)' }}>{editingKb.source ? `Loaded: ${editingKb.source}` : 'Drag & Drop PDF files here'}</div>
                      <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>or click to browse local filesystem</div>
                    </div>
                  ) : (
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <input type="text" className="setup-input" value={editingKb.source} onChange={e => setEditingKb({ ...editingKb, source: e.target.value })} placeholder="e.g. https://docs.openclaw.dev or /mnt/data/pdfs" style={{ flex: 1, margin: 0 }} />
                      <button className="btn-secondary" style={{ padding: '0.5rem 1rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                        <Link size={14} /> Connect
                      </button>
                    </div>
                  )}
                </div>

                <div style={{ borderTop: '1px solid var(--border-light)', paddingTop: '1.25rem' }}>
                  <h3 style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '0.75rem' }}>RAG Pipeline Settings</h3>
                  <div style={{ display: 'flex', gap: '1rem' }}>
                    <div style={{ flex: 1 }}>
                      <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '0.35rem' }}>Chunking Strategy</label>
                      <select className="setup-input" value={editingKb.chunkStrategy} onChange={e => setEditingKb({ ...editingKb, chunkStrategy: e.target.value as any })}>
                        <option value="semantic">Semantic (Sentence-aware)</option>
                        <option value="fixed">Fixed Size (512 tokens)</option>
                        <option value="heading">Markdown Heading split</option>
                      </select>
                    </div>
                    <div style={{ flex: 1 }}>
                      <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '0.35rem' }}>Embedding Model</label>
                      <select className="setup-input" value={editingKb.embeddingModel} onChange={e => setEditingKb({ ...editingKb, embeddingModel: e.target.value })}>
                        <option value="nomic-embed-text">Ollama: nomic-embed-text</option>
                        <option value="text-embedding-3-small">OpenAI: text-embedding-3-small</option>
                        <option value="text-embedding-3-large">OpenAI: text-embedding-3-large</option>
                        <option value="voyage-02">Voyage AI</option>
                      </select>
                    </div>
                  </div>
                </div>

                <div style={{ borderTop: '1px solid var(--border-light)', paddingTop: '1.25rem' }}>
                  <h3 style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '0.75rem' }}>Agent Assignment</h3>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '0.75rem' }}>Select which agents have access to this memory pool during execution.</div>
                  <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                    {agentConfigs.length === 0 ? <div style={{ fontSize: '0.75rem', color: '#ffaa00' }}>No agents available to assign.</div> : null}
                    {agentConfigs.map(agent => {
                      const isAttached = editingKb.attachedAgents.includes(agent.id);
                      return (
                        <div key={agent.id} 
                             onClick={() => {
                               const newAgents = isAttached 
                                 ? editingKb.attachedAgents.filter(a => a !== agent.id) 
                                 : [...editingKb.attachedAgents, agent.id];
                               setEditingKb({ ...editingKb, attachedAgents: newAgents });
                             }}
                             style={{ padding: '0.4rem 0.75rem', fontSize: '0.75rem', borderRadius: '4px', cursor: 'pointer', border: isAttached ? `1px solid var(--accent-primary)` : '1px solid var(--border-light)', background: isAttached ? 'rgba(0, 229, 255, 0.1)' : 'var(--bg-base)', color: isAttached ? 'var(--accent-primary)' : 'var(--text-muted)', transition: 'all 0.2s' }}>
                          {agent.name}
                        </div>
                      )
                    })}
                  </div>
                </div>
              </div>
            </div>

            {/* Sync Status Sidebar */}
            <div className="glass-panel" style={{ width: '320px', display: 'flex', flexDirection: 'column', flexShrink: 0, overflow: 'hidden' }}>
              <div style={{ padding: '1rem', borderBottom: '1px solid var(--border-light)', background: 'rgba(0,0,0,0.2)' }}>
                <div style={{ fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.5rem' }}><Database size={16} color="#00ff66" /> Fleet Status</div>
              </div>
              <div style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                <div style={{ background: 'var(--bg-base)', padding: '1rem', borderRadius: '6px', border: '1px solid var(--border-light)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Status</span>
                    <span style={{ fontSize: '0.75rem', fontWeight: 600, color: editingKb.status === 'ready' ? '#00ff66' : '#ffaa00' }}>{editingKb.status === 'syncing' ? 'Syncing...' : 'Ready'}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Last Synced</span>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-primary)' }}>{editingKb.lastSynced}</span>
                  </div>
                </div>

                <button className="btn-primary" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '0.5rem', padding: '0.75rem', width: '100%', background: 'transparent', border: '1px solid #00ff66', color: '#00ff66' }}>
                  <RefreshCw size={14} className={editingKb.status === 'syncing' ? "spin" : ""} /> Sync Knowledge Base
                </button>
                <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textAlign: 'center' }}>
                  This limits max context size based on embedding model and chunk strategies.
                </div>
              </div>
            </div>

          </div>
        ) : (
          <div className="glass-panel" style={{ flex: 1 }}>
            <EmptyState icon={Database} title="No Memory Fleet Selected" description="Select a knowledge base from the sidebar or create a new one to augment your agents." connected={true} />
          </div>
        )}
      </div>
    </div>
  );
}
