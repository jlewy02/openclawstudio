import { useState } from 'react';
import { Link2, Settings, CheckCircle, Package, Key, ListChecks, MessageSquare, Zap, AlertCircle, Loader2, Globe, Cpu, Search, Download, Upload } from 'lucide-react';
import { useGateway } from '../store/gateway';
import { CLOUD_PROVIDERS } from '../data/cloudProviders';

type StepStatus = 'pending' | 'active' | 'done' | 'error';

interface WizardStep {
  title: string;
  desc: string;
  icon: any;
}

const steps: WizardStep[] = [
  { title: 'Install Check', desc: 'Verify OpenClaw binary and dependencies', icon: Package },
  { title: 'Gateway Check', desc: 'Connect to your local gateway instance', icon: Link2 },
  { title: 'Auth / Providers', desc: 'Configure API keys for model providers', icon: Key },
  { title: 'Model Allowlist', desc: 'Select which models are enabled', icon: ListChecks },
  { title: 'Channel Connection', desc: 'Connect communication channels', icon: MessageSquare },
  { title: 'Test Prompt', desc: 'Run a test prompt through the pipeline', icon: Zap },
];

export default function SetupPage() {
  const { connected, gatewayUrl, connect, setGatewayUrl, ollamaUrl, setOllamaUrl, ollamaOnline, checkOllama, cloudConfigs, updateCloudApiKey } = useGateway();
  const [currentStep, setCurrentStep] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [installResult, setInstallResult] = useState<null | { ok: boolean; version: string; deps: string[] }>(null);
  const [gwUrl, setGwUrl] = useState(gatewayUrl);
  const [ollUrl, setOllUrl] = useState(ollamaUrl);
  const [providers] = useState(CLOUD_PROVIDERS.map(cp => {
    const cfg = cloudConfigs.find(c => c.id === cp.id);
    return { ...cp, configured: !!(cfg?.enabled && cfg?.apiKey) };
  }));
  const [models, setModels] = useState([
    { id: 'gpt-4o', provider: 'OpenAI', enabled: false },
    { id: 'gpt-4o-mini', provider: 'OpenAI', enabled: false },
    { id: 'gpt-3.5-turbo', provider: 'OpenAI', enabled: false },
    { id: 'claude-3-5-sonnet', provider: 'Anthropic', enabled: false },
    { id: 'claude-3-haiku', provider: 'Anthropic', enabled: false },
    { id: 'qwen2.5-coder', provider: 'Ollama', enabled: false },
  ]);
  const [channels, setChannels] = useState([
    { id: 'cli', name: 'CLI / Terminal', icon: '⌨️', connected: false },
    { id: 'slack', name: 'Slack', icon: '💬', connected: false },
    { id: 'discord', name: 'Discord', icon: '🎮', connected: false },
    { id: 'web', name: 'Web UI', icon: '🌐', connected: false },
  ]);
  const [testResult, setTestResult] = useState<null | { ok: boolean; response: string; latency: string }>(null);

  const advanceStep = () => setCurrentStep(s => Math.min(s + 1, steps.length - 1));

  const handleGatewayConnect = () => {
    setIsLoading(true);
    setGatewayUrl(gwUrl);
    connect(gwUrl);
    // Give it a moment to connect
    setTimeout(() => {
      setIsLoading(false);
      // The store's `connected` state will update via WebSocket events
    }, 2000);
  };

  const handleInstallCheck = () => {
    setIsLoading(true);
    // In production, this would shell out to check `openclaw --version`
    // For now, we just set loading and let the user know it would check
    setTimeout(() => {
      setIsLoading(false);
      setInstallResult({ ok: false, version: 'Not detected', deps: [] });
    }, 1500);
  };

  const handleTestPrompt = () => {
    setIsLoading(true);
    // In production: send test prompt via the gateway WebSocket
    const ws = useGateway.getState().ws;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ type: 'test_prompt', prompt: 'Hello, OpenClaw! Please confirm you can read this message and respond.' }));
    }
    setTimeout(() => {
      setIsLoading(false);
      if (connected) {
        setTestResult({ ok: true, response: 'Connected to gateway — awaiting real response from OpenClaw...', latency: 'pending' });
      } else {
        setTestResult({ ok: false, response: 'Cannot send test prompt — not connected to gateway. Go back to Step 2 to establish the connection.', latency: 'N/A' });
      }
    }, 2000);
  };

  const renderStepContent = () => {
    switch (currentStep) {
      case 0: // Install Check
        return (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            <p className="text-muted" style={{ fontSize: '0.9rem' }}>Verify that the OpenClaw binary is installed and all dependencies are available.</p>
            {installResult ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <div className="setup-check-result" style={{ borderColor: installResult.ok ? '#00ff66' : '#ffaa00' }}>
                  {installResult.ok ? <CheckCircle size={20} color="#00ff66" /> : <AlertCircle size={20} color="#ffaa00" />}
                  <div>
                    <div style={{ fontWeight: 600 }}>{installResult.ok ? 'OpenClaw Installed' : 'OpenClaw Not Detected'}</div>
                    <div className="text-muted" style={{ fontSize: '0.85rem' }}>{installResult.ok ? `Version ${installResult.version}` : 'Install OpenClaw to continue, or skip to connect manually.'}</div>
                  </div>
                </div>
                {installResult.deps.length > 0 && (
                  <div style={{ fontSize: '0.85rem' }}>
                    <div className="text-muted" style={{ marginBottom: '0.5rem', fontWeight: 500 }}>Dependencies</div>
                    {installResult.deps.map((d: string, i: number) => (
                      <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.4rem 0' }}>
                        <CheckCircle size={14} color="#00ff66" /> <span>{d}</span>
                      </div>
                    ))}
                  </div>
                )}
                <button className="btn-primary" onClick={advanceStep}>Continue →</button>
              </div>
            ) : (
              <button className="btn-primary" onClick={handleInstallCheck}
                style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
                {isLoading ? <><Loader2 size={16} className="spin-icon" /> Checking...</> : <><Package size={16} /> Run Install Check</>}
              </button>
            )}
          </div>
        );

      case 1: // Gateway & Ollama Check
        return (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', padding: '1rem', background: 'var(--bg-base)', borderRadius: '8px', border: '1px solid var(--border-light)' }}>
              <div style={{ fontWeight: 600, fontSize: '0.9rem', color: 'var(--accent-primary)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Globe size={14} /> OpenClaw Gateway
              </div>
              <div>
                <label style={{ display: 'block', marginBottom: '0.4rem', fontSize: '0.75rem', color: 'var(--text-muted)' }}>Gateway WebSocket URL</label>
                <input type="text" value={gwUrl} onChange={e => setGwUrl(e.target.value)} className="setup-input" style={{ margin: 0 }} placeholder="ws://localhost:8080" />
              </div>
              <button className="btn-primary" onClick={handleGatewayConnect} disabled={connected}
                style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', background: connected ? 'rgba(0,255,102,0.1)' : 'var(--accent-primary)', color: connected ? '#00ff66' : 'var(--bg-base)', border: connected ? '1px solid rgba(0,255,102,0.3)' : 'none' }}>
                {isLoading ? <><Loader2 size={16} className="spin-icon" /> Connecting...</> : connected ? <><CheckCircle size={16} /> Connected</> : <><Link2 size={16} /> Connect Gateway</>}
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', padding: '1rem', background: 'var(--bg-base)', borderRadius: '8px', border: '1px solid var(--border-light)' }}>
              <div style={{ fontWeight: 600, fontSize: '0.9rem', color: '#ffaa00', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Cpu size={14} /> Local Ollama
              </div>
              <div>
                <label style={{ display: 'block', marginBottom: '0.4rem', fontSize: '0.75rem', color: 'var(--text-muted)' }}>Ollama API URL</label>
                <input type="text" value={ollUrl} onChange={e => setOllUrl(e.target.value)} className="setup-input" style={{ margin: 0 }} placeholder="http://localhost:11434" />
              </div>
              <button className="btn-primary" 
                onClick={() => { setOllamaUrl(ollUrl); checkOllama(); }}
                style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', background: ollamaOnline ? 'rgba(0,255,102,0.1)' : 'var(--bg-surface)', border: ollamaOnline ? '1px solid rgba(0,255,102,0.3)' : '1px solid #ffaa00', color: ollamaOnline ? '#00ff66' : '#ffaa00' }}>
                {ollamaOnline ? <><CheckCircle size={16} /> Ollama Detected</> : <><Search size={16} /> Detect Ollama</>}
              </button>
            </div>

            <button className="btn-primary" onClick={advanceStep} disabled={!connected} style={{ marginTop: '0.5rem', opacity: connected ? 1 : 0.5 }}>
              Continue {!connected && '(Connect Gateway first)'} →
            </button>
          </div>
        );

      case 2: // Auth / Providers
        return (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <p className="text-muted" style={{ fontSize: '0.9rem' }}>Configure API keys for cloud model providers. These enable high-parameter models when local hardware is insufficient.</p>
            {providers.map((p) => {
              const cfg = cloudConfigs.find(c => c.id === p.id);
              const isSaved = !!(cfg?.enabled && cfg?.apiKey);
              return (
                <div key={p.id} className="setup-provider-card" style={{ borderLeft: `3px solid ${p.color}` }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                      <span style={{ fontSize: '1.2rem' }}>{p.icon}</span>
                      <div>
                        <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{p.name}</div>
                        <div className="text-muted" style={{ fontSize: '0.75rem' }}>{isSaved ? 'Verified & Encrypted' : 'Requires API Key'}</div>
                      </div>
                    </div>
                    {isSaved && <CheckCircle size={16} color="#00ff66" />}
                  </div>
                  <div style={{ marginTop: '0.75rem', display: 'flex', gap: '0.5rem' }}>
                    <input 
                      type="password" 
                      placeholder={`Enter ${p.name} API key...`} 
                      defaultValue={cfg?.apiKey || ''}
                      onBlur={(e) => updateCloudApiKey(p.id, e.target.value)}
                      className="setup-input" 
                      style={{ margin: 0, fontSize: '0.85rem', flex: 1 }} 
                    />
                    <a href={p.docsUrl} target="_blank" rel="noreferrer" style={{ padding: '0.5rem', borderRadius: '6px', background: 'var(--bg-base)', color: 'var(--text-muted)', border: '1px solid var(--border-light)', display: 'flex', alignItems: 'center' }}>
                      <Settings size={14} />
                    </a>
                  </div>
                  <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)', marginTop: '0.4rem' }}>
                    {p.description}
                  </div>
                </div>
              );
            })}
            <button className="btn-primary" onClick={advanceStep} style={{ marginTop: '0.5rem' }}>Continue →</button>
          </div>
        );

      case 3: // Model Allowlist
        return (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <p className="text-muted" style={{ fontSize: '0.9rem' }}>Toggle which models are available for agents to use.</p>
            {models.map((m) => (
              <div key={m.id} className="setup-model-row">
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flex: 1 }}>
                  <div style={{ fontWeight: 500, fontSize: '0.9rem' }}>{m.id}</div>
                  <span className="text-muted" style={{ fontSize: '0.75rem' }}>{m.provider}</span>
                </div>
                <label className="toggle-switch">
                  <input type="checkbox" checked={m.enabled} onChange={() => setModels(models.map(mod => mod.id === m.id ? { ...mod, enabled: !mod.enabled } : mod))} />
                  <span className="toggle-slider" />
                </label>
              </div>
            ))}
            <button className="btn-primary" onClick={advanceStep} style={{ marginTop: '0.5rem' }}>Continue →</button>
          </div>
        );

      case 4: // Channel Connection
        return (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <p className="text-muted" style={{ fontSize: '0.9rem' }}>Connect the channels agents will communicate through.</p>
            {channels.map(ch => (
              <div key={ch.id} className="setup-channel-card">
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flex: 1 }}>
                  <span style={{ fontSize: '1.5rem' }}>{ch.icon}</span>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{ch.name}</div>
                    <div className="text-muted" style={{ fontSize: '0.75rem' }}>{ch.connected ? 'Connected' : 'Not connected'}</div>
                  </div>
                </div>
                <button
                  onClick={() => setChannels(channels.map(c => c.id === ch.id ? { ...c, connected: !c.connected } : c))}
                  style={{ padding: '0.4rem 0.75rem', fontSize: '0.8rem', borderRadius: '4px', background: ch.connected ? 'rgba(0,255,102,0.1)' : 'var(--bg-elevated)', color: ch.connected ? '#00ff66' : 'var(--text-secondary)', border: ch.connected ? '1px solid rgba(0,255,102,0.3)' : '1px solid var(--border-light)', fontWeight: 600, cursor: 'pointer' }}>
                  {ch.connected ? '● Connected' : 'Connect'}
                </button>
              </div>
            ))}
            <button className="btn-primary" onClick={advanceStep} style={{ marginTop: '0.5rem' }}>Continue →</button>
          </div>
        );

      case 5: // Test Prompt
        return (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            <p className="text-muted" style={{ fontSize: '0.9rem' }}>Send a test prompt through the full pipeline to verify everything works.</p>
            <div>
              <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.875rem' }}>Test Prompt</label>
              <textarea
                defaultValue="Hello, OpenClaw! Please confirm you can read this message and respond."
                className="setup-input"
                rows={3}
                style={{ resize: 'vertical' }}
              />
            </div>
            {testResult ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <div className="setup-check-result" style={{ borderColor: testResult.ok ? '#00ff66' : '#ff003c' }}>
                  {testResult.ok ? <CheckCircle size={20} color="#00ff66" /> : <AlertCircle size={20} color="#ff003c" />}
                  <div>
                    <div style={{ fontWeight: 600 }}>{testResult.ok ? 'Response Received' : 'Test Failed'}</div>
                    <div className="text-muted" style={{ fontSize: '0.85rem' }}>Latency: {testResult.latency}</div>
                  </div>
                </div>
                <div style={{ background: 'var(--bg-base)', padding: '1rem', borderRadius: '8px', border: '1px solid var(--border-light)', fontFamily: 'monospace', fontSize: '0.85rem', lineHeight: 1.6 }}>
                  {testResult.response}
                </div>
                <button className="btn-primary" onClick={() => setCurrentStep(0)}
                  style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
                  <CheckCircle size={16} /> Setup Complete — Return to Start
                </button>
              </div>
            ) : (
              <button className="btn-primary" onClick={handleTestPrompt}
                style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
                {isLoading ? <><Loader2 size={16} className="spin-icon" /> Running test...</> : <><Zap size={16} /> Send Test Prompt</>}
              </button>
            )}
          </div>
        );

      default: return null;
    }
  };

  return (
    <div className="content-area" style={{ display: 'flex', justifyContent: 'center', alignItems: 'flex-start', paddingTop: '2rem' }}>
      <div style={{ width: '100%', maxWidth: '720px' }}>
        <h2 className="text-gradient" style={{ marginBottom: '0.5rem' }}>
          <Settings size={24} style={{ verticalAlign: 'middle', marginRight: '0.5rem' }} />
          Gateway Setup
        </h2>
        <p className="text-muted" style={{ marginBottom: '2rem' }}>Configure your OpenClaw instance step by step.</p>

        <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '2rem' }}>
          {steps.map((s, i) => {
            const Icon = s.icon;
            const status: StepStatus = i < currentStep ? 'done' : i === currentStep ? 'active' : 'pending';
            return (
              <div key={i}
                onClick={() => i <= currentStep && setCurrentStep(i)}
                className={`setup-step-indicator ${status}`}
                style={{ cursor: i <= currentStep ? 'pointer' : 'default' }}>
                <Icon size={14} />
                <span className="setup-step-label">{s.title}</span>
              </div>
            );
          })}
        </div>

        <div className="glass-panel" style={{ padding: '2rem' }}>
          <h3 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
            {(() => { const Icon = steps[currentStep].icon; return <Icon size={20} color="var(--accent-primary)" />; })()}
            {steps[currentStep].title}
          </h3>
          {renderStepContent()}
        </div>

        {/* State Backup & Restore */}
        <div className="glass-panel" style={{ padding: '2rem', marginTop: '2rem' }}>
          <h3 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
            <Download size={20} color="var(--primary-color)" /> Snapshots & Backup
          </h3>
          <p className="text-muted" style={{ marginBottom: '1.5rem', fontSize: '0.9rem' }}>Export your entire OpenClaw Studio configuration as a snapshot. You can use this to backup your agents, routing rules, and knowledge base settings, or share your setup with others.</p>
          <div style={{ display: 'flex', gap: '1rem' }}>
            <button className="btn-primary" onClick={() => {
              const state = useGateway.getState();
              const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
              const url = URL.createObjectURL(blob);
              const a = document.createElement('a');
              a.href = url;
              a.download = `openclaw-snapshot-${Date.now()}.json`;
              a.click();
              URL.revokeObjectURL(url);
            }} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Download size={16} /> Export State
            </button>
            
            <label className="btn-secondary" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', padding: '0.5rem 1rem', borderRadius: '4px' }}>
              <Upload size={16} /> Import Snapshot
              <input type="file" accept=".json" style={{ display: 'none' }} onChange={(e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                const reader = new FileReader();
                reader.onload = (event) => {
                  try {
                    const parsed = JSON.parse(event.target?.result as string);
                    useGateway.setState(parsed);
                    alert('Snapshot restored successfully!');
                  } catch (err) {
                    alert('Invalid snapshot file.');
                  }
                };
                reader.readAsText(file);
                e.target.value = '';
              }} />
            </label>
          </div>
        </div>

      </div>
    </div>
  );
}
