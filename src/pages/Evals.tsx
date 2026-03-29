import { useState } from 'react';
import { BarChart2, Database, Play, CheckCircle, Clock, DollarSign, XCircle, Activity, Zap, FileText } from 'lucide-react';
import { useGateway } from '../store/gateway';

export default function EvalsPage() {
  const { evalDatasets, evalJobs, availableModels, runBenchmark, connected } = useGateway();
  const [activeTab, setActiveTab] = useState<'datasets' | 'run' | 'results'>('run');

  // Benchmark form state
  const [selectedDataset, setSelectedDataset] = useState(evalDatasets[0]?.id || '');
  const [selectedAgent, setSelectedAgent] = useState('SupportBot');
  const [selectedModels, setSelectedModels] = useState<string[]>([]);
  const [benchmarking, setBenchmarking] = useState(false);

  const handleToggleModel = (modelId: string) => {
    if (selectedModels.includes(modelId)) {
      setSelectedModels(selectedModels.filter(m => m !== modelId));
    } else if (selectedModels.length < 3) {
      setSelectedModels([...selectedModels, modelId]);
    }
  };

  const handleRun = () => {
    if (selectedModels.length < 2 || !selectedDataset) return;
    setBenchmarking(true);
    runBenchmark(selectedAgent, selectedDataset, selectedModels);
    setActiveTab('results');
    setTimeout(() => setBenchmarking(false), 500); // UI visual reset
  };

  const activeJob = evalJobs[0];

  return (
    <div className="content-area" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', height: '100%' }}>
      <div>
        <h1 style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.25rem' }}><BarChart2 /> Evaluation & Benchmarking</h1>
        <p className="text-muted">Test agent configurations against Golden Datasets to compare model accuracy, latency, and cost before production.</p>
      </div>

      <div style={{ display: 'flex', borderBottom: '1px solid var(--border-light)' }}>
        <button 
          onClick={() => setActiveTab('datasets')}
          style={{ padding: '0.5rem 1.25rem', fontSize: '0.85rem', fontWeight: 600, background: 'none', border: 'none', cursor: 'pointer', borderBottom: `2px solid ${activeTab === 'datasets' ? 'var(--accent-primary)' : 'transparent'}`, color: activeTab === 'datasets' ? 'var(--accent-primary)' : 'var(--text-muted)' }}
        ><Database size={14} style={{ marginRight: '0.4rem', verticalAlign: 'middle' }} /> Golden Datasets</button>
        <button 
          onClick={() => setActiveTab('run')}
          style={{ padding: '0.5rem 1.25rem', fontSize: '0.85rem', fontWeight: 600, background: 'none', border: 'none', cursor: 'pointer', borderBottom: `2px solid ${activeTab === 'run' ? 'var(--accent-primary)' : 'transparent'}`, color: activeTab === 'run' ? 'var(--accent-primary)' : 'var(--text-muted)' }}
        ><Play size={14} style={{ marginRight: '0.4rem', verticalAlign: 'middle' }} /> Run Benchmark</button>
        <button 
          onClick={() => setActiveTab('results')}
          style={{ padding: '0.5rem 1.25rem', fontSize: '0.85rem', fontWeight: 600, background: 'none', border: 'none', cursor: 'pointer', borderBottom: `2px solid ${activeTab === 'results' ? 'var(--accent-primary)' : 'transparent'}`, color: activeTab === 'results' ? 'var(--accent-primary)' : 'var(--text-muted)' }}
        ><Activity size={14} style={{ marginRight: '0.4rem', verticalAlign: 'middle' }} /> Job Results</button>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', paddingBottom: '2rem' }}>
        
        {/* Datasets Tab */}
        {activeTab === 'datasets' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button className="btn-primary" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}><Database size={14} /> New Dataset</button>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(350px, 1fr))', gap: '1rem' }}>
              {evalDatasets.map(dataset => (
                <div key={dataset.id} className="glass-panel" style={{ padding: '1.25rem' }}>
                  <div style={{ fontWeight: 600, fontSize: '1.1rem', marginBottom: '0.25rem', color: 'var(--text-primary)' }}>{dataset.name}</div>
                  <div className="text-muted" style={{ fontSize: '0.8rem', marginBottom: '1rem', lineHeight: 1.4 }}>{dataset.description}</div>
                  
                  <div style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '0.5rem' }}>Test Cases ({dataset.testCases.length})</div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                    {dataset.testCases.map((tc) => (
                      <div key={tc.id} style={{ background: 'var(--bg-base)', padding: '0.75rem', borderRadius: '6px', border: '1px solid var(--border-light)' }}>
                        <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '0.5rem', fontStyle: 'italic' }}>"{tc.prompt}"</div>
                        <div style={{ display: 'flex', gap: '0.3rem', flexWrap: 'wrap' }}>
                          <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)' }}>Required:</span>
                          {tc.expectedKeywords.map(kw => (
                            <span key={kw} style={{ padding: '0.1rem 0.3rem', background: 'rgba(0,255,102,0.1)', color: '#00ff66', borderRadius: '3px', fontSize: '0.65rem', fontFamily: 'monospace' }}>{kw}</span>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Run Tab */}
        {activeTab === 'run' && (
          <div style={{ display: 'flex', gap: '1.5rem', alignItems: 'flex-start' }}>
            <div className="glass-panel" style={{ flex: 1, padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              <h2 style={{ fontSize: '1.1rem', margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}><Zap size={18} color="#ff00ff" /> Configure Benchmark</h2>
              
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '0.5rem' }}>Agent Identity</label>
                <select className="setup-input" value={selectedAgent} onChange={e => setSelectedAgent(e.target.value)}>
                  <option value="SupportBot">SupportBot (Customer Service)</option>
                  <option value="CoderBot">CoderBot (Engineering)</option>
                  <option value="DataBot">DataBot (Analytics)</option>
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '0.5rem' }}>Golden Dataset to Test Against</label>
                <select className="setup-input" value={selectedDataset} onChange={e => setSelectedDataset(e.target.value)}>
                  {evalDatasets.map(d => <option key={d.id} value={d.id}>{d.name} ({d.testCases.length} tests)</option>)}
                </select>
              </div>

              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-muted)' }}>Select Models to Compare (2 or 3)</label>
                  <span style={{ fontSize: '0.7rem', color: selectedModels.length >= 2 ? '#00ff66' : '#ff003c' }}>{selectedModels.length} selected</span>
                </div>
                
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '0.5rem' }}>
                  {availableModels.map(m => {
                    const isSelected = selectedModels.includes(m.id);
                    return (
                      <div key={m.id} onClick={() => handleToggleModel(m.id)} style={{
                        padding: '0.75rem', borderRadius: '6px', cursor: 'pointer', transition: 'all 0.15s',
                        border: isSelected ? '1px solid #00f0ff' : '1px solid var(--border-light)',
                        background: isSelected ? 'rgba(0,240,255,0.05)' : 'var(--bg-base)'
                      }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.2rem' }}>
                          <div style={{ width: '12px', height: '12px', borderRadius: '50%', background: isSelected ? '#00f0ff' : 'transparent', border: isSelected ? 'none' : '1px solid var(--text-muted)' }} />
                          <span style={{ fontWeight: 600, fontSize: '0.85rem' }}>{m.id}</span>
                        </div>
                        <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginLeft: '1.25rem' }}>{m.provider}</div>
                      </div>
                    )
                  })}
                </div>
              </div>

              <div style={{ borderTop: '1px solid var(--border-light)', paddingTop: '1.25rem', display: 'flex', justifyContent: 'flex-end' }}>
                <button onClick={handleRun} disabled={selectedModels.length < 2 || benchmarking || !connected} className="btn-primary" style={{ padding: '0.75rem 1.5rem', fontSize: '0.9rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  {benchmarking ? 'Initializing...' : <><Play size={16} /> Run Evaluation Suite</>}
                </button>
              </div>
            </div>

            <div className="glass-panel" style={{ width: '300px', padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div style={{ fontSize: '0.9rem', fontWeight: 600, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}><FileText size={16} color="var(--accent-primary)" /> Simulation Details</div>
              <p className="text-muted" style={{ fontSize: '0.8rem', lineHeight: 1.5 }}>The Evaluation Suite will spin up isolated sandbox environments for each selected model. It will feed the Golden Dataset prompts to the Agent and score the responses based on required schema compliance and keyword extraction.</p>
              <div style={{ fontSize: '0.75rem', color: '#ffaa00', padding: '0.75rem', background: 'rgba(255,170,0,0.1)', borderRadius: '6px', border: '1px solid rgba(255,170,0,0.2)' }}>
                Warning: Running benchmarks across multiple local models requires significant VRAM multiplexing. Expect higher latency during tests.
              </div>
            </div>
          </div>
        )}

        {/* Results Tab */}
        {activeTab === 'results' && activeJob && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            <div className="glass-panel" style={{ padding: '1.5rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                <div>
                  <h2 style={{ fontSize: '1.2rem', margin: 0, display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    Results: {evalDatasets.find(d => d.id === activeJob.datasetId)?.name}
                    {activeJob.status === 'running' && <span style={{ fontSize: '0.65rem', padding: '0.15rem 0.5rem', background: 'rgba(0,240,255,0.1)', color: '#00f0ff', borderRadius: '4px', textTransform: 'uppercase' }}>Running...</span>}
                    {activeJob.status === 'complete' && <span style={{ fontSize: '0.65rem', padding: '0.15rem 0.5rem', background: 'rgba(0,255,102,0.1)', color: '#00ff66', borderRadius: '4px', textTransform: 'uppercase' }}>Complete</span>}
                  </h2>
                  <div className="text-muted" style={{ fontSize: '0.8rem', marginTop: '0.25rem' }}>Agent: {activeJob.agentId} · Started: {activeJob.startedAt}</div>
                </div>
              </div>

              {activeJob.status === 'running' && (
                <div style={{ marginTop: '1rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', marginBottom: '0.4rem', color: 'var(--text-muted)' }}>
                    <span>Evaluating models in parallel...</span>
                    <span>{activeJob.progress}%</span>
                  </div>
                  <div style={{ height: '8px', background: 'var(--bg-base)', borderRadius: '4px', overflow: 'hidden' }}>
                    <div style={{ width: `${activeJob.progress}%`, height: '100%', background: 'linear-gradient(90deg, #00f0ff, #ff00ff)', transition: 'width 0.5s ease' }} />
                  </div>
                </div>
              )}

              {activeJob.status === 'complete' && (
                <div style={{ marginTop: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  {activeJob.results.map((result, idx) => (
                    <div key={result.modelId} style={{ 
                      padding: '1.25rem', background: 'var(--bg-base)', borderRadius: '8px', border: `1px solid ${idx === 0 ? '#00ff66' : 'var(--border-light)'}`,
                      position: 'relative', overflow: 'hidden'
                    }}>
                      {idx === 0 && <div style={{ position: 'absolute', top: 0, left: 0, width: '4px', height: '100%', background: '#00ff66' }} />}
                      
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                          {idx === 0 && <span style={{ fontSize: '0.7rem', fontWeight: 800, color: '#00ff66', background: 'rgba(0,255,102,0.1)', padding: '0.15rem 0.4rem', borderRadius: '3px' }}>WINNER</span>}
                          <span style={{ fontSize: '1.1rem', fontWeight: 600, fontFamily: 'monospace' }}>{result.modelId}</span>
                        </div>
                        <div style={{ fontSize: '1.5rem', fontWeight: 800, color: idx === 0 ? '#00ff66' : 'var(--text-primary)' }}>{result.score} <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>PTS</span></div>
                      </div>

                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '1rem' }}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                          <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '0.3rem' }}><CheckCircle size={12} /> Accuracy</span>
                          <span style={{ fontSize: '1.1rem', fontWeight: 700, color: result.accuracy > 90 ? '#00ff66' : result.accuracy > 75 ? '#ffaa00' : '#ff003c' }}>{result.accuracy.toFixed(1)}%</span>
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                          <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '0.3rem' }}><Clock size={12} /> Latency (TTFT)</span>
                          <span style={{ fontSize: '1.1rem', fontWeight: 700 }}>{result.avgLatencyMs.toFixed(0)}ms</span>
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                          <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '0.3rem' }}><Zap size={12} /> Speed</span>
                          <span style={{ fontSize: '1.1rem', fontWeight: 700 }}>{result.tokensPerSec.toFixed(1)} t/s</span>
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                          <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '0.3rem' }}><DollarSign size={12} /> Est. Cost (10k runs)</span>
                          <span style={{ fontSize: '1.1rem', fontWeight: 700, color: result.costPer10k === 0 ? '#00ff66' : 'var(--text-primary)' }}>{result.costPer10k === 0 ? 'FREE' : `$${result.costPer10k.toFixed(2)}`}</span>
                        </div>
                      </div>

                      {result.failures > 0 && (
                        <div style={{ marginTop: '0.75rem', fontSize: '0.75rem', color: '#ff003c', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                          <XCircle size={13} /> Failed {result.failures} test cases (missing required schema or keywords)
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
