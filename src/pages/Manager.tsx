import { useState, useCallback, useRef, useEffect } from 'react';
import { Network, ChevronDown, ChevronRight, Bot, GitFork, Cpu, Wrench, Clock, Loader2, XCircle, AlertTriangle, Shield, Plus, Send, X, Edit3, MessageSquare } from 'lucide-react';
import { useGateway, type AgentNode } from '../store/gateway';
import EmptyState from '../components/EmptyState';
import { OLLAMA_CATALOG, getModelScore, getScoreColor } from '../data/ollamaCatalog';

const cloudModels = ['gpt-4o', 'gpt-4o-mini', 'gpt-3.5-turbo', 'claude-3-5-sonnet', 'claude-3-haiku'];
const ollamaIds = OLLAMA_CATALOG.filter(m => !m.tags.includes('embedding')).map(m => m.id);
const allModels = [...cloudModels, ...ollamaIds];

/* ═══ Inline Agent Model Switcher ═══ */
function AgentModelPicker({ currentModel, agentId, theme }: { currentModel: string; agentId: string; theme: string }) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const ollamaEntry = OLLAMA_CATALOG.find(m => m.id === currentModel);
  const score = ollamaEntry ? getModelScore(ollamaEntry) : null;

  const filtered = allModels.filter(m => m.toLowerCase().includes(search.toLowerCase()));

  const selectModel = (modelId: string) => {
    // In production: ws.send(JSON.stringify({ type: 'set_agent_model', agentId, model: modelId }))
    console.log('[OpenClaw] Set agent model:', { agentId, model: modelId });
    setOpen(false);
    setSearch('');
  };

  return (
    <div ref={ref} style={{ position: 'relative' }}>
      <div onClick={() => setOpen(!open)} style={{
        padding: '0.5rem 0.75rem', background: 'var(--bg-base)', borderRadius: '6px', cursor: 'pointer',
        border: open ? `1px solid ${theme}` : '1px solid transparent', transition: 'all 0.15s',
      }}>
        <div className="text-muted" style={{ fontSize: '0.7rem', marginBottom: '0.15rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span>Model</span>
          <ChevronDown size={10} style={{ transform: open ? 'rotate(180deg)' : 'none', transition: 'transform 0.15s' }} />
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
          <span style={{ fontWeight: 600, fontFamily: 'monospace', fontSize: '0.85rem' }}>{currentModel || 'Not set'}</span>
          {score !== null && <span style={{ fontSize: '0.6rem', fontWeight: 700, color: getScoreColor(score), padding: '0 0.2rem', background: `${getScoreColor(score)}10`, borderRadius: '2px' }}>{score}</span>}
        </div>
      </div>

      {open && (
        <div style={{
          position: 'absolute', top: 'calc(100% + 4px)', left: 0, right: 0, zIndex: 100,
          background: 'var(--bg-surface)', border: '1px solid var(--border-light)',
          borderRadius: '8px', boxShadow: '0 8px 32px rgba(0,0,0,0.4)',
          maxHeight: '260px', display: 'flex', flexDirection: 'column', overflow: 'hidden',
        }}>
          <div style={{ padding: '0.5rem' }}>
            <input autoFocus placeholder="Search models..." value={search} onChange={e => setSearch(e.target.value)}
              style={{ width: '100%', padding: '0.35rem 0.5rem', borderRadius: '4px', background: 'var(--bg-base)', border: '1px solid var(--border-light)', color: 'var(--text-primary)', fontSize: '0.8rem', outline: 'none' }} />
          </div>
          <div style={{ flex: 1, overflowY: 'auto' }}>
            {filtered.length === 0 && <div style={{ padding: '0.75rem', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.8rem' }}>No match</div>}
            {filtered.map(m => {
              const cat = OLLAMA_CATALOG.find(c => c.id === m);
              const s = cat ? getModelScore(cat) : null;
              const isActive = m === currentModel;
              return (
                <button key={m} onClick={() => selectModel(m)} style={{
                  width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                  padding: '0.4rem 0.65rem', border: 'none', cursor: 'pointer', textAlign: 'left',
                  background: isActive ? `${theme}10` : 'transparent', color: 'var(--text-primary)',
                  transition: 'background 0.1s',
                }} onMouseEnter={e => { if (!isActive) e.currentTarget.style.background = 'rgba(255,255,255,0.03)'; }}
                   onMouseLeave={e => { if (!isActive) e.currentTarget.style.background = 'transparent'; }}>
                  <div>
                    <div style={{ fontFamily: 'monospace', fontSize: '0.8rem', fontWeight: isActive ? 700 : 400 }}>{m}</div>
                    {cat && <div style={{ fontSize: '0.6rem', color: 'var(--text-muted)' }}>{cat.provider} · {cat.parameterSize}</div>}
                  </div>
                  {s !== null && <span style={{ fontSize: '0.65rem', fontWeight: 700, color: getScoreColor(s), fontFamily: 'monospace' }}>{s}</span>}
                  {isActive && <span style={{ color: theme, fontWeight: 700, fontSize: '0.8rem' }}>✓</span>}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

const statusConfig: Record<string, { color: string; bg: string; icon: any; label: string }> = {
  running: { color: '#00f0ff', bg: 'rgba(0,240,255,0.08)', icon: Loader2, label: 'Running' },
  idle: { color: '#a0a0a5', bg: 'rgba(160,160,165,0.08)', icon: Clock, label: 'Idle' },
  error: { color: '#ff003c', bg: 'rgba(255,0,60,0.08)', icon: XCircle, label: 'Error' },
  approval: { color: '#ffaa00', bg: 'rgba(255,170,0,0.08)', icon: AlertTriangle, label: 'Needs Approval' },
};

interface NodeProps {
  node: AgentNode;
  depth?: number;
  isLast?: boolean;
  parentLines?: boolean[];
  onSelectNode: (node: AgentNode) => void;
  selectedId: string | null;
}

function AgentTreeNode({ node, depth = 0, isLast = true, parentLines = [], onSelectNode, selectedId }: NodeProps) {
  const [expanded, setExpanded] = useState(true);
  const sc = statusConfig[node.status] || statusConfig.idle;
  const StatusIcon = sc.icon;
  const hasChildren = node.children.length > 0;
  const isRoot = depth === 0;
  const isSelected = selectedId === node.id;

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'stretch' }}>
        {!isRoot && parentLines.map((showLine, i) => (
          <div key={i} style={{ width: '40px', flexShrink: 0, position: 'relative' }}>
            {showLine && <div style={{ position: 'absolute', left: '19px', top: 0, bottom: 0, width: '2px', background: 'var(--border-light)' }} />}
          </div>
        ))}
        {!isRoot && (
          <div style={{ width: '40px', flexShrink: 0, position: 'relative' }}>
            <div style={{ position: 'absolute', left: '19px', top: 0, height: '50%', width: '2px', background: 'var(--border-light)' }} />
            <div style={{ position: 'absolute', left: '19px', top: '50%', width: '20px', height: '2px', background: 'var(--border-light)' }} />
            {!isLast && <div style={{ position: 'absolute', left: '19px', top: '50%', bottom: 0, width: '2px', background: 'var(--border-light)' }} />}
          </div>
        )}
        <div onClick={() => onSelectNode(node)} style={{
          flex: 1, margin: '4px 0', padding: isRoot ? '1.25rem 1.5rem' : '0.75rem 1rem',
          background: isSelected ? `${node.theme}08` : isRoot ? 'rgba(0,240,255,0.04)' : 'var(--bg-surface)',
          border: `1px solid ${isSelected ? node.theme : 'var(--border-light)'}`,
          borderLeft: `3px solid ${node.theme}`, borderRadius: '8px', cursor: 'pointer', transition: 'all 0.2s',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            {hasChildren ? (
              <button onClick={(e) => { e.stopPropagation(); setExpanded(!expanded); }} style={{ color: 'var(--text-muted)', display: 'flex', padding: '2px' }}>
                {expanded ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
              </button>
            ) : <div style={{ width: '20px' }} />}
            <div style={{ width: isRoot ? '42px' : '34px', height: isRoot ? '42px' : '34px', borderRadius: '8px', background: `${node.theme}15`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              {isRoot ? <Shield size={20} color={node.theme} /> : depth === 1 ? <Bot size={16} color={node.theme} /> : <GitFork size={14} color={node.theme} />}
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <span style={{ fontWeight: 600, fontSize: isRoot ? '1.05rem' : '0.9rem', color: node.theme }}>{node.name}</span>
                {isRoot && <span style={{ fontSize: '0.65rem', padding: '0.1rem 0.4rem', background: 'var(--accent-glow)', color: 'var(--accent-primary)', borderRadius: '3px', fontWeight: 700 }}>ROOT</span>}
                {depth > 1 && <span style={{ fontSize: '0.65rem', padding: '0.1rem 0.4rem', background: `${node.theme}15`, color: node.theme, borderRadius: '3px', fontWeight: 600 }}>L{depth}</span>}
              </div>
              <div className="text-muted" style={{ fontSize: '0.75rem' }}>{node.role}</div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', padding: '0.2rem 0.5rem', background: 'var(--bg-base)', borderRadius: '4px', fontSize: '0.75rem', color: 'var(--text-secondary)', flexShrink: 0 }}>
              <Cpu size={11} /> {node.model}
            </div>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', padding: '0.2rem 0.6rem', borderRadius: '4px', fontSize: '0.7rem', fontWeight: 600, background: sc.bg, color: sc.color, flexShrink: 0 }}>
              <StatusIcon size={11} className={node.status === 'running' ? 'spin-icon' : ''} /> {sc.label}
            </span>
            {hasChildren && <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '0.25rem', flexShrink: 0 }}><GitFork size={11} /> {node.children.length}</span>}
          </div>
          {node.currentTask && <div style={{ marginTop: '0.5rem', marginLeft: '52px', fontSize: '0.8rem', color: 'var(--text-secondary)', lineHeight: 1.4 }}>{node.currentTask}</div>}
        </div>
      </div>
      {hasChildren && expanded && (
        <div>{node.children.map((child, i) => (
          <AgentTreeNode key={child.id} node={child} depth={depth + 1} isLast={i === node.children.length - 1}
            parentLines={isRoot ? [] : [...parentLines, !isLast]} onSelectNode={onSelectNode} selectedId={selectedId} />
        ))}</div>
      )}
    </div>
  );
}

function countNodes(node: AgentNode): { total: number; running: number; subagents: number } {
  let total = 1, running = node.status === 'running' ? 1 : 0, subagents = 0;
  for (const c of node.children) { subagents++; const r = countNodes(c); total += r.total; running += r.running; subagents += r.subagents; }
  return { total, running, subagents };
}

function findNode(tree: AgentNode, id: string): AgentNode | null {
  if (tree.id === id) return tree;
  for (const c of tree.children) { const found = findNode(c, id); if (found) return found; }
  return null;
}

export default function ManagerPage() {
  const { connected, agentTree } = useGateway();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showSpawnModal, setShowSpawnModal] = useState(false);
  const [spawnParentId, setSpawnParentId] = useState<string | null>(null);
  const [newAgentName, setNewAgentName] = useState('');
  const [newAgentModel, setNewAgentModel] = useState('gpt-4o-mini');
  const [newAgentPrompt, setNewAgentPrompt] = useState('');
  const [newAgentTask, setNewAgentTask] = useState('');

  const selectedNode = agentTree && selectedId ? findNode(agentTree, selectedId) : null;
  const counts = agentTree ? countNodes(agentTree) : { total: 0, running: 0, subagents: 0 };

  const handleSelectNode = useCallback((node: AgentNode) => {
    setSelectedId(prev => prev === node.id ? null : node.id);
  }, []);

  const handleSpawnSubagent = useCallback((parentId: string) => {
    setSpawnParentId(parentId);
    setNewAgentName(''); setNewAgentModel('gpt-4o-mini'); setNewAgentPrompt(''); setNewAgentTask('');
    setShowSpawnModal(true);
  }, []);

  const handleConfirmSpawn = () => {
    if (!spawnParentId || !newAgentName.trim()) return;
    // In production, this would send a message to the gateway:
    // ws.send(JSON.stringify({ type: 'spawn_subagent', parentId: spawnParentId, name: newAgentName, model: newAgentModel, prompt: newAgentPrompt, task: newAgentTask }))
    console.log('[OpenClaw] Spawn subagent:', { parent: spawnParentId, name: newAgentName, model: newAgentModel, prompt: newAgentPrompt, task: newAgentTask });
    setShowSpawnModal(false);
  };

  const [editingPrompt, setEditingPrompt] = useState(false);
  const [promptDraft, setPromptDraft] = useState('');
  const [editingTask, setEditingTask] = useState(false);
  const [taskDraft, setTaskDraft] = useState('');

  const startEditPrompt = () => { if (selectedNode) { setPromptDraft(selectedNode.systemPrompt); setEditingPrompt(true); } };
  const savePrompt = () => {
    // In production: ws.send(JSON.stringify({ type: 'update_prompt', agentId: selectedId, prompt: promptDraft }))
    console.log('[OpenClaw] Update prompt:', { agentId: selectedId, prompt: promptDraft });
    setEditingPrompt(false);
  };
  const startEditTask = () => { if (selectedNode) { setTaskDraft(selectedNode.currentTask); setEditingTask(true); } };
  const sendTask = () => {
    // In production: ws.send(JSON.stringify({ type: 'send_task', agentId: selectedId, task: taskDraft }))
    console.log('[OpenClaw] Send task:', { agentId: selectedId, task: taskDraft });
    setEditingTask(false);
  };

  return (
    <div className="content-area" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', height: '100%' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <h1 style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.25rem' }}><Network /> Manager Mode</h1>
          <p className="text-muted">View the agent hierarchy. Edit prompts, assign tasks, and spawn subagents.</p>
        </div>
        <div style={{ display: 'flex', gap: '1rem' }}>
          <div className="glass-panel" style={{ padding: '0.5rem 1rem', display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.85rem' }}>
            <Bot size={14} color="var(--accent-primary)" /> <span style={{ fontWeight: 600 }}>{counts.total}</span> <span className="text-muted">total</span>
          </div>
          <div className="glass-panel" style={{ padding: '0.5rem 1rem', display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.85rem' }}>
            <Loader2 size={14} color="#00f0ff" className="spin-icon" /> <span style={{ fontWeight: 600, color: '#00f0ff' }}>{counts.running}</span> <span className="text-muted">running</span>
          </div>
          <div className="glass-panel" style={{ padding: '0.5rem 1rem', display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.85rem' }}>
            <GitFork size={14} color="#ff00ff" /> <span style={{ fontWeight: 600, color: '#ff00ff' }}>{counts.subagents}</span> <span className="text-muted">subagents</span>
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', gap: '1.5rem', flex: 1, minHeight: 0 }}>
        <div className="glass-panel" style={{ flex: 1, padding: '1.5rem', overflowY: 'auto' }}>
          {agentTree ? (
            <AgentTreeNode node={agentTree} onSelectNode={handleSelectNode} selectedId={selectedId} />
          ) : (
            <EmptyState icon={Network} title="No agent hierarchy" description="When connected to an OpenClaw gateway, the complete agent tree will appear here showing the root orchestrator and all spawned agents." connected={connected} />
          )}
        </div>

        {selectedNode && (
          <div className="glass-panel" style={{ width: '360px', display: 'flex', flexDirection: 'column', overflow: 'hidden', flexShrink: 0 }}>
            <div style={{ padding: '1rem 1.25rem', borderBottom: '1px solid var(--border-light)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(0,0,0,0.2)' }}>
              <h3 style={{ margin: 0, color: selectedNode.theme, fontSize: '1rem' }}>{selectedNode.name}</h3>
              <button onClick={() => setSelectedId(null)} style={{ color: 'var(--text-muted)' }}><X size={16} /></button>
            </div>
            <div style={{ flex: 1, overflowY: 'auto', padding: '1.25rem', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '0.5rem', fontSize: '0.8rem' }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                  <div style={{ padding: '0.5rem 0.75rem', background: 'var(--bg-base)', borderRadius: '6px' }}>
                    <div className="text-muted" style={{ fontSize: '0.7rem', marginBottom: '0.15rem' }}>Status</div>
                    <div style={{ fontWeight: 600, color: (statusConfig[selectedNode.status] || statusConfig.idle).color }}>{(statusConfig[selectedNode.status] || statusConfig.idle).label}</div>
                  </div>
                  <div style={{ padding: '0.5rem 0.75rem', background: 'var(--bg-base)', borderRadius: '6px' }}>
                    <div className="text-muted" style={{ fontSize: '0.7rem', marginBottom: '0.15rem' }}>Role</div>
                    <div style={{ fontWeight: 600 }}>{selectedNode.role}</div>
                  </div>
                </div>
                <AgentModelPicker currentModel={selectedNode.model} agentId={selectedNode.id} theme={selectedNode.theme} />
              </div>
              <div>
                <div className="drawer-section-title" style={{ justifyContent: 'space-between' }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}><MessageSquare size={13} /> System Prompt</span>
                  {!editingPrompt && <button onClick={startEditPrompt} style={{ color: 'var(--accent-primary)', fontSize: '0.7rem', display: 'flex', alignItems: 'center', gap: '0.25rem' }}><Edit3 size={11} /> Edit</button>}
                </div>
                {editingPrompt ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                    <textarea className="setup-input" rows={5} value={promptDraft} onChange={e => setPromptDraft(e.target.value)} style={{ margin: 0, resize: 'vertical', fontFamily: 'monospace', fontSize: '0.8rem', lineHeight: 1.5 }} />
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <button className="btn-primary" style={{ flex: 1, padding: '0.45rem', fontSize: '0.8rem' }} onClick={savePrompt}>Save Prompt</button>
                      <button onClick={() => setEditingPrompt(false)} style={{ padding: '0.45rem 0.75rem', fontSize: '0.8rem', background: 'var(--bg-elevated)', border: 'none', color: 'var(--text-secondary)', borderRadius: '4px', cursor: 'pointer' }}>Cancel</button>
                    </div>
                  </div>
                ) : (
                  <div style={{ padding: '0.75rem', background: 'var(--bg-base)', borderRadius: '6px', fontSize: '0.8rem', lineHeight: 1.5, color: 'var(--text-secondary)', maxHeight: '120px', overflowY: 'auto', fontFamily: 'monospace', cursor: 'pointer' }} onClick={startEditPrompt}>
                    {selectedNode.systemPrompt || <span className="text-muted" style={{ fontStyle: 'italic' }}>No system prompt</span>}
                  </div>
                )}
              </div>
              <div>
                <div className="drawer-section-title" style={{ justifyContent: 'space-between' }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}><Send size={13} /> Task / Instruction</span>
                  {!editingTask && <button onClick={startEditTask} style={{ color: 'var(--accent-primary)', fontSize: '0.7rem', display: 'flex', alignItems: 'center', gap: '0.25rem' }}><Edit3 size={11} /> {selectedNode.currentTask ? 'Edit' : 'Assign'}</button>}
                </div>
                {editingTask ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                    <textarea className="setup-input" rows={3} value={taskDraft} placeholder="Enter a task or instruction..." onChange={e => setTaskDraft(e.target.value)} style={{ margin: 0, resize: 'vertical', fontSize: '0.85rem', lineHeight: 1.5 }} />
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <button className="btn-primary" style={{ flex: 1, padding: '0.45rem', fontSize: '0.8rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.35rem' }} onClick={sendTask}><Send size={12} /> Send Task</button>
                      <button onClick={() => setEditingTask(false)} style={{ padding: '0.45rem 0.75rem', fontSize: '0.8rem', background: 'var(--bg-elevated)', border: 'none', color: 'var(--text-secondary)', borderRadius: '4px', cursor: 'pointer' }}>Cancel</button>
                    </div>
                  </div>
                ) : (
                  <div style={{ padding: '0.75rem', background: 'var(--bg-base)', borderRadius: '6px', fontSize: '0.85rem', lineHeight: 1.4, borderLeft: `3px solid ${selectedNode.theme}`, cursor: 'pointer', minHeight: '2rem' }} onClick={startEditTask}>
                    {selectedNode.currentTask || <span className="text-muted" style={{ fontStyle: 'italic' }}>No active task — click to assign</span>}
                  </div>
                )}
              </div>
              <div>
                <div className="drawer-section-title"><Wrench size={13} /> Tools</div>
                <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                  {selectedNode.tools.length > 0 ? selectedNode.tools.map(t => (
                    <span key={t} style={{ padding: '0.2rem 0.5rem', background: `${selectedNode.theme}10`, color: selectedNode.theme, borderRadius: '4px', fontSize: '0.7rem', fontWeight: 600, fontFamily: 'monospace' }}>{t}</span>
                  )) : <span className="text-muted" style={{ fontSize: '0.8rem' }}>No tools registered</span>}
                </div>
              </div>
              <div>
                <div className="drawer-section-title"><GitFork size={13} /> Subagents ({selectedNode.children.length})</div>
                {selectedNode.children.length > 0 ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                    {selectedNode.children.map(c => (
                      <div key={c.id} onClick={() => setSelectedId(c.id)} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.5rem 0.75rem', background: 'var(--bg-base)', borderRadius: '6px', fontSize: '0.8rem', cursor: 'pointer', borderLeft: `2px solid ${c.theme}` }}>
                        <span style={{ fontWeight: 500 }}>{c.name}</span>
                        <span className="text-muted" style={{ fontSize: '0.7rem' }}>{(statusConfig[c.status] || statusConfig.idle).label}</span>
                      </div>
                    ))}
                  </div>
                ) : <div className="text-muted" style={{ fontSize: '0.8rem' }}>No subagents</div>}
              </div>
              <button onClick={() => handleSpawnSubagent(selectedNode.id)} className="btn-primary" style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', marginTop: 'auto' }}>
                <Plus size={16} /> Spawn Subagent
              </button>
            </div>
          </div>
        )}
      </div>

      {showSpawnModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }} onClick={() => setShowSpawnModal(false)}>
          <div className="glass-panel" style={{ width: '500px', maxHeight: '80vh', overflowY: 'auto', padding: '2rem' }} onClick={e => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
              <h2 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}><Plus size={20} color="var(--accent-primary)" /> Spawn Subagent</h2>
              <button onClick={() => setShowSpawnModal(false)} style={{ color: 'var(--text-muted)' }}><X size={18} /></button>
            </div>
            <div className="text-muted" style={{ fontSize: '0.85rem', marginBottom: '1.5rem' }}>
              Creating under <strong>{spawnParentId}</strong>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              <div><label className="drawer-label">Agent Name *</label><input className="setup-input" value={newAgentName} onChange={e => setNewAgentName(e.target.value)} placeholder="e.g. style_checker" style={{ margin: 0 }} /></div>
              <div><label className="drawer-label">Model</label><select className="setup-input" value={newAgentModel} onChange={e => setNewAgentModel(e.target.value)} style={{ margin: 0, cursor: 'pointer' }}>{allModels.map(m => <option key={m} value={m}>{m}</option>)}</select></div>
              <div><label className="drawer-label">System Prompt</label><textarea className="setup-input" rows={4} value={newAgentPrompt} onChange={e => setNewAgentPrompt(e.target.value)} placeholder="You are a specialist subagent..." style={{ margin: 0, resize: 'vertical', fontFamily: 'monospace', fontSize: '0.85rem', lineHeight: 1.5 }} /></div>
              <div><label className="drawer-label">Initial Task (optional)</label><textarea className="setup-input" rows={2} value={newAgentTask} onChange={e => setNewAgentTask(e.target.value)} placeholder="e.g. Run lint on all changed files" style={{ margin: 0, resize: 'vertical', fontSize: '0.85rem', lineHeight: 1.5 }} /></div>
              <button onClick={handleConfirmSpawn} className="btn-primary" disabled={!newAgentName.trim()} style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', opacity: newAgentName.trim() ? 1 : 0.5 }}>
                <GitFork size={16} /> Spawn Agent
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
