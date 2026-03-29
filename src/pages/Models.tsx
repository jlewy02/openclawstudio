import { useState, useEffect, useMemo } from 'react';
import { Box, Settings, Plus, Bot, ArrowDown, ChevronDown, ChevronRight, Shield, GripVertical, Power, RefreshCw, X, Search, Star, Cpu, HardDrive, Download, Cloud, Trash2, Loader2, AlertCircle, Zap, Target, Monitor, ChevronUp } from 'lucide-react';
import { useGateway, type FallbackChain } from '../store/gateway';
import EmptyState from '../components/EmptyState';
import { OLLAMA_CATALOG, METRIC_CONFIG, getModelScore, getScoreColor, getScoreLabel, type OllamaModelEntry } from '../data/ollamaCatalog';
import { getCloudProvidersForModel } from '../data/cloudProviders';
import {
  detectHardware,
  profileFromPreset,
  profileFromManual,
  getModelRecommendations,
  getAgentRecommendations,
  analyzeOptimalStack,
  saveHardwareProfile,
  loadHardwareProfile,
  getDeviceClassColor,
  getDeviceClassIcon,
  getRunQualityColor,
  getRunQualityLabel,
  HARDWARE_PRESETS,
  type HardwareProfile,
} from '../data/hardwareProfiles';

const triggerLabels: Record<string, string> = { token_limit: 'Token Limit', rate_limit: 'Rate Limit', error: 'Error / Unavailable', all: 'Any Failure' };
const tagColors: Record<string, string> = { coding: '#00f0ff', chat: '#00ff66', reasoning: '#ff00ff', creative: '#ffaa00', fast: '#00ff66', multilingual: '#9b59b6', vision: '#3498db', embedding: '#e67e22', small: '#95a5a6', large: '#e74c3c', uncensored: '#ff003c', frontier: '#00f0ff' };

/* ═══════════ Metric Radar Bar Chart ═══════════ */
function MetricBar({ label, value, color, icon }: { label: string; value: number; color: string; icon: string }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.75rem' }}>
      <span style={{ width: '18px', textAlign: 'center' }}>{icon}</span>
      <span style={{ width: '75px', color: 'var(--text-muted)', fontSize: '0.7rem' }}>{label}</span>
      <div style={{ flex: 1, height: '8px', background: 'var(--bg-base)', borderRadius: '4px', overflow: 'hidden' }}>
        <div style={{ width: `${value}%`, height: '100%', background: `linear-gradient(90deg, ${color}60, ${color})`, borderRadius: '4px', transition: 'width 0.3s' }} />
      </div>
      <span style={{ width: '28px', textAlign: 'right', fontWeight: 700, color: value >= 80 ? color : 'var(--text-muted)', fontFamily: 'monospace', fontSize: '0.7rem' }}>{value}</span>
    </div>
  );
}

/* ═══════════ Model Detail Card ═══════════ */
function ModelDetailCard({ model, onClose, onSelect }: { model: OllamaModelEntry; onClose: () => void; onSelect: (id: string) => void }) {
  const { installedModels, pullingModels, pullingStatus, pullModel, removeModel, ollamaOnline, cloudConfigs } = useGateway();
  const score = getModelScore(model);
  const isInstalled = installedModels.includes(model.id);
  const pullProgress = pullingModels[model.id] || 0;
  const statusText = pullingStatus[model.id] || '';
  const isPulling = pullProgress > 0 && pullProgress < 100;
  const cloudProviders = getCloudProvidersForModel(model.id);

  // Simple hardware evaluation (MacBook Air/Pro baseline)
  const getHardwareStatus = () => {
    if (model.isCloudOnly) return { label: 'CLOUD EXCLUSIVE', color: 'var(--accent-primary)', detail: 'High-performance cloud compute. No local hardware required.' };
    if (model.vramGB > 48) return { label: 'EXTREME', color: '#ff003c', detail: 'Server-grade GPU required (A100/H100)' };
    if (model.vramGB > 16) return { label: 'HEAVY', color: '#ffaa00', detail: 'High-end Mac (M2/M3 Max) or RTX 3090/4090 required' };
    if (model.vramGB > 8) return { label: 'STRENUOUS', color: '#ffaa00', detail: 'Typical MacBook Pro or RTX 3060 required' };
    return { label: 'LIGHTWEIGHT', color: '#00ff66', detail: 'Runs smoothly on most modern laptops' };
  };
  const hw = getHardwareStatus();
  return (
    <div className="glass-panel" style={{ width: '400px', display: 'flex', flexDirection: 'column', overflow: 'hidden', flexShrink: 0, animation: 'fadeIn 0.15s ease-out' }}>
      <div style={{ padding: '1rem 1.25rem', borderBottom: '1px solid var(--border-light)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(0,0,0,0.2)' }}>
        <div>
          <h3 style={{ margin: 0, fontSize: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            {model.name}
            <span style={{ fontSize: '0.65rem', padding: '0.1rem 0.4rem', borderRadius: '3px', background: `${getScoreColor(score)}15`, color: getScoreColor(score), fontWeight: 700 }}>{getScoreLabel(score)}</span>
          </h3>
          <div className="text-muted" style={{ fontSize: '0.75rem' }}>{model.provider} · {model.family}</div>
        </div>
        <button onClick={onClose} style={{ color: 'var(--text-muted)' }}><X size={16} /></button>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: '1.25rem', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
        {/* Overall score */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '1rem', padding: '1rem', background: 'var(--bg-base)', borderRadius: '8px' }}>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '2.5rem', fontWeight: 800, color: getScoreColor(score), fontFamily: 'monospace', lineHeight: 1 }}>{score}</div>
            <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>Overall Score</div>
          </div>
          <div style={{ width: '1px', height: '50px', background: 'var(--border-light)' }} />
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.25rem 1rem', fontSize: '0.75rem' }}>
            <div><span className="text-muted">Params:</span> <strong>{model.parameterSize}</strong></div>
            <div><span className="text-muted">VRAM Req:</span> <strong style={{ color: hw.color }}>{model.isCloudOnly ? '0' : model.vramGB} GB</strong></div>
            <div><span className="text-muted">Min RAM:</span> <strong>{model.isCloudOnly ? '0' : model.minRamGB} GB</strong></div>
            <div><span className="text-muted">Context:</span> <strong>{(model.contextWindow / 1024).toFixed(0)}K</strong></div>
          </div>
        </div>

        {/* Hardware Status */}
        <div style={{ padding: '0.75rem', background: `${hw.color}08`, border: `1px solid ${hw.color}20`, borderRadius: '6px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
            {model.isCloudOnly ? <Cloud size={14} color={hw.color} /> : <Cpu size={14} color={hw.color} />}
            <span style={{ fontSize: '0.7rem', fontWeight: 800, color: hw.color, letterSpacing: '0.05em' }}>{hw.label}</span>
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{hw.detail}</div>
        </div>

        {/* Description */}
        <div style={{ fontSize: '0.85rem', lineHeight: 1.6, color: 'var(--text-secondary)' }}>{model.description}</div>

        {/* Metrics */}
        <div>
          <div className="drawer-section-title" style={{ marginBottom: '0.5rem' }}><Star size={13} /> Performance Metrics</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
            {Object.entries(model.metrics)
              .filter(([, v]) => v > 0)
              .sort(([, a], [, b]) => b - a)
              .map(([key, value]) => {
                const cfg = METRIC_CONFIG[key];
                return <MetricBar key={key} label={cfg.label} value={value} color={cfg.color} icon={cfg.icon} />;
              })}
          </div>
        </div>

        {/* Best For */}
        <div>
          <div className="drawer-section-title">🎯 Best For</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem' }}>
            {model.bestFor.map(b => (
              <div key={b} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.8rem' }}>
                <span style={{ color: '#00ff66' }}>✓</span> {b}
              </div>
            ))}
          </div>
        </div>

        {/* Capabilities */}
        <div>
          <div className="drawer-section-title">⚡ Capabilities</div>
          <div style={{ display: 'flex', gap: '0.3rem', flexWrap: 'wrap' }}>
            {model.capabilities.map(c => (
              <span key={c} style={{ padding: '0.15rem 0.45rem', background: 'rgba(0,240,255,0.06)', border: '1px solid rgba(0,240,255,0.1)', borderRadius: '4px', fontSize: '0.7rem', color: 'var(--text-secondary)' }}>{c}</span>
            ))}
          </div>
        </div>

        {/* Tags */}
        <div>
          <div className="drawer-section-title">🏷️ Tags</div>
          <div style={{ display: 'flex', gap: '0.3rem', flexWrap: 'wrap' }}>
            {model.tags.map(t => (
              <span key={t} style={{ padding: '0.15rem 0.4rem', background: `${tagColors[t] || '#888'}10`, color: tagColors[t] || '#888', borderRadius: '4px', fontSize: '0.65rem', fontWeight: 600, textTransform: 'uppercase' }}>{t}</span>
            ))}
          </div>
        </div>

        {/* License */}
        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', padding: '0.5rem 0.75rem', background: 'var(--bg-base)', borderRadius: '6px' }}>
          License: <strong>{model.license}</strong>
        </div>

        {/* Action */}
        <div style={{ marginTop: 'auto', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          {/* Local Ollama Section */}
          {!model.isCloudOnly && (
            <>
              <div style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>💻 Local (Ollama)</div>
              {isPulling ? (
                <div style={{ background: 'var(--bg-base)', borderRadius: '6px', padding: '0.75rem', border: '1px solid var(--border-light)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', marginBottom: '0.4rem' }}>
                    <span style={{ color: 'var(--accent-primary)', fontWeight: 600 }}>{statusText || 'Downloading Model...'}</span>
                    <span style={{ fontFamily: 'monospace' }}>{pullProgress > 0 ? `${pullProgress}%` : <Loader2 size={12} className="spin-icon" />}</span>
                  </div>
                  <div style={{ height: '6px', background: 'rgba(255,255,255,0.05)', borderRadius: '3px', overflow: 'hidden' }}>
                    <div style={{ width: `${Math.max(pullProgress, 2)}%`, height: '100%', background: 'var(--accent-primary)', boxShadow: '0 0 10px var(--accent-primary)40', transition: 'width 0.3s' }} />
                  </div>
                </div>
              ) : isInstalled ? (
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <button onClick={() => onSelect(model.id)} className="btn-primary" style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
                    <Bot size={14} /> Set as Agent Model
                  </button>
                  <button onClick={() => removeModel(model.id)} style={{ padding: '0.5rem', borderRadius: '6px', background: 'rgba(255,0,60,0.08)', border: '1px solid rgba(255,0,60,0.2)', color: '#ff003c', cursor: 'pointer', display: 'flex', alignItems: 'center' }} title="Delete model">
                    <Trash2 size={14} />
                  </button>
                </div>
              ) : ollamaOnline ? (
                <button onClick={() => pullModel(model.id)} className="btn-primary" style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', background: 'var(--bg-surface)', border: '1px solid var(--accent-primary)', color: 'var(--accent-primary)' }}>
                  <Download size={14} /> Download via Ollama ({model.downloadSize})
                </button>
              ) : (
                <div style={{ padding: '0.5rem 0.75rem', borderRadius: '6px', background: 'rgba(255,170,0,0.06)', border: '1px solid rgba(255,170,0,0.15)', fontSize: '0.75rem', color: '#ffaa00' }}>
                  ⚠️ Ollama not detected — start <code style={{ background: 'var(--bg-base)', padding: '0.1rem 0.3rem', borderRadius: '3px' }}>ollama serve</code> to download locally
                </div>
              )}
              {isInstalled && (
                <div style={{ fontSize: '0.7rem', color: '#00ff66', textAlign: 'center', fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.3rem' }}>
                  <Shield size={12} /> Model is installed and ready
                </div>
              )}
            </>
          )}

          {/* Cloud Provider Section */}
          {cloudProviders.length > 0 && (
            <>
              <div style={{ borderTop: '1px solid var(--border-light)', paddingTop: '0.75rem', fontSize: '0.7rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>☁️ Cloud Providers</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                {cloudProviders.map(cp => {
                  const cfg = cloudConfigs.find(c => c.id === cp.id);
                  const isConfigured = cfg?.enabled && cfg?.apiKey;
                  return (
                    <div key={cp.id} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.5rem 0.75rem', background: 'var(--bg-base)', borderRadius: '6px', border: isConfigured ? `1px solid ${cp.color}30` : '1px solid var(--border-light)' }}>
                      <span>{cp.icon}</span>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontSize: '0.8rem', fontWeight: 600, color: isConfigured ? cp.color : 'var(--text-muted)' }}>{cp.name}</div>
                        <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)' }}>{cp.pricing}</div>
                      </div>
                      {isConfigured ? (
                        <button onClick={() => onSelect(`cloud:${cp.id}:${model.id}`)} style={{ padding: '0.25rem 0.5rem', borderRadius: '4px', fontSize: '0.7rem', fontWeight: 600, background: `${cp.color}15`, color: cp.color, border: `1px solid ${cp.color}30`, cursor: 'pointer' }}>
                          Use via {cp.name}
                        </button>
                      ) : (
                        <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)', fontStyle: 'italic' }}>Add API key in Setup</span>
                      )}
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

/* ═══════════ Compact Catalog Card ═══════════ */
function CatalogCard({ model, isSelected, onClick }: { model: OllamaModelEntry; isSelected: boolean; onClick: () => void }) {
  const { installedModels, pullingModels, cloudConfigs } = useGateway();
  const score = getModelScore(model);
  const isInstalled = installedModels.includes(model.id);
  const pullProgress = pullingModels[model.id] || 0;
  const isPulling = pullProgress > 0 && pullProgress < 100;
  const cloudProviders = getCloudProvidersForModel(model.id);
  const hasCloud = cloudProviders.some(cp => {
    const cfg = cloudConfigs.find(c => c.id === cp.id);
    return cfg?.enabled && cfg?.apiKey;
  });

  const topMetric = Object.entries(model.metrics)
    .filter(([, v]) => v > 0)
    .sort(([, a], [, b]) => b - a)[0];
  const topCfg = topMetric ? METRIC_CONFIG[topMetric[0]] : null;

  return (
    <div onClick={onClick} className="glass-panel" style={{
      padding: '1rem', cursor: 'pointer',
      borderLeft: `3px solid ${isInstalled ? '#00ff66' : getScoreColor(score)}`,
      outline: isSelected ? `1px solid ${getScoreColor(score)}` : 'none',
      transition: 'all 0.15s',
      position: 'relative',
    }}>
      {isPulling && (
        <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '2px', background: 'rgba(255,255,255,0.1)' }}>
          <div style={{ width: `${pullProgress}%`, height: '100%', background: 'var(--accent-primary)', transition: 'width 0.3s' }} />
        </div>
      )}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.35rem' }}>
        <div>
          <div style={{ fontWeight: 700, fontSize: '0.95rem', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            {model.name}
            {isInstalled && <Shield size={12} color="#00ff66" />}
            {hasCloud && <Cloud size={12} color="var(--accent-primary)" style={{ opacity: 0.8 }} />}
          </div>
          <div className="text-muted" style={{ fontSize: '0.7rem' }}>{model.provider} · {model.parameterSize}</div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
          <span style={{ fontSize: '1.2rem', fontWeight: 800, color: getScoreColor(score), fontFamily: 'monospace' }}>{score}</span>
          <span style={{ fontSize: '0.55rem', color: getScoreColor(score), fontWeight: 600 }}>{getScoreLabel(score)}</span>
        </div>
      </div>

      <div className="text-muted" style={{ fontSize: '0.75rem', lineHeight: 1.4, marginBottom: '0.5rem', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' as const, overflow: 'hidden' }}>
        {model.description}
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', gap: '0.25rem', flexWrap: 'wrap' }}>
          {model.tags.slice(0, 3).map(t => (
            <span key={t} style={{ padding: '0.05rem 0.3rem', background: `${tagColors[t] || '#888'}10`, color: tagColors[t] || '#888', borderRadius: '3px', fontSize: '0.6rem', fontWeight: 600, textTransform: 'uppercase' }}>{t}</span>
          ))}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', fontSize: '0.65rem' }}>
          {topCfg && <span>{topCfg.icon}</span>}
          <span style={{ fontFamily: 'monospace', color: 'var(--text-muted)' }}>{model.isCloudOnly ? 'CLOUD' : `${model.vramGB}GB VRAM`}</span>
          <span style={{ color: 'var(--border-light)' }}>·</span>
          <HardDrive size={10} color="var(--text-muted)" />
          <span style={{ fontFamily: 'monospace', color: 'var(--text-muted)' }}>{model.isCloudOnly ? 'N/A' : model.downloadSize}</span>
        </div>
      </div>
    </div>
  );
}

/* ═══════════ Fallback Chain Card ═══════════ */
function FallbackChainCard({ chain, onToggle, onEdit, allModelIds, allModels }: { chain: FallbackChain; onToggle: () => void; onEdit: (models: string[]) => void; allModelIds: string[]; allModels: any[] }) {
  const [expanded, setExpanded] = useState(false);
  const [addingModel, setAddingModel] = useState(false);
  const availableToAdd = allModelIds.filter(m => !chain.models.includes(m));
  const removeModel = (idx: number) => { if (chain.models.length <= 1) return; onEdit(chain.models.filter((_, i) => i !== idx)); };
  const moveModel = (idx: number, dir: -1 | 1) => { const n = idx + dir; if (n < 0 || n >= chain.models.length) return; const a = [...chain.models]; [a[idx], a[n]] = [a[n], a[idx]]; onEdit(a); };

  return (
    <div style={{ background: 'var(--bg-surface)', border: `1px solid ${expanded ? chain.color : 'var(--border-light)'}`, borderRadius: '8px', overflow: 'hidden', opacity: chain.enabled ? 1 : 0.5, transition: 'all 0.2s' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.85rem 1rem', cursor: 'pointer' }} onClick={() => setExpanded(!expanded)}>
        {expanded ? <ChevronDown size={14} color="var(--text-muted)" /> : <ChevronRight size={14} color="var(--text-muted)" />}
        <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: chain.color, boxShadow: `0 0 8px ${chain.color}40` }} />
        <div style={{ flex: 1 }}>
          <div style={{ fontWeight: 600, fontSize: '0.9rem', color: chain.color }}>{chain.name}</div>
          <div className="text-muted" style={{ fontSize: '0.7rem' }}>{chain.description}</div>
        </div>
        <span style={{ fontSize: '0.65rem', padding: '0.1rem 0.4rem', background: `${chain.color}15`, color: chain.color, borderRadius: '3px', fontWeight: 600 }}>{triggerLabels[chain.trigger]}</span>
        <button onClick={e => { e.stopPropagation(); onToggle(); }} style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', fontSize: '0.7rem', fontWeight: 600, color: chain.enabled ? '#00ff66' : '#ff003c', padding: '0.2rem 0.5rem', background: chain.enabled ? 'rgba(0,255,102,0.08)' : 'rgba(255,0,60,0.08)', borderRadius: '4px' }}>
          <Power size={10} /> {chain.enabled ? 'ON' : 'OFF'}
        </button>
      </div>
      <div style={{ padding: '0 1rem 0.75rem', display: 'flex', alignItems: 'center', gap: '0.25rem', flexWrap: 'wrap' }}>
        {chain.models.map((modelId, i) => (
          <div key={`${modelId}-${i}`} style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
            <span style={{ padding: '0.2rem 0.5rem', borderRadius: '4px', fontFamily: 'monospace', fontSize: '0.75rem', fontWeight: 600, background: i === 0 ? `${chain.color}15` : 'var(--bg-base)', color: i === 0 ? chain.color : 'var(--text-secondary)', border: i === 0 ? `1px solid ${chain.color}40` : '1px solid var(--border-light)' }}>
              {i === 0 && '★ '}{modelId}
            </span>
            {i < chain.models.length - 1 && <ArrowDown size={12} color="var(--text-muted)" style={{ transform: 'rotate(-90deg)' }} />}
          </div>
        ))}
      </div>
      {expanded && (
        <div style={{ borderTop: '1px solid var(--border-light)', padding: '1rem', background: 'rgba(0,0,0,0.1)' }}>
          <div style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '0.75rem', textTransform: 'uppercase' }}>Fallback Order</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
            {chain.models.map((modelId, i) => {
              const modelInfo = allModels.find((m: any) => m.id === modelId);
              return (
                <div key={`${modelId}-${i}`} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.5rem 0.75rem', background: 'var(--bg-surface)', border: '1px solid var(--border-light)', borderRadius: '6px' }}>
                  <GripVertical size={12} color="var(--text-muted)" />
                  <span style={{ width: '20px', height: '20px', borderRadius: '4px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.65rem', fontWeight: 700, background: i === 0 ? `${chain.color}20` : 'var(--bg-base)', color: i === 0 ? chain.color : 'var(--text-muted)' }}>{i + 1}</span>
                  <span style={{ flex: 1, fontFamily: 'monospace', fontSize: '0.85rem', fontWeight: i === 0 ? 600 : 400, color: i === 0 ? chain.color : 'var(--text-primary)' }}>{modelId}</span>
                  {modelInfo && <span className="text-muted" style={{ fontSize: '0.7rem' }}>{modelInfo.provider} · ${modelInfo.costPer1k}/1k</span>}
                  <div style={{ display: 'flex', gap: '0.15rem' }}>
                    <button onClick={() => moveModel(i, -1)} disabled={i === 0} style={{ padding: '0.15rem 0.3rem', borderRadius: '3px', background: 'var(--bg-base)', color: i === 0 ? 'var(--border-light)' : 'var(--text-muted)', fontSize: '0.7rem' }}>↑</button>
                    <button onClick={() => moveModel(i, 1)} disabled={i === chain.models.length - 1} style={{ padding: '0.15rem 0.3rem', borderRadius: '3px', background: 'var(--bg-base)', color: i === chain.models.length - 1 ? 'var(--border-light)' : 'var(--text-muted)', fontSize: '0.7rem' }}>↓</button>
                  </div>
                  <button onClick={() => removeModel(i)} disabled={chain.models.length <= 1} style={{ color: chain.models.length <= 1 ? 'var(--border-light)' : '#ff003c', display: 'flex' }}><X size={13} /></button>
                </div>
              );
            })}
          </div>
          {addingModel ? (
            <div style={{ marginTop: '0.5rem', display: 'flex', gap: '0.5rem' }}>
              <select className="setup-input" style={{ margin: 0, flex: 1, fontSize: '0.8rem', padding: '0.4rem' }} onChange={e => { onEdit([...chain.models, e.target.value]); setAddingModel(false); }}>
                <option value="">Select model...</option>
                {availableToAdd.map(m => <option key={m} value={m}>{m}</option>)}
              </select>
              <button onClick={() => setAddingModel(false)} style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>Cancel</button>
            </div>
          ) : (
            <button onClick={() => setAddingModel(true)} style={{ marginTop: '0.5rem', width: '100%', padding: '0.4rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.35rem', fontSize: '0.8rem', color: 'var(--accent-primary)', background: 'var(--bg-base)', border: '1px dashed var(--border-light)', borderRadius: '6px', cursor: 'pointer' }}>
              <Plus size={13} /> Add Fallback Model
            </button>
          )}
        </div>
      )}
    </div>
  );
}

/* ═══════════ Token Meter ═══════════ */
function TokenMeter({ used, limit, theme }: { used: number; limit: number; theme: string }) {
  const pct = Math.min((used / limit) * 100, 100);
  const isNearLimit = pct > 85;
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', minWidth: '180px' }}>
      <div style={{ flex: 1, height: '6px', background: 'var(--bg-base)', borderRadius: '3px', overflow: 'hidden' }}>
        <div style={{ width: `${pct}%`, height: '100%', background: isNearLimit ? '#ff003c' : theme, borderRadius: '3px', transition: 'width 0.3s' }} />
      </div>
      <span style={{ fontSize: '0.7rem', fontFamily: 'monospace', color: isNearLimit ? '#ff003c' : 'var(--text-muted)', minWidth: '60px' }}>{pct.toFixed(0)}%</span>
    </div>
  );
}

/* ═══════════ Main Page ═══════════ */
export default function ModelsPage() {
  const { connected, setDefaultModel, availableModels, fallbackChains, agentRouting, setFallbackChains, setAvailableModels, checkOllama, ollamaOnline, installedModels } = useGateway();
  const [activeTab, setActiveTab] = useState<'recommend' | 'hub' | 'catalog' | 'chains' | 'routing'>('recommend');
  const [catalogSearch, setCatalogSearch] = useState('');
  const [catalogFilter, setCatalogFilter] = useState<string>('all');
  const [selectedCatalogModel, setSelectedCatalogModel] = useState<string | null>(null);
  const [showModelPicker, setShowModelPicker] = useState(false);

  // Hardware profile state
  const [hwProfile, setHwProfile] = useState<HardwareProfile | null>(() => loadHardwareProfile());
  const [hwMode, setHwMode] = useState<'auto' | 'preset' | 'manual'>('auto');
  const [manualRam, setManualRam] = useState(16);
  const [manualGpu, setManualGpu] = useState(8);
  const [manualCores, setManualCores] = useState(8);
  const [recFilter, setRecFilter] = useState<'all' | 'local' | 'cloud'>('all');
  const [showAllRecs, setShowAllRecs] = useState(false);

  // Compute recommendations
  const modelRecs = useMemo(() => hwProfile ? getModelRecommendations(hwProfile) : [], [hwProfile]);
  const agentRecs = useMemo(() => hwProfile ? getAgentRecommendations(hwProfile) : [], [hwProfile]);
  const optimalStack = useMemo(() => hwProfile && agentRecs.length > 0 ? analyzeOptimalStack(agentRecs, hwProfile) : null, [hwProfile, agentRecs]);

  // Auto-detect hardware on first load
  useEffect(() => {
    if (!hwProfile) {
      const detected = detectHardware();
      setHwProfile(detected);
      saveHardwareProfile(detected);
    }
  }, []);

  const applyPreset = (presetId: string) => {
    const preset = HARDWARE_PRESETS.find(p => p.id === presetId);
    if (preset) {
      const profile = profileFromPreset(preset);
      setHwProfile(profile);
      saveHardwareProfile(profile);
    }
  };

  const applyManual = () => {
    const profile = profileFromManual(manualRam, manualGpu, manualCores);
    setHwProfile(profile);
    saveHardwareProfile(profile);
  };

  const redetect = () => {
    const detected = detectHardware();
    setHwProfile(detected);
    saveHardwareProfile(detected);
    setHwMode('auto');
  };

  // Auto-detect Ollama on page load
  useEffect(() => {
    checkOllama();
    const interval = setInterval(checkOllama, 30000); // Re-check every 30s
    return () => clearInterval(interval);
  }, []);

  const allModelIds = availableModels.filter(m => m.enabled).map(m => m.id);
  const toggleChain = (name: string) => setFallbackChains(fallbackChains.map(c => c.name === name ? { ...c, enabled: !c.enabled } : c));
  const updateChainModels = (name: string, newModels: string[]) => setFallbackChains(fallbackChains.map(c => c.name === name ? { ...c, models: newModels } : c));
  const toggleModel = (id: string) => setAvailableModels(availableModels.map(m => m.id === id ? { ...m, enabled: !m.enabled } : m));

  const activeOverrides = agentRouting.filter(r => r.fallbackCount > 0);

  // Filter catalog
  const filteredCatalog = OLLAMA_CATALOG.filter(m => {
    const matchesSearch = catalogSearch === '' ||
      m.name.toLowerCase().includes(catalogSearch.toLowerCase()) ||
      m.provider.toLowerCase().includes(catalogSearch.toLowerCase()) ||
      m.family.toLowerCase().includes(catalogSearch.toLowerCase()) ||
      m.description.toLowerCase().includes(catalogSearch.toLowerCase());
    const matchesFilter = catalogFilter === 'all' || m.tags.includes(catalogFilter as any);
    return matchesSearch && matchesFilter;
  }).sort((a, b) => getModelScore(b) - getModelScore(a));

  const selectedDetail = selectedCatalogModel ? OLLAMA_CATALOG.find(m => m.id === selectedCatalogModel) : null;

  const handleSelectAsDefault = (id: string) => {
    setDefaultModel(id);
    console.log('[OpenClaw] Default model set to:', id);
  };

  const tabStyle = (tab: string) => ({
    padding: '0.5rem 1.25rem', fontSize: '0.85rem', fontWeight: 600 as const, cursor: 'pointer',
    borderBottom: `2px solid ${activeTab === tab ? 'var(--accent-primary)' : 'transparent'}`,
    color: activeTab === tab ? 'var(--accent-primary)' : 'var(--text-muted)',
    background: 'transparent', border: 'none', transition: 'all 0.15s',
  });

  return (
    <div className="content-area" style={{ display: 'flex', flexDirection: 'column', gap: '1rem', height: '100%' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <h1 style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.25rem' }}><Box /> Model Manager</h1>
          <p className="text-muted">Browse Ollama models, configure fallback chains, and monitor autorouting.</p>
        </div>
        {availableModels.length > 0 && (
          <button className="btn-primary" onClick={() => setShowModelPicker(!showModelPicker)} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Settings size={14} /> Model Picker
          </button>
        )}
      </div>

      {/* Model picker (connected models) */}
      {showModelPicker && availableModels.length > 0 && (
        <div className="glass-panel" style={{ padding: '1rem', animation: 'fadeIn 0.15s ease-out' }}>
          <div style={{ fontWeight: 600, fontSize: '0.9rem', marginBottom: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Shield size={16} color="var(--accent-primary)" /> Connected Models — toggle to enable/disable
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '0.5rem' }}>
            {availableModels.map(m => (
              <div key={m.id} onClick={() => toggleModel(m.id)} style={{
                display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.65rem 0.85rem',
                background: m.enabled ? 'var(--bg-surface)' : 'var(--bg-base)',
                border: `1px solid ${m.enabled ? 'rgba(0,240,255,0.15)' : 'var(--border-light)'}`,
                borderRadius: '6px', cursor: 'pointer', opacity: m.enabled ? 1 : 0.5, transition: 'all 0.15s',
              }}>
                <div style={{ width: '14px', height: '14px', borderRadius: '3px', flexShrink: 0, background: m.enabled ? '#00f0ff' : 'transparent', border: `2px solid ${m.enabled ? '#00f0ff' : 'var(--border-light)'}` }} />
                <div style={{ flex: 1 }}>
                  <div style={{ fontFamily: 'monospace', fontSize: '0.85rem', fontWeight: 600, color: m.enabled ? 'var(--text-primary)' : 'var(--text-muted)' }}>{m.id}</div>
                  <div className="text-muted" style={{ fontSize: '0.65rem' }}>{m.provider} · {m.maxTokens.toLocaleString()} ctx</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Overrides banner */}
      {activeOverrides.length > 0 && (
        <div style={{ padding: '0.75rem 1rem', background: 'rgba(255,170,0,0.06)', border: '1px solid rgba(255,170,0,0.15)', borderRadius: '6px', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <RefreshCw size={16} color="#ffaa00" />
          <span style={{ fontSize: '0.85rem', color: '#ffaa00', fontWeight: 600 }}>{activeOverrides.length} agent(s) using fallback models</span>
          <span className="text-muted" style={{ fontSize: '0.8rem' }}>— {activeOverrides.map(a => a.agent).join(', ')} exceeded token limits.</span>
        </div>
      )}

      {/* Tab navigation */}
      <div style={{ display: 'flex', borderBottom: '1px solid var(--border-light)' }}>
        <button style={tabStyle('recommend')} onClick={() => setActiveTab('recommend')}>
          <span style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}><Target size={14} /> Recommended For You</span>
        </button>
        <button style={tabStyle('hub')} onClick={() => setActiveTab('hub')}>
          <span style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}><Download size={14} /> Model Hub</span>
        </button>
        <button style={tabStyle('catalog')} onClick={() => setActiveTab('catalog')}>
          <span style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}><Download size={14} /> Ollama Catalog ({OLLAMA_CATALOG.length})</span>
        </button>
        <button style={tabStyle('chains')} onClick={() => setActiveTab('chains')}>
          <span style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}><RefreshCw size={14} /> Fallback Chains ({fallbackChains.length})</span>
        </button>
        <button style={tabStyle('routing')} onClick={() => setActiveTab('routing')}>
          <span style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}><Bot size={14} /> Agent Routing ({agentRouting.length})</span>
        </button>
      </div>

      {/* Tab content */}
      <div style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
        {/* ═══ HUB TAB ═══ */}
        {activeTab === 'hub' && (
          <div style={{ flex: 1, overflowY: 'auto', padding: '1rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div style={{ padding: '2.5rem', textAlign: 'center', background: 'var(--bg-surface)', borderRadius: '8px', border: '1px dashed var(--border-light)' }}>
              <Download size={36} color="var(--primary-color)" style={{ marginBottom: '1rem' }} />
              <h2 style={{ margin: '0 0 0.5rem 0' }}>1-Click Model Hub</h2>
              <p className="text-muted" style={{ marginBottom: '1.5rem' }}>Search and download models directly from Ollama or HuggingFace to your local machine.</p>
              
              <div style={{ display: 'flex', gap: '0.5rem', maxWidth: '500px', margin: '0 auto' }}>
                <input type="text" className="setup-input" placeholder="Search models (e.g. llama3, mixtral)..." style={{ flex: 1, margin: 0 }} />
                <button className="btn-primary" style={{ padding: '0.5rem 1.5rem', whiteSpace: 'nowrap' }} onClick={() => alert('Mock: Downloading model...')}>
                  Search & Install
                </button>
              </div>
            </div>
            
            <div style={{ marginTop: '1rem' }}>
              <h3 style={{ fontSize: '0.9rem', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}><Star size={16} color="#ffaa00" /> Trending on Hub</h3>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '1rem' }}>
                {['mistral-nemo:12b', 'qwen2.5:14b', 'gemma2:9b'].map(m => (
                   <div key={m} className="glass-panel" style={{ padding: '1.25rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                     <div>
                       <div style={{ fontWeight: 700, fontSize: '1.05rem', marginBottom: '0.2rem' }}>{m}</div>
                       <div className="text-muted" style={{ fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                         <HardDrive size={12} /> 4.2 GB <span style={{ color: 'var(--border-light)' }}>|</span> 800K Downloads
                       </div>
                     </div>
                     <button className="btn-primary" onClick={() => alert(`Mock: Pulling ${m}`)} style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem', background: 'var(--bg-surface)', color: 'var(--primary-color)', border: '1px solid var(--primary-color)' }}>
                       <Download size={14} style={{ marginRight: '0.3rem', verticalAlign: 'middle' }}/> Install
                     </button>
                   </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ═══ RECOMMENDATIONS TAB ═══ */}
        {activeTab === 'recommend' && (
          <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '1.25rem', paddingBottom: '2rem' }}>

            {/* ── Hardware Profile Header ── */}
            <div className="glass-panel" style={{ padding: '1.25rem 1.5rem', background: hwProfile ? `linear-gradient(135deg, ${getDeviceClassColor(hwProfile.deviceClass)}04, ${getDeviceClassColor(hwProfile.deviceClass)}08)` : undefined, border: hwProfile ? `1px solid ${getDeviceClassColor(hwProfile.deviceClass)}20` : undefined }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem' }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.25rem' }}>
                    <Monitor size={20} color={hwProfile ? getDeviceClassColor(hwProfile.deviceClass) : 'var(--text-muted)'} />
                    <h3 style={{ margin: 0, fontSize: '1.1rem' }}>Your Hardware Profile</h3>
                    {hwProfile && (
                      <span style={{ padding: '0.15rem 0.5rem', borderRadius: '4px', fontSize: '0.65rem', fontWeight: 700, background: `${getDeviceClassColor(hwProfile.deviceClass)}15`, color: getDeviceClassColor(hwProfile.deviceClass), textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                        {getDeviceClassIcon(hwProfile.deviceClass)} {hwProfile.deviceLabel}
                      </span>
                    )}
                  </div>
                  <p className="text-muted" style={{ fontSize: '0.8rem' }}>Recommendations are auto-tuned to your system specs.</p>
                </div>
                <div style={{ display: 'flex', gap: '0.35rem' }}>
                  {(['auto', 'preset', 'manual'] as const).map(mode => (
                    <button key={mode} onClick={() => { setHwMode(mode); if (mode === 'auto') redetect(); }} style={{
                      padding: '0.3rem 0.65rem', borderRadius: '4px', fontSize: '0.7rem', fontWeight: 600, cursor: 'pointer', transition: 'all 0.15s', textTransform: 'capitalize',
                      background: hwMode === mode ? 'var(--accent-primary)' : 'var(--bg-surface)',
                      color: hwMode === mode ? 'var(--bg-base)' : 'var(--text-muted)',
                      border: `1px solid ${hwMode === mode ? 'var(--accent-primary)' : 'var(--border-light)'}`,
                    }}>{mode === 'auto' ? '🔍 Auto-Detect' : mode === 'preset' ? '📋 Preset' : '✏️ Manual'}</button>
                  ))}
                </div>
              </div>

              {/* Detected Stats */}
              {hwProfile && hwMode === 'auto' && (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '1rem' }}>
                  {[
                    { label: 'System RAM', value: `${hwProfile.systemRamGB} GB`, icon: <HardDrive size={14} />, color: '#00f0ff' },
                    { label: 'GPU / Unified Memory', value: `${hwProfile.gpuMemoryGB} GB`, icon: <Cpu size={14} />, color: '#ff00ff' },
                    { label: 'CPU Cores', value: `${hwProfile.cpuCores}`, icon: <Zap size={14} />, color: '#ffaa00' },
                    { label: 'Device Class', value: hwProfile.deviceLabel, icon: <Monitor size={14} />, color: getDeviceClassColor(hwProfile.deviceClass) },
                  ].map(stat => (
                    <div key={stat.label} style={{ padding: '0.75rem', background: 'var(--bg-base)', borderRadius: '8px', border: '1px solid var(--border-light)' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '0.25rem' }}>
                        <span style={{ color: stat.color }}>{stat.icon}</span>
                        <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em', fontWeight: 600 }}>{stat.label}</span>
                      </div>
                      <div style={{ fontSize: '1.1rem', fontWeight: 700, color: stat.color, fontFamily: 'monospace' }}>{stat.value}</div>
                    </div>
                  ))}
                </div>
              )}
              {hwProfile?.isEstimate && hwMode === 'auto' && (
                <div style={{ marginTop: '0.75rem', padding: '0.5rem 0.75rem', borderRadius: '6px', background: 'rgba(255,170,0,0.06)', border: '1px solid rgba(255,170,0,0.15)', fontSize: '0.75rem', color: '#ffaa00', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <AlertCircle size={13} /> Values are estimates — select a preset or enter specs manually for better accuracy.
                </div>
              )}

              {/* Preset Selector */}
              {hwMode === 'preset' && (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '0.5rem' }}>
                  {HARDWARE_PRESETS.map(p => (
                    <button key={p.id} onClick={() => applyPreset(p.id)} style={{
                      padding: '0.75rem', borderRadius: '8px', cursor: 'pointer', transition: 'all 0.15s', textAlign: 'left',
                      background: hwProfile?.deviceLabel === p.name ? `${getDeviceClassColor(p.deviceClass)}10` : 'var(--bg-base)',
                      border: hwProfile?.deviceLabel === p.name ? `1px solid ${getDeviceClassColor(p.deviceClass)}40` : '1px solid var(--border-light)',
                    }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.2rem' }}>
                        <span>{p.icon}</span>
                        <span style={{ fontWeight: 600, fontSize: '0.8rem', color: hwProfile?.deviceLabel === p.name ? getDeviceClassColor(p.deviceClass) : 'var(--text-primary)' }}>{p.name}</span>
                      </div>
                      <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)' }}>{p.description}</div>
                    </button>
                  ))}
                </div>
              )}

              {/* Manual Input */}
              {hwMode === 'manual' && (
                <div style={{ display: 'flex', gap: '1rem', alignItems: 'flex-end' }}>
                  {[
                    { label: 'System RAM (GB)', value: manualRam, setter: setManualRam },
                    { label: 'GPU Memory (GB)', value: manualGpu, setter: setManualGpu },
                    { label: 'CPU Cores', value: manualCores, setter: setManualCores },
                  ].map(f => (
                    <div key={f.label} style={{ flex: 1 }}>
                      <label style={{ display: 'block', fontSize: '0.7rem', color: 'var(--text-muted)', marginBottom: '0.3rem', fontWeight: 600 }}>{f.label}</label>
                      <input type="number" className="setup-input" value={f.value}
                        onChange={e => f.setter(parseInt(e.target.value) || 0)}
                        style={{ margin: 0, fontSize: '0.95rem', fontFamily: 'monospace', fontWeight: 700, textAlign: 'center' }} />
                    </div>
                  ))}
                  <button onClick={applyManual} className="btn-primary" style={{ whiteSpace: 'nowrap', padding: '0.65rem 1.25rem' }}>
                    <Zap size={14} style={{ marginRight: '0.3rem', verticalAlign: 'middle' }} /> Apply
                  </button>
                </div>
              )}
            </div>

            {/* ── Optimal Agent Stack ── */}
            {optimalStack && hwProfile && (
              <div className="glass-panel" style={{ padding: '1.25rem 1.5rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1rem' }}>
                  <Zap size={18} color="#ff00ff" />
                  <div>
                    <h3 style={{ margin: 0, fontSize: '1rem' }}>Optimal Agent Stack</h3>
                    <p className="text-muted" style={{ fontSize: '0.75rem', margin: 0 }}>Your ideal multi-agent configuration based on available resources.</p>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '0.75rem', marginBottom: '1rem' }}>
                  <div style={{ padding: '0.75rem', background: 'var(--bg-base)', borderRadius: '8px', textAlign: 'center' }}>
                    <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#00ff66', fontFamily: 'monospace' }}>{optimalStack.localModels.length}</div>
                    <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)' }}>Local Models</div>
                  </div>
                  <div style={{ padding: '0.75rem', background: 'var(--bg-base)', borderRadius: '8px', textAlign: 'center' }}>
                    <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#00f0ff', fontFamily: 'monospace' }}>{optimalStack.cloudRequired.length}</div>
                    <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)' }}>Cloud Required</div>
                  </div>
                  <div style={{ padding: '0.75rem', background: 'var(--bg-base)', borderRadius: '8px', textAlign: 'center' }}>
                    <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#ffaa00', fontFamily: 'monospace' }}>{optimalStack.totalVRAMRequired} GB</div>
                    <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)' }}>Total VRAM Usage</div>
                  </div>
                  <div style={{ padding: '0.75rem', background: 'var(--bg-base)', borderRadius: '8px', textAlign: 'center' }}>
                    <div style={{ fontSize: '1.5rem', fontWeight: 800, color: optimalStack.fullyLocal ? '#00ff66' : '#ffaa00', fontFamily: 'monospace' }}>{optimalStack.fullyLocal ? '✓' : '~'}</div>
                    <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)' }}>{optimalStack.fullyLocal ? 'Fully Local' : 'Hybrid'}</div>
                  </div>
                </div>

                {/* VRAM Usage Bar */}
                <div style={{ marginBottom: '0.5rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.7rem', marginBottom: '0.25rem' }}>
                    <span className="text-muted">VRAM Utilization (concurrent agents)</span>
                    <span style={{ fontFamily: 'monospace', color: optimalStack.totalVRAMRequired > hwProfile.gpuMemoryGB ? '#ff003c' : '#00ff66' }}>
                      {optimalStack.totalVRAMRequired} / {hwProfile.gpuMemoryGB} GB
                    </span>
                  </div>
                  <div style={{ height: '8px', background: 'var(--bg-base)', borderRadius: '4px', overflow: 'hidden' }}>
                    <div style={{
                      width: `${Math.min((optimalStack.totalVRAMRequired / Math.max(hwProfile.gpuMemoryGB, 1)) * 100, 100)}%`,
                      height: '100%',
                      background: optimalStack.totalVRAMRequired > hwProfile.gpuMemoryGB
                        ? 'linear-gradient(90deg, #ff003c, #ffaa00)'
                        : `linear-gradient(90deg, #00ff6660, #00ff66)`,
                      borderRadius: '4px', transition: 'width 0.5s',
                    }} />
                  </div>
                  {optimalStack.totalVRAMRequired > hwProfile.gpuMemoryGB && (
                    <div style={{ fontSize: '0.65rem', color: '#ffaa00', marginTop: '0.3rem' }}>
                      ⚠ Running all agents concurrently exceeds VRAM — models will swap in/out or use cloud fallback.
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* ── Agent Role Recommendations ── */}
            {agentRecs.length > 0 && (
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.75rem' }}>
                  <Bot size={18} color="var(--accent-primary)" />
                  <h3 style={{ margin: 0, fontSize: '1rem' }}>Recommended Agents & Models</h3>
                  <span className="text-muted" style={{ fontSize: '0.75rem' }}>— Best model for each agent role on your hardware</span>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(330px, 1fr))', gap: '0.75rem' }}>
                  {agentRecs.map(rec => {
                    const score = getModelScore(rec.recommendedModel);
                    const catColors: Record<string, string> = {
                      coding: '#00f0ff', reasoning: '#ff00ff', chat: '#00ff66', creative: '#ffaa00',
                      'tool-use': '#3498db', vision: '#9b59b6', embedding: '#e67e22',
                    };
                    const catColor = catColors[rec.category] || '#00f0ff';
                    return (
                      <div key={rec.role} className="glass-panel" style={{
                        padding: '1.25rem', borderLeft: `3px solid ${catColor}`,
                        background: `linear-gradient(135deg, ${catColor}03, ${catColor}06)`,
                        transition: 'all 0.2s',
                      }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.5rem' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <span style={{ fontSize: '1.4rem' }}>{rec.icon}</span>
                            <div>
                              <div style={{ fontWeight: 700, fontSize: '0.95rem', color: catColor }}>{rec.role}</div>
                              <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{rec.description}</div>
                            </div>
                          </div>
                          <span style={{ fontSize: '0.6rem', padding: '0.1rem 0.35rem', borderRadius: '3px', background: `${catColor}15`, color: catColor, fontWeight: 700, textTransform: 'uppercase' }}>{rec.category}</span>
                        </div>

                        {/* Recommended Model */}
                        <div style={{ padding: '0.75rem', background: 'var(--bg-base)', borderRadius: '8px', border: `1px solid ${catColor}15`, marginBottom: '0.5rem' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.25rem' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                              <Star size={12} color={catColor} />
                              <span style={{ fontWeight: 700, fontSize: '0.9rem' }}>{rec.recommendedModel.name}</span>
                            </div>
                            <span style={{ fontSize: '1rem', fontWeight: 800, color: getScoreColor(score), fontFamily: 'monospace' }}>{score}</span>
                          </div>
                          <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginBottom: '0.35rem' }}>
                            {rec.recommendedModel.provider} · {rec.recommendedModel.parameterSize}
                            {!rec.recommendedModel.isCloudOnly && ` · ${rec.recommendedModel.vramGB}GB VRAM`}
                          </div>
                          <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)', lineHeight: 1.4 }}>{rec.reason}</div>
                        </div>

                        {/* Alternatives */}
                        {rec.alternativeModels.length > 0 && (
                          <div style={{ display: 'flex', gap: '0.3rem', flexWrap: 'wrap' }}>
                            <span style={{ fontSize: '0.6rem', color: 'var(--text-muted)', alignSelf: 'center', marginRight: '0.2rem' }}>Alts:</span>
                            {rec.alternativeModels.map(alt => (
                              <span key={alt.id} style={{ padding: '0.1rem 0.35rem', background: 'var(--bg-surface)', border: '1px solid var(--border-light)', borderRadius: '3px', fontSize: '0.6rem', color: 'var(--text-secondary)', fontFamily: 'monospace' }}>
                                {alt.name}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* ── Model Fitness Ranking ── */}
            {modelRecs.length > 0 && (
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <Target size={18} color="#ffaa00" />
                    <h3 style={{ margin: 0, fontSize: '1rem' }}>Full Model Fitness Ranking</h3>
                    <span className="text-muted" style={{ fontSize: '0.75rem' }}>— Every model scored for your hardware</span>
                  </div>
                  <div style={{ display: 'flex', gap: '0.25rem' }}>
                    {(['all', 'local', 'cloud'] as const).map(f => (
                      <button key={f} onClick={() => setRecFilter(f)} style={{
                        padding: '0.25rem 0.55rem', borderRadius: '4px', fontSize: '0.65rem', fontWeight: 600, cursor: 'pointer', textTransform: 'uppercase',
                        background: recFilter === f ? 'var(--accent-primary)' : 'var(--bg-surface)',
                        color: recFilter === f ? 'var(--bg-base)' : 'var(--text-muted)',
                        border: `1px solid ${recFilter === f ? 'var(--accent-primary)' : 'var(--border-light)'}`,
                      }}>{f === 'all' ? '🔍 All' : f === 'local' ? '💻 Local' : '☁️ Cloud'}</button>
                    ))}
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                  {modelRecs
                    .filter(r => {
                      if (recFilter === 'local') return r.runQuality !== 'cloud-only';
                      if (recFilter === 'cloud') return r.preferCloud || r.runQuality === 'cloud-only';
                      return true;
                    })
                    .slice(0, showAllRecs ? undefined : 15)
                    .map((rec, idx) => (
                      <div key={rec.model.id} style={{
                        display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.65rem 1rem',
                        background: idx < 3 ? `${getRunQualityColor(rec.runQuality)}04` : 'var(--bg-surface)',
                        border: `1px solid ${idx < 3 ? getRunQualityColor(rec.runQuality) + '20' : 'var(--border-light)'}`,
                        borderRadius: '8px', transition: 'all 0.15s',
                      }}>
                        {/* Rank */}
                        <span style={{
                          width: '28px', height: '28px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center',
                          fontSize: '0.7rem', fontWeight: 800, fontFamily: 'monospace',
                          background: idx < 3 ? `${getRunQualityColor(rec.runQuality)}15` : 'var(--bg-base)',
                          color: idx < 3 ? getRunQualityColor(rec.runQuality) : 'var(--text-muted)',
                          border: idx < 3 ? `1px solid ${getRunQualityColor(rec.runQuality)}30` : '1px solid var(--border-light)',
                        }}>{idx + 1}</span>

                        {/* Model info */}
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <span style={{ fontWeight: 700, fontSize: '0.85rem' }}>{rec.model.name}</span>
                            <span style={{ fontSize: '0.6rem', color: 'var(--text-muted)' }}>{rec.model.provider} · {rec.model.parameterSize}</span>
                          </div>
                          <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{rec.reason}</div>
                        </div>

                        {/* Run Quality Badge */}
                        <span style={{
                          padding: '0.15rem 0.45rem', borderRadius: '4px', fontSize: '0.6rem', fontWeight: 700,
                          background: `${getRunQualityColor(rec.runQuality)}10`,
                          color: getRunQualityColor(rec.runQuality),
                          border: `1px solid ${getRunQualityColor(rec.runQuality)}20`,
                          whiteSpace: 'nowrap',
                        }}>{rec.runQuality === 'cloud-only' ? '☁️' : rec.runQuality === 'optimal' ? '🟢' : rec.runQuality === 'comfortable' ? '🔵' : '🟡'} {getRunQualityLabel(rec.runQuality)}</span>

                        {/* TPS estimate */}
                        {rec.estimatedTPS > 0 && (
                          <div style={{ textAlign: 'right', minWidth: '55px' }}>
                            <div style={{ fontSize: '0.9rem', fontWeight: 700, fontFamily: 'monospace', color: rec.estimatedTPS > 40 ? '#00ff66' : rec.estimatedTPS > 15 ? '#ffaa00' : '#ff003c' }}>
                              {rec.estimatedTPS}
                            </div>
                            <div style={{ fontSize: '0.55rem', color: 'var(--text-muted)' }}>tok/s est.</div>
                          </div>
                        )}

                        {/* Fit Score */}
                        <div style={{ textAlign: 'right', minWidth: '42px' }}>
                          <div style={{ fontSize: '1.1rem', fontWeight: 800, fontFamily: 'monospace', color: getScoreColor(rec.fitScore) }}>{rec.fitScore}</div>
                          <div style={{ fontSize: '0.55rem', color: 'var(--text-muted)' }}>fit</div>
                        </div>
                      </div>
                    ))}
                </div>

                {modelRecs.length > 15 && (
                  <button onClick={() => setShowAllRecs(!showAllRecs)} style={{
                    width: '100%', marginTop: '0.5rem', padding: '0.5rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.35rem',
                    fontSize: '0.8rem', color: 'var(--accent-primary)', background: 'var(--bg-surface)', border: '1px solid var(--border-light)', borderRadius: '6px', cursor: 'pointer',
                  }}>
                    {showAllRecs ? <><ChevronUp size={14} /> Show Top 15</> : <><ChevronDown size={14} /> Show All {modelRecs.length} Models</>}
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {/* ═══ CATALOG TAB ═══ */}
        {activeTab === 'catalog' && (
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '1rem', minHeight: 0 }}>
            {/* Ollama Status Banner */}
            {!ollamaOnline && (
              <div style={{ padding: '0.75rem 1rem', background: 'rgba(255,170,0,0.06)', border: '1px solid rgba(255,170,0,0.15)', borderRadius: '6px', display: 'flex', alignItems: 'center', gap: '0.75rem', animation: 'fadeIn 0.2s ease-out' }}>
                <AlertCircle size={16} color="#ffaa00" />
                <div style={{ flex: 1 }}>
                  <span style={{ fontSize: '0.85rem', color: '#ffaa00', fontWeight: 600 }}>Ollama is offline</span>
                  <p className="text-muted" style={{ fontSize: '0.75rem', margin: '0.1rem 0 0' }}>Local model downloads are disabled. Start <code style={{ background: 'var(--bg-base)', padding: '0.05rem 0.2rem', borderRadius: '3px' }}>ollama serve</code> to enable local inference.</p>
                </div>
                <button onClick={checkOllama} style={{ padding: '0.35rem 0.75rem', background: 'rgba(255,170,0,0.1)', color: '#ffaa00', borderRadius: '4px', fontSize: '0.7rem', fontWeight: 600, border: 'none', cursor: 'pointer' }}>
                  <RefreshCw size={12} style={{ marginRight: '0.4rem', verticalAlign: 'middle' }} /> Retry Detection
                </button>
              </div>
            )}

            {/* Installed Models Quick Info */}
            {ollamaOnline && installedModels.length > 0 && (
              <div style={{ padding: '0.65rem 1rem', background: 'rgba(0,255,102,0.04)', border: '1px solid rgba(0,255,102,0.1)', borderRadius: '6px', display: 'flex', alignItems: 'center', gap: '0.75rem', fontSize: '0.8rem' }}>
                <Shield size={14} color="#00ff66" />
                <span style={{ color: '#00ff66', fontWeight: 600 }}>{installedModels.length} Local Models Installed</span>
                <div style={{ display: 'flex', gap: '0.35rem' }}>
                  {installedModels.slice(0, 5).map(m => (
                    <span key={m} style={{ padding: '0.05rem 0.35rem', background: 'var(--bg-base)', borderRadius: '3px', fontSize: '0.65rem', color: 'var(--text-muted)', border: '1px solid var(--border-light)' }}>{m}</span>
                  ))}
                  {installedModels.length > 5 && <span className="text-muted" style={{ fontSize: '0.65rem' }}>+{installedModels.length - 5} more</span>}
                </div>
              </div>
            )}

            {/* Search + filter bar */}
            <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', flexWrap: 'wrap' }}>
              <div style={{ position: 'relative', flex: 1, minWidth: '240px' }}>
                <Search size={14} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                <input
                  placeholder="Search models by name, provider, or description..."
                  value={catalogSearch} onChange={e => setCatalogSearch(e.target.value)}
                  style={{ width: '100%', padding: '0.5rem 0.75rem 0.5rem 2rem', borderRadius: '6px', background: 'var(--bg-surface)', border: '1px solid var(--border-light)', color: 'var(--text-primary)', fontSize: '0.85rem', outline: 'none' }}
                />
              </div>
              <div style={{ display: 'flex', gap: '0.25rem', flexWrap: 'wrap' }}>
                {['all', 'coding', 'reasoning', 'chat', 'fast', 'vision', 'multilingual', 'embedding', 'small', 'large'].map(tag => (
                  <button key={tag} onClick={() => setCatalogFilter(tag)} style={{
                    padding: '0.3rem 0.6rem', borderRadius: '4px', fontSize: '0.7rem', fontWeight: 600,
                    cursor: 'pointer', transition: 'all 0.1s', textTransform: 'uppercase',
                    background: catalogFilter === tag ? (tagColors[tag] || 'var(--accent-primary)') + '15' : 'var(--bg-surface)',
                    color: catalogFilter === tag ? tagColors[tag] || 'var(--accent-primary)' : 'var(--text-muted)',
                    border: `1px solid ${catalogFilter === tag ? (tagColors[tag] || 'var(--accent-primary)') + '40' : 'var(--border-light)'}`,
                  }}>{tag === 'all' ? '🔍 All' : tag}</button>
                ))}
              </div>
            </div>

            {/* Results  */}
            <div style={{ flex: 1, display: 'flex', gap: '1rem', minHeight: 0 }}>
              <div style={{ flex: 1, overflowY: 'auto', display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '0.75rem', alignContent: 'start' }}>
                {filteredCatalog.map(m => (
                  <CatalogCard key={m.id} model={m} isSelected={selectedCatalogModel === m.id}
                    onClick={() => setSelectedCatalogModel(m.id === selectedCatalogModel ? null : m.id)} />
                ))}
                {filteredCatalog.length === 0 && (
                  <div style={{ gridColumn: '1 / -1', padding: '3rem', textAlign: 'center' }}>
                    <p className="text-muted" style={{ fontSize: '0.9rem' }}>No models match your search.</p>
                  </div>
                )}
              </div>
              {selectedDetail && <ModelDetailCard model={selectedDetail} onClose={() => setSelectedCatalogModel(null)} onSelect={handleSelectAsDefault} />}
            </div>
          </div>
        )}

        {/* ═══ CHAINS TAB ═══ */}
        {activeTab === 'chains' && (
          <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {fallbackChains.length === 0 ? (
              <EmptyState icon={RefreshCw} title="No fallback chains" description="Fallback chains will appear when configured on a connected gateway." connected={connected} />
            ) : fallbackChains.map(chain => (
              <FallbackChainCard key={chain.name} chain={chain} allModelIds={allModelIds} allModels={availableModels}
                onToggle={() => toggleChain(chain.name)} onEdit={(newModels) => updateChainModels(chain.name, newModels)} />
            ))}
          </div>
        )}

        {/* ═══ ROUTING TAB ═══ */}
        {activeTab === 'routing' && (
          <div style={{ flex: 1, overflowY: 'auto' }}>
            {agentRouting.length === 0 ? (
              <EmptyState icon={Bot} title="No routing data" description="Agent routing status will appear when agents are active on a connected gateway." connected={connected} />
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {agentRouting.map(agent => {
                  const chainInfo = fallbackChains.find(c => c.name === agent.chain);
                  const isFallback = agent.fallbackCount > 0;
                  const chainModels = chainInfo?.models || [];
                  const activeIdx = chainModels.indexOf(agent.currentModel);
                  return (
                    <div key={agent.agent} className="glass-panel" style={{ padding: '1rem 1.25rem' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                        <div>
                          <span style={{ fontWeight: 600, fontSize: '0.9rem', color: agent.theme }}>{agent.agent}</span>
                          <span className="text-muted" style={{ fontSize: '0.75rem', marginLeft: '0.5rem' }}>Chain: <strong style={{ color: chainInfo?.color }}>{agent.chain}</strong></span>
                        </div>
                        {isFallback && <span style={{ fontSize: '0.65rem', fontWeight: 600, padding: '0.1rem 0.4rem', borderRadius: '3px', background: 'rgba(255,170,0,0.1)', color: '#ffaa00' }}>Fallback ×{agent.fallbackCount}</span>}
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.2rem', marginBottom: '0.5rem', flexWrap: 'wrap' }}>
                        {chainModels.map((m, i) => (
                          <div key={m} style={{ display: 'flex', alignItems: 'center', gap: '0.2rem' }}>
                            <span style={{ padding: '0.1rem 0.35rem', borderRadius: '3px', fontFamily: 'monospace', fontSize: '0.65rem', background: i === activeIdx ? `${agent.theme}20` : 'var(--bg-base)', color: i === activeIdx ? agent.theme : 'var(--text-muted)', fontWeight: i === activeIdx ? 700 : 400, border: i === activeIdx ? `1px solid ${agent.theme}40` : '1px solid transparent', textDecoration: i < activeIdx ? 'line-through' : 'none' }}>{m}</span>
                            {i < chainModels.length - 1 && <span style={{ color: 'var(--border-light)', fontSize: '0.6rem' }}>→</span>}
                          </div>
                        ))}
                      </div>
                      <TokenMeter used={agent.tokensUsed} limit={agent.tokenLimit} theme={agent.theme} />
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '0.2rem' }}>
                        <span className="text-muted" style={{ fontSize: '0.65rem', fontFamily: 'monospace' }}>{agent.tokensUsed.toLocaleString()} / {agent.tokenLimit.toLocaleString()} tok</span>
                        <span className="text-muted" style={{ fontSize: '0.65rem' }}>on <strong style={{ color: isFallback ? '#ffaa00' : agent.theme }}>{agent.currentModel}</strong></span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
