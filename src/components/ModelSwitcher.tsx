import { useState, useRef, useEffect } from 'react';
import { ChevronDown, Cpu, Star, X, Search } from 'lucide-react';
import { useGateway } from '../store/gateway';
import { OLLAMA_CATALOG, getModelScore, getScoreColor } from '../data/ollamaCatalog';

const quickSwitchModels = [
  // Cloud providers
  { id: 'gpt-4o', label: 'GPT-4o', provider: 'OpenAI', tier: 'premium' as const },
  { id: 'gpt-4o-mini', label: 'GPT-4o Mini', provider: 'OpenAI', tier: 'standard' as const },
  { id: 'gpt-3.5-turbo', label: 'GPT-3.5 Turbo', provider: 'OpenAI', tier: 'budget' as const },
  { id: 'claude-3-5-sonnet', label: 'Claude 3.5 Sonnet', provider: 'Anthropic', tier: 'premium' as const },
  { id: 'claude-3-haiku', label: 'Claude 3 Haiku', provider: 'Anthropic', tier: 'standard' as const },
  // Popular Ollama models (top-rated)
  ...OLLAMA_CATALOG
    .filter(m => !m.tags.includes('embedding'))
    .sort((a, b) => getModelScore(b) - getModelScore(a))
    .slice(0, 10)
    .map(m => ({
      id: m.id,
      label: m.name,
      provider: m.provider + ' (Ollama)',
      tier: getModelScore(m) >= 80 ? 'premium' as const : getModelScore(m) >= 60 ? 'standard' as const : 'budget' as const,
    })),
];

const tierColors = { premium: '#ff00ff', standard: '#00f0ff', budget: '#00ff66' };

export default function ModelSwitcher() {
  const { defaultModel, setDefaultModel } = useGateway();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const filtered = quickSwitchModels.filter(m =>
    m.label.toLowerCase().includes(search.toLowerCase()) ||
    m.provider.toLowerCase().includes(search.toLowerCase()) ||
    m.id.toLowerCase().includes(search.toLowerCase())
  );

  const cloudModels = filtered.filter(m => !m.provider.includes('Ollama'));
  const ollamaModels = filtered.filter(m => m.provider.includes('Ollama'));

  const selectModel = (id: string) => {
    setDefaultModel(id);
    setOpen(false);
    setSearch('');
    console.log('[OpenClaw] Default model set to:', id);
  };

  const current = quickSwitchModels.find(m => m.id === defaultModel);
  const ollamaEntry = defaultModel ? OLLAMA_CATALOG.find(m => m.id === defaultModel) : null;

  return (
    <div ref={ref} style={{ position: 'relative' }}>
      <button
        onClick={() => setOpen(!open)}
        className={`hover-glow ${open ? 'active' : ''}`}
        style={{
          display: 'flex', alignItems: 'center', gap: '0.65rem',
          padding: '0.5rem 0.85rem', borderRadius: 'var(--radius-sm)',
          background: open ? 'var(--bg-elevated)' : 'rgba(255,255,255,0.03)',
          border: `1px solid ${open ? 'var(--accent-primary)' : 'var(--border-light)'}`,
          color: 'var(--text-primary)', cursor: 'pointer', fontSize: '0.85rem',
          transition: 'all 0.2s', fontFamily: 'var(--font-mono)',
          minWidth: '200px', justifyContent: 'space-between',
          boxShadow: open ? 'var(--shadow-glow)' : 'none',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Cpu size={14} color={current ? tierColors[current.tier] : 'var(--text-muted)'} className={open ? 'subtle-pulse' : ''} />
          <span style={{ fontWeight: 600, letterSpacing: '-0.01em' }}>
            {defaultModel || 'Select Model'}
          </span>
        </div>
        <ChevronDown size={14} color="var(--text-muted)" style={{ transform: open ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }} />
      </button>

      {open && (
        <div className="glass-panel" style={{
          position: 'absolute', top: 'calc(100% + 8px)', right: 0,
          width: '360px', maxHeight: '520px',
          zIndex: 1000, display: 'flex', flexDirection: 'column',
          animation: 'fadeIn 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
          border: '1px solid var(--border-strong)',
        }}>
          {/* Search */}
          <div style={{ padding: '1rem', borderBottom: '1px solid var(--border-light)', background: 'rgba(0,0,0,0.1)' }}>
            <div style={{ position: 'relative' }}>
              <Search size={14} style={{ position: 'absolute', left: '0.75rem', top: '0.65rem', color: 'var(--text-muted)' }} />
              <input
                autoFocus
                placeholder="Search models..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                style={{
                  width: '100%', padding: '0.5rem 0.75rem 0.5rem 2.25rem', borderRadius: 'var(--radius-sm)',
                  background: 'var(--bg-deep)', border: '1px solid var(--border-light)',
                  color: 'var(--text-primary)', fontSize: '0.85rem', outline: 'none',
                }}
              />
            </div>
          </div>

          {/* Quick info for current */}
          {ollamaEntry && (
            <div style={{
              padding: '0.75rem 1rem', borderBottom: '1px solid var(--border-light)',
              background: 'rgba(0,242,255,0.03)', fontSize: '0.75rem',
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                <span style={{ fontWeight: 700, color: 'var(--accent-primary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Active: {ollamaEntry.name}</span>
                <span style={{ color: getScoreColor(getModelScore(ollamaEntry)), fontWeight: 800 }}>{getModelScore(ollamaEntry)}/100</span>
              </div>
              <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                {ollamaEntry.tags.slice(0, 5).map(t => (
                  <span key={t} style={{ padding: '0.15rem 0.4rem', background: 'var(--bg-base)', borderRadius: 'var(--radius-xs)', fontSize: '0.65rem', color: 'var(--text-secondary)', border: '1px solid var(--border-light)' }}>{t}</span>
                ))}
              </div>
            </div>
          )}

          <div style={{ flex: 1, overflowY: 'auto', padding: '0.5rem' }}>
            {/* Cloud Providers */}
            {cloudModels.length > 0 && (
              <div style={{ marginBottom: '0.5rem' }}>
                <div style={{ padding: '0.5rem 0.75rem', fontSize: '0.65rem', fontWeight: 800, textTransform: 'uppercase', color: 'var(--text-muted)', letterSpacing: '0.1em' }}>Cloud Cluster</div>
                {cloudModels.map(m => (
                  <button key={m.id} onClick={() => selectModel(m.id)}
                    className="nav-item"
                    style={{
                      width: '100%', display: 'flex', alignItems: 'center', gap: '0.75rem',
                      padding: '0.65rem 0.75rem', border: 'none', cursor: 'pointer',
                      background: m.id === defaultModel ? 'var(--accent-hover)' : 'transparent',
                      color: m.id === defaultModel ? 'var(--accent-primary)' : 'var(--text-primary)', 
                      textAlign: 'left', borderRadius: 'var(--radius-sm)',
                    }}
                  >
                    <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: tierColors[m.tier], flexShrink: 0, boxShadow: `0 0 8px ${tierColors[m.tier]}` }} />
                    <div style={{ flex: 1 }}>
                      <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.85rem', fontWeight: m.id === defaultModel ? 700 : 500 }}>{m.label}</div>
                      <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{m.provider}</div>
                    </div>
                    {m.id === defaultModel && <Star size={12} color="var(--accent-primary)" fill="var(--accent-primary)" />}
                  </button>
                ))}
              </div>
            )}

            {/* Ollama Models */}
            {ollamaModels.length > 0 && (
              <div>
                <div style={{ padding: '0.5rem 0.75rem', fontSize: '0.65rem', fontWeight: 800, textTransform: 'uppercase', color: 'var(--text-muted)', letterSpacing: '0.1em', borderTop: cloudModels.length > 0 ? '1px solid var(--border-light)' : 'none', marginTop: cloudModels.length > 0 ? '0.5rem' : 0, paddingTop: cloudModels.length > 0 ? '1rem' : '0.5rem' }}>
                  Local Forge (Ollama)
                </div>
                {ollamaModels.map(m => {
                  const cat = OLLAMA_CATALOG.find(c => c.id === m.id);
                  const score = cat ? getModelScore(cat) : 0;
                  return (
                    <button key={m.id} onClick={() => selectModel(m.id)}
                      className="nav-item"
                      style={{
                        width: '100%', display: 'flex', alignItems: 'center', gap: '0.75rem',
                        padding: '0.65rem 0.75rem', border: 'none', cursor: 'pointer',
                        background: m.id === defaultModel ? 'var(--accent-hover)' : 'transparent',
                        color: m.id === defaultModel ? 'var(--accent-primary)' : 'var(--text-primary)',
                        textAlign: 'left', borderRadius: 'var(--radius-sm)',
                      }}
                    >
                      <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: tierColors[m.tier], flexShrink: 0, boxShadow: `0 0 8px ${tierColors[m.tier]}` }} />
                      <div style={{ flex: 1 }}>
                        <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.85rem', fontWeight: m.id === defaultModel ? 700 : 500 }}>{m.label}</div>
                        <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{cat?.parameterSize} · {cat?.downloadSize}</div>
                      </div>
                      <span style={{ fontSize: '0.7rem', fontWeight: 800, color: getScoreColor(score), fontFamily: 'var(--font-mono)' }}>{score}</span>
                      {m.id === defaultModel && <Star size={12} color="var(--accent-primary)" fill="var(--accent-primary)" />}
                    </button>
                  );
                })}
              </div>
            )}

            {filtered.length === 0 && (
              <div style={{ padding: '3rem 1.5rem', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                <Search size={24} style={{ marginBottom: '1rem', opacity: 0.2 }} />
                <div>No models match "{search}"</div>
              </div>
            )}
          </div>

          {/* Footer */}
          <div style={{ padding: '0.75rem 1rem', borderTop: '1px solid var(--border-light)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(0,0,0,0.1)' }}>
            <span className="text-muted" style={{ fontSize: '0.7rem', fontWeight: 600 }}>{quickSwitchModels.length} models available</span>
            {defaultModel && (
              <button onClick={() => { setDefaultModel(''); setOpen(false); }}
                className="hover-lift"
                style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.7rem', fontWeight: 700, color: 'var(--accent-secondary)', cursor: 'pointer', background: 'rgba(255,0,85,0.1)', border: '1px solid rgba(255,0,85,0.2)', padding: '0.3rem 0.6rem', borderRadius: 'var(--radius-xs)' }}>
                <X size={12} /> Clear Selection
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
