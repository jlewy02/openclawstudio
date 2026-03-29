import { useState } from 'react';
import { Zap, Activity, Cpu, CloudRain, Save, Bot, Cloud, CheckCircle2, Shield, Settings2, Sliders } from 'lucide-react';
import { useGateway } from '../store/gateway';

export default function OptimizerPage() {
  const { optimizerProfiles, setActiveOptimizerProfile } = useGateway();
  const [editingId, setEditingId] = useState<string | null>(null);

  const activeProfile = optimizerProfiles.find(p => p.isActive);

  return (
    <div className="content-area" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', height: '100%' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <h1 style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.25rem' }}>
            <Zap /> Agent Optimizer
          </h1>
          <p className="text-muted">Route tasks to the most efficient agent to minimize API calls and token usage.</p>
        </div>
        <div className="glass-panel" style={{ padding: '0.5rem 1rem', display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.85rem' }}>
          <Activity size={14} color={activeProfile?.theme || '#fff'} className="pulse-icon" />
          <span className="text-muted">Active Profile:</span>
          <span style={{ fontWeight: 600, color: activeProfile?.theme || '#fff' }}>{activeProfile?.name || 'None'}</span>
        </div>
      </div>

      <div style={{ display: 'flex', gap: '1.5rem', flex: 1, minHeight: 0 }}>
        {/* Strategy Profiles Column */}
        <div style={{ flex: '0 0 340px', display: 'flex', flexDirection: 'column', gap: '1rem', overflowY: 'auto', paddingRight: '0.5rem' }}>
          <div className="drawer-section-title" style={{ marginTop: 0 }}><Shield size={14} /> Optimization Profiles</div>
          
          {optimizerProfiles.map(profile => (
            <div 
              key={profile.id}
              className="glass-panel"
              style={{
                padding: '1.25rem',
                cursor: 'pointer',
                borderLeft: `4px solid ${profile.theme}`,
                background: profile.isActive ? `${profile.theme}10` : 'var(--bg-surface)',
                border: profile.isActive ? `1px solid ${profile.theme}40` : '1px solid var(--border-light)',
                transition: 'all 0.2s',
                position: 'relative',
                overflow: 'hidden'
              }}
              onClick={() => {
                setActiveOptimizerProfile(profile.id);
                setEditingId(profile.id);
              }}
            >
              {profile.isActive && (
                <div style={{ position: 'absolute', top: '0.75rem', right: '0.75rem' }}>
                  <CheckCircle2 size={16} color={profile.theme} />
                </div>
              )}
              <h3 style={{ margin: '0 0 0.5rem 0', color: profile.theme, fontSize: '1.05rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                {profile.name}
              </h3>
              <p className="text-muted" style={{ fontSize: '0.8rem', margin: 0, lineHeight: 1.4 }}>
                {profile.description}
              </p>
              
              <div style={{ display: 'flex', gap: '0.5rem', marginTop: '1rem', flexWrap: 'wrap' }}>
                <span style={{ fontSize: '0.7rem', padding: '0.2rem 0.5rem', background: 'var(--bg-base)', borderRadius: '4px', fontWeight: 600, border: '1px solid var(--border-light)' }}>
                  Cost Limit: ${profile.rules.costLimit?.toFixed(2) || '∞'}
                </span>
                <span style={{ fontSize: '0.7rem', padding: '0.2rem 0.5rem', background: profile.rules.preferLocal ? 'rgba(0,255,102,0.1)' : 'var(--bg-base)', color: profile.rules.preferLocal ? '#00ff66' : 'inherit', borderRadius: '4px', fontWeight: 600, border: '1px solid var(--border-light)' }}>
                  Local First: {profile.rules.preferLocal ? 'Yes' : 'No'}
                </span>
              </div>
            </div>
          ))}

          <button className="glass-panel" style={{ padding: '1rem', textAlign: 'center', borderStyle: 'dashed', background: 'transparent', color: 'var(--text-muted)', cursor: 'pointer', marginTop: '0.5rem' }}>
            + Create Custom Profile
          </button>
        </div>

        {/* Configuration Column */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '1.5rem', overflowY: 'auto' }}>
          {(activeProfile || editingId) ? (() => {
            const displayProfile = optimizerProfiles.find(p => p.id === (editingId || activeProfile?.id));
            if (!displayProfile) return null;
            
            return (
              <>
                <div className="glass-panel" style={{ padding: '1.5rem', position: 'relative' }}>
                  <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '3px', background: `linear-gradient(90deg, ${displayProfile.theme}, transparent)` }} />
                  
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                    <h2 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                      <Settings2 size={20} color={displayProfile.theme} />
                      Rule Configuration
                    </h2>
                    {!displayProfile.isActive && (
                      <button 
                        className="btn-primary" 
                        onClick={() => setActiveOptimizerProfile(displayProfile.id)}
                        style={{ padding: '0.4rem 1rem', fontSize: '0.8rem', background: displayProfile.theme, color: '#000' }}
                      >
                        Activate Profile
                      </button>
                    )}
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
                    {/* Cost Control */}
                    <div style={{ background: 'var(--bg-base)', padding: '1.25rem', borderRadius: '8px', border: '1px solid var(--border-light)' }}>
                      <div className="drawer-section-title" style={{ marginTop: 0 }}><Activity size={14} /> Cost Limit (Per Task)</div>
                      <p className="text-muted" style={{ fontSize: '0.75rem', marginBottom: '1rem' }}>Maximum allowed USD cost before requiring human approval.</p>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                        <input type="range" min="0" max="5" step="0.1" value={displayProfile.rules.costLimit || 0} readOnly style={{ flex: 1, cursor: 'pointer', accentColor: displayProfile.theme }} />
                        <span style={{ fontWeight: 700, fontFamily: 'monospace', fontSize: '1.1rem', color: displayProfile.theme }}>
                          ${displayProfile.rules.costLimit?.toFixed(2) || '∞'}
                        </span>
                      </div>
                    </div>

                    {/* Speed vs Cost Bias */}
                    <div style={{ background: 'var(--bg-base)', padding: '1.25rem', borderRadius: '8px', border: '1px solid var(--border-light)' }}>
                      <div className="drawer-section-title" style={{ marginTop: 0 }}><Sliders size={14} /> Optimization Bias</div>
                      <p className="text-muted" style={{ fontSize: '0.75rem', marginBottom: '1rem' }}>Balance between cheapest available vs fastest execution.</p>
                      
                      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Cost</span>
                        <input type="range" min="0" max="100" value={displayProfile.rules.speedBias} readOnly style={{ flex: 1, cursor: 'pointer', accentColor: displayProfile.theme }} />
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Speed</span>
                      </div>
                      <div style={{ textAlign: 'center', marginTop: '0.5rem', fontWeight: 600, fontSize: '0.85rem', color: displayProfile.theme }}>
                        {displayProfile.rules.speedBias}% Speed Bias
                      </div>
                    </div>
                  </div>

                  <div style={{ marginTop: '1.5rem' }}>
                    <div className="drawer-section-title"><Cpu size={14} /> Provider Hardware Routing</div>
                    <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
                      <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', background: 'var(--bg-base)', padding: '0.75rem 1rem', borderRadius: '6px', border: '1px solid var(--border-light)', flex: 1 }}>
                        <input type="checkbox" checked={displayProfile.rules.preferLocal} readOnly style={{ accentColor: displayProfile.theme }} />
                        <div style={{ display: 'flex', flexDirection: 'column' }}>
                          <span style={{ fontWeight: 600, fontSize: '0.85rem' }}>Prefer Local Hardware Inference</span>
                          <span className="text-muted" style={{ fontSize: '0.7rem' }}>Route to Ollama before Cloud API (Lowest Cost)</span>
                        </div>
                      </label>
                    </div>
                  </div>

                  <div style={{ marginTop: '1.5rem' }}>
                    <div className="drawer-section-title"><CloudRain size={14} /> Fallback Chains</div>
                    <p className="text-muted" style={{ fontSize: '0.75rem', marginBottom: '1rem' }}>When the priority model hits a rate limit or context window, the system cascades to these providers.</p>
                    
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      {displayProfile.rules.fallbackProviders.map((provider, idx) => (
                        <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                          <div style={{ background: 'var(--bg-base)', border: '1px solid var(--border-light)', padding: '0.5rem 1rem', borderRadius: '6px', fontSize: '0.85rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            {provider === 'ollama' ? <Bot size={14} color="#00ff66" /> : <Cloud size={14} color="var(--accent-primary)" />}
                            {provider.toUpperCase()}
                          </div>
                          {idx < displayProfile.rules.fallbackProviders.length - 1 && (
                            <span style={{ color: 'var(--text-muted)' }}>→</span>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>

                  <div style={{ marginTop: '2rem', display: 'flex', justifyContent: 'flex-end' }}>
                    <button className="btn-primary" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <Save size={14} /> Save Profile Config
                    </button>
                  </div>
                </div>

                <div className="glass-panel" style={{ padding: '1.5rem' }}>
                  <div className="drawer-section-title" style={{ marginTop: 0 }}><Activity size={14} /> Analytics & Savings (Mocked)</div>
                  
                  <div style={{ display: 'flex', gap: '2rem', marginTop: '1rem' }}>
                    <div style={{ flex: 1 }}>
                      <div className="text-muted" style={{ fontSize: '0.75rem', marginBottom: '0.25rem' }}>Estimated Token Savings / Day</div>
                      <div style={{ fontSize: '1.75rem', fontWeight: 700, color: '#00ff66', fontFamily: 'monospace' }}>2.4M</div>
                    </div>
                    <div style={{ flex: 1 }}>
                      <div className="text-muted" style={{ fontSize: '0.75rem', marginBottom: '0.25rem' }}>Local Offload Rate</div>
                      <div style={{ fontSize: '1.75rem', fontWeight: 700, color: displayProfile.theme, fontFamily: 'monospace' }}>
                        {displayProfile.rules.preferLocal ? '78%' : '12%'}
                      </div>
                    </div>
                    <div style={{ flex: 1 }}>
                      <div className="text-muted" style={{ fontSize: '0.75rem', marginBottom: '0.25rem' }}>Cost Reduction</div>
                      <div style={{ fontSize: '1.75rem', fontWeight: 700, color: '#00ff66' }}>$14.20</div>
                    </div>
                  </div>
                </div>
              </>
            );
          })() : (
            <div className="glass-panel" style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: '1rem', color: 'var(--text-muted)' }}>
              <Zap size={48} opacity={0.2} />
              <div style={{ fontWeight: 500 }}>Select a profile to view configurations</div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
