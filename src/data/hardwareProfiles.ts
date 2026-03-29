/**
 * Hardware Detection & Model Recommendation Engine
 *
 * Detects the user's available system resources (RAM, GPU memory,
 * CPU cores) via browser APIs and generates optimized model/agent
 * recommendations tailored to their hardware profile.
 */

import { OLLAMA_CATALOG, getModelScore, type OllamaModelEntry } from './ollamaCatalog';

/* ═══════════════════════════════════════════ */
/*  Hardware Profile Types                    */
/* ═══════════════════════════════════════════ */

export interface HardwareProfile {
  /** Detected system RAM in GB (0 = unknown) */
  systemRamGB: number;
  /** Estimated GPU/unified memory in GB (0 = unknown) */
  gpuMemoryGB: number;
  /** Logical CPU core count */
  cpuCores: number;
  /** Device type based on heuristics */
  deviceClass: 'ultra-low' | 'low' | 'mid' | 'high' | 'workstation' | 'server';
  /** Human-readable label */
  deviceLabel: string;
  /** Detection method used */
  detectionMethod: 'navigator-api' | 'manual' | 'preset';
  /** Whether the values are estimates vs exact */
  isEstimate: boolean;
}

export interface ModelRecommendation {
  model: OllamaModelEntry;
  /** How well this model fits the hardware (0-100) */
  fitScore: number;
  /** Reason for recommendation */
  reason: string;
  /** Whether the model will run comfortably, at capacity, or will struggle */
  runQuality: 'optimal' | 'comfortable' | 'tight' | 'cloud-only';
  /** Estimated tokens/second on this hardware */
  estimatedTPS: number;
  /** Whether user should prefer cloud for this model */
  preferCloud: boolean;
}

export interface AgentRecommendation {
  role: string;
  icon: string;
  description: string;
  recommendedModel: OllamaModelEntry;
  alternativeModels: OllamaModelEntry[];
  reason: string;
  category: 'coding' | 'reasoning' | 'chat' | 'creative' | 'tool-use' | 'vision' | 'embedding';
}

/* ═══════════════════════════════════════════ */
/*  Hardware Presets                           */
/* ═══════════════════════════════════════════ */

export interface HardwarePreset {
  id: string;
  name: string;
  icon: string;
  description: string;
  ramGB: number;
  gpuMemoryGB: number;
  cpuCores: number;
  deviceClass: HardwareProfile['deviceClass'];
}

export const HARDWARE_PRESETS: HardwarePreset[] = [
  { id: 'macbook-air-m1', name: 'MacBook Air M1', icon: '💻', description: '8GB unified memory, 8-core CPU', ramGB: 8, gpuMemoryGB: 8, cpuCores: 8, deviceClass: 'low' },
  { id: 'macbook-air-m2', name: 'MacBook Air M2', icon: '💻', description: '8–16GB unified memory, 8-core CPU', ramGB: 16, gpuMemoryGB: 16, cpuCores: 8, deviceClass: 'mid' },
  { id: 'macbook-air-m3', name: 'MacBook Air M3', icon: '💻', description: '16–24GB unified memory, 8-core CPU', ramGB: 24, gpuMemoryGB: 24, cpuCores: 8, deviceClass: 'mid' },
  { id: 'macbook-pro-m3-pro', name: 'MacBook Pro M3 Pro', icon: '🖥️', description: '18–36GB unified memory, 12-core CPU', ramGB: 36, gpuMemoryGB: 36, cpuCores: 12, deviceClass: 'high' },
  { id: 'macbook-pro-m3-max', name: 'MacBook Pro M3 Max', icon: '🖥️', description: '36–96GB unified memory, 16-core CPU', ramGB: 64, gpuMemoryGB: 64, cpuCores: 16, deviceClass: 'high' },
  { id: 'mac-studio-m2-ultra', name: 'Mac Studio M2 Ultra', icon: '🖥️', description: '64–192GB unified memory, 24-core CPU', ramGB: 128, gpuMemoryGB: 128, cpuCores: 24, deviceClass: 'workstation' },
  { id: 'mac-pro-m2-ultra', name: 'Mac Pro M2 Ultra', icon: '🗄️', description: '192GB unified memory, 24-core CPU', ramGB: 192, gpuMemoryGB: 192, cpuCores: 24, deviceClass: 'workstation' },
  { id: 'pc-budget', name: 'Budget PC (8GB GPU)', icon: '🎮', description: 'RTX 3060/4060 + 16GB RAM', ramGB: 16, gpuMemoryGB: 8, cpuCores: 8, deviceClass: 'low' },
  { id: 'pc-mid', name: 'Mid-range PC (12GB GPU)', icon: '🎮', description: 'RTX 3060 Ti/4070 + 32GB RAM', ramGB: 32, gpuMemoryGB: 12, cpuCores: 12, deviceClass: 'mid' },
  { id: 'pc-high', name: 'High-end PC (24GB GPU)', icon: '🎮', description: 'RTX 3090/4090 + 64GB RAM', ramGB: 64, gpuMemoryGB: 24, cpuCores: 16, deviceClass: 'high' },
  { id: 'server-a100', name: 'Server (A100 80GB)', icon: '🗄️', description: '1× A100 80GB + 256GB RAM', ramGB: 256, gpuMemoryGB: 80, cpuCores: 32, deviceClass: 'workstation' },
  { id: 'server-multi-gpu', name: 'Multi-GPU Server', icon: '🏗️', description: '4× A100/H100 + 512GB+ RAM', ramGB: 512, gpuMemoryGB: 320, cpuCores: 64, deviceClass: 'server' },
  { id: 'cloud-only', name: 'Cloud Only (No GPU)', icon: '☁️', description: 'Using cloud providers exclusively', ramGB: 4, gpuMemoryGB: 0, cpuCores: 4, deviceClass: 'ultra-low' },
];

/* ═══════════════════════════════════════════ */
/*  Hardware Detection                        */
/* ═══════════════════════════════════════════ */

export function detectHardware(): HardwareProfile {
  let systemRamGB = 0;
  let cpuCores = 4;
  let gpuMemoryGB = 0;
  let isEstimate = true;

  // navigator.deviceMemory gives RAM in GB (rounded to power of 2)
  if ('deviceMemory' in navigator) {
    systemRamGB = (navigator as any).deviceMemory;
  }

  // navigator.hardwareConcurrency gives logical CPU cores
  if (navigator.hardwareConcurrency) {
    cpuCores = navigator.hardwareConcurrency;
  }

  // GPU detection via WebGL
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (gl) {
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      if (ext) {
        const renderer = gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '';
        gpuMemoryGB = estimateGPUMemory(renderer, systemRamGB, cpuCores);
      }
    }
  } catch {
    // Fallback: estimate from RAM and cores
  }

  // If we couldn't detect RAM, estimate from cores
  if (systemRamGB === 0) {
    systemRamGB = estimateRAMFromCores(cpuCores);
  }

  // If GPU memory is still unknown, estimate for Apple Silicon
  if (gpuMemoryGB === 0) {
    gpuMemoryGB = estimateUnifiedMemory(systemRamGB, cpuCores);
  }

  const deviceClass = classifyDevice(systemRamGB, gpuMemoryGB);

  return {
    systemRamGB,
    gpuMemoryGB,
    cpuCores,
    deviceClass,
    deviceLabel: getDeviceLabel(deviceClass),
    detectionMethod: 'navigator-api',
    isEstimate,
  };
}

export function profileFromPreset(preset: HardwarePreset): HardwareProfile {
  return {
    systemRamGB: preset.ramGB,
    gpuMemoryGB: preset.gpuMemoryGB,
    cpuCores: preset.cpuCores,
    deviceClass: preset.deviceClass,
    deviceLabel: preset.name,
    detectionMethod: 'preset',
    isEstimate: false,
  };
}

export function profileFromManual(ramGB: number, gpuGB: number, cores: number): HardwareProfile {
  return {
    systemRamGB: ramGB,
    gpuMemoryGB: gpuGB,
    cpuCores: cores,
    deviceClass: classifyDevice(ramGB, gpuGB),
    deviceLabel: `Custom (${ramGB}GB RAM, ${gpuGB}GB GPU)`,
    detectionMethod: 'manual',
    isEstimate: false,
  };
}

/* ═══════════════════════════════════════════ */
/*  Recommendation Engine                     */
/* ═══════════════════════════════════════════ */

export function getModelRecommendations(profile: HardwareProfile): ModelRecommendation[] {
  return OLLAMA_CATALOG
    .filter(m => !m.tags.includes('embedding')) // Exclude embedding models from main recs
    .map(model => scoreModel(model, profile))
    .sort((a, b) => b.fitScore - a.fitScore);
}

function scoreModel(model: OllamaModelEntry, hw: HardwareProfile): ModelRecommendation {
  const qualityScore = getModelScore(model);
  let fitScore = 0;
  let reason = '';
  let runQuality: ModelRecommendation['runQuality'] = 'optimal';
  let preferCloud = false;
  let estimatedTPS = 0;

  if (model.isCloudOnly) {
    fitScore = Math.round(qualityScore * 0.85); // Cloud models are slightly disfavored for local recs
    reason = `Cloud-only model. Requires a cloud provider (OpenRouter, Groq, etc.)`;
    runQuality = 'cloud-only';
    preferCloud = true;
    estimatedTPS = 80; // Typical cloud speed
  } else {
    const vramAvailable = hw.gpuMemoryGB;
    const ramAvailable = hw.systemRamGB;
    const vramNeeded = model.vramGB;
    const ramNeeded = model.minRamGB;

    // How well does this model fit the hardware?
    const vramRatio = vramAvailable / Math.max(vramNeeded, 0.5);
    const ramRatio = ramAvailable / Math.max(ramNeeded, 1);

    if (vramRatio >= 1.5 && ramRatio >= 1.3) {
      // Comfortably fits
      runQuality = 'optimal';
      const headroomBonus = Math.min(vramRatio * 10, 20);
      fitScore = Math.round(qualityScore * 0.9 + headroomBonus);
      reason = `Runs optimally on your hardware. ${vramNeeded}GB VRAM needed, ${vramAvailable}GB available.`;
      estimatedTPS = estimateTokensPerSecond(model, hw, 'optimal');
    } else if (vramRatio >= 1.0 && ramRatio >= 1.0) {
      // Fits but snug
      runQuality = 'comfortable';
      fitScore = Math.round(qualityScore * 0.8);
      reason = `Fits your hardware but uses most available memory. ${vramNeeded}GB of ${vramAvailable}GB VRAM.`;
      estimatedTPS = estimateTokensPerSecond(model, hw, 'comfortable');
    } else if (ramRatio >= 0.8) {
      // Can run with CPU offloading
      runQuality = 'tight';
      fitScore = Math.round(qualityScore * 0.5);
      reason = `Runs with CPU offloading — slower but functional. ${vramNeeded}GB VRAM needed, ${vramAvailable}GB available.`;
      preferCloud = true;
      estimatedTPS = estimateTokensPerSecond(model, hw, 'tight');
    } else {
      // Too large for local
      runQuality = 'cloud-only';
      fitScore = Math.round(qualityScore * 0.2);
      reason = `Too large for local hardware. Requires ${vramNeeded}GB VRAM and ${ramNeeded}GB RAM. Use via cloud provider.`;
      preferCloud = true;
      estimatedTPS = 0;
    }
  }

  return { model, fitScore: Math.min(fitScore, 100), reason, runQuality, estimatedTPS, preferCloud };
}

function estimateTokensPerSecond(
  model: OllamaModelEntry,
  hw: HardwareProfile,
  quality: 'optimal' | 'comfortable' | 'tight'
): number {
  // Rough heuristic based on model efficiency, VRAM headroom, and device class
  const baseSpeed = model.metrics.speed; // 0-100
  const deviceMultiplier = {
    'ultra-low': 0.3,
    'low': 0.5,
    'mid': 0.7,
    'high': 1.0,
    'workstation': 1.3,
    'server': 1.8,
  }[hw.deviceClass];

  const qualityMultiplier = { optimal: 1.0, comfortable: 0.75, tight: 0.3 }[quality];

  // Scale: 100 speed → ~80 TPS on high-end, ~40 on mid, etc.
  return Math.round((baseSpeed / 100) * 80 * deviceMultiplier * qualityMultiplier);
}

/* ═══════════════════════════════════════════ */
/*  Agent Role Recommendations                */
/* ═══════════════════════════════════════════ */

export function getAgentRecommendations(profile: HardwareProfile): AgentRecommendation[] {
  const allRecs = getModelRecommendations(profile);

  // Helper to pick best model for a category
  const pickBest = (
    filter: (m: OllamaModelEntry) => boolean,
    preferLocal: boolean = true
  ): { best: OllamaModelEntry; alts: OllamaModelEntry[] } => {
    let candidates = allRecs
      .filter(r => filter(r.model))
      .sort((a, b) => {
        // Prefer models that actually run locally, then by fitScore
        if (preferLocal) {
          const aLocal = a.runQuality !== 'cloud-only' ? 1 : 0;
          const bLocal = b.runQuality !== 'cloud-only' ? 1 : 0;
          if (aLocal !== bLocal) return bLocal - aLocal;
        }
        return b.fitScore - a.fitScore;
      });

    if (candidates.length === 0) {
      // Fallback to any model
      candidates = allRecs.sort((a, b) => b.fitScore - a.fitScore);
    }

    return {
      best: candidates[0].model,
      alts: candidates.slice(1, 4).map(r => r.model),
    };
  };

  const roles: AgentRecommendation[] = [];

  // 1. Lead Coder Agent
  const coder = pickBest(m => m.metrics.coding >= 80 && !m.tags.includes('embedding'));
  roles.push({
    role: 'Lead Coder',
    icon: '💻',
    description: 'Handles code generation, reviews, debugging, and multi-file refactoring.',
    recommendedModel: coder.best,
    alternativeModels: coder.alts,
    reason: `Optimized for coding quality (${coder.best.metrics.coding}/100) on your ${profile.deviceLabel}.`,
    category: 'coding',
  });

  // 2. Reasoning / Planner Agent
  const reasoner = pickBest(m => m.metrics.reasoning >= 85 && !m.tags.includes('embedding'));
  roles.push({
    role: 'Strategic Planner',
    icon: '🧠',
    description: 'Complex reasoning, planning, problem decomposition, and strategic decisions.',
    recommendedModel: reasoner.best,
    alternativeModels: reasoner.alts,
    reason: `Top reasoning score (${reasoner.best.metrics.reasoning}/100) within your hardware budget.`,
    category: 'reasoning',
  });

  // 3. Fast Chat Agent
  const chat = pickBest(m => m.metrics.speed >= 75 && m.metrics.instruction >= 60 && !m.tags.includes('embedding'));
  roles.push({
    role: 'Fast Responder',
    icon: '⚡',
    description: 'Quick chat interactions, simple Q&A, and rapid-fire tasks.',
    recommendedModel: chat.best,
    alternativeModels: chat.alts,
    reason: `Fastest model (${chat.best.metrics.speed}/100 speed) that fits your hardware.`,
    category: 'chat',
  });

  // 4. Creative Writer
  const creative = pickBest(m => m.metrics.creativity >= 70 && !m.tags.includes('embedding'));
  roles.push({
    role: 'Creative Writer',
    icon: '✨',
    description: 'Creative writing, brainstorming, marketing copy, and narrative generation.',
    recommendedModel: creative.best,
    alternativeModels: creative.alts,
    reason: `Highest creativity score (${creative.best.metrics.creativity}/100) runnable locally.`,
    category: 'creative',
  });

  // 5. Tool / Function Calling Agent
  const toolUser = pickBest(m => m.metrics.instruction >= 85 && m.capabilities.some(c => c.toLowerCase().includes('tool') || c.toLowerCase().includes('function')) && !m.tags.includes('embedding'));
  roles.push({
    role: 'Tool Orchestrator',
    icon: '🔧',
    description: 'API calls, function calling, structured output, and tool-use workflows.',
    recommendedModel: toolUser.best,
    alternativeModels: toolUser.alts,
    reason: `Best tool/instruction following (${toolUser.best.metrics.instruction}/100) for your specs.`,
    category: 'tool-use',
  });

  // 6. Vision Agent
  const vision = pickBest(m => m.tags.includes('vision') && !m.tags.includes('embedding'));
  roles.push({
    role: 'Vision Analyst',
    icon: '👁️',
    description: 'Image analysis, OCR, diagram understanding, and visual Q&A.',
    recommendedModel: vision.best,
    alternativeModels: vision.alts,
    reason: `Best vision-capable model for your hardware profile.`,
    category: 'vision',
  });

  // 7. Embedding Agent
  const embedder = pickBest(m => m.tags.includes('embedding'), false);
  roles.push({
    role: 'RAG Embedder',
    icon: '🔍',
    description: 'Semantic search, document embedding, and retrieval-augmented generation.',
    recommendedModel: embedder.best,
    alternativeModels: embedder.alts,
    reason: `Lightweight embedding model — always runs locally.`,
    category: 'embedding',
  });

  return roles;
}

/* ═══════════════════════════════════════════ */
/*  Optimal Agent Stack                       */
/* ═══════════════════════════════════════════ */

export interface OptimalStack {
  /** Total VRAM required to run all agents concurrently */
  totalVRAMRequired: number;
  /** Total RAM required */
  totalRAMRequired: number;
  /** Whether this stack can run fully locally */
  fullyLocal: boolean;
  /** Models that must use cloud */
  cloudRequired: string[];
  /** Models that can run locally */
  localModels: string[];
  /** Unique model count (de-duped) */
  uniqueModelCount: number;
}

export function analyzeOptimalStack(recs: AgentRecommendation[], profile: HardwareProfile): OptimalStack {
  const uniqueModels = new Map<string, OllamaModelEntry>();
  recs.forEach(r => {
    if (!uniqueModels.has(r.recommendedModel.id)) {
      uniqueModels.set(r.recommendedModel.id, r.recommendedModel);
    }
  });

  let totalVRAM = 0;
  let totalRAM = 0;
  const cloudRequired: string[] = [];
  const localModels: string[] = [];

  uniqueModels.forEach((model, id) => {
    if (model.isCloudOnly) {
      cloudRequired.push(id);
    } else if (model.vramGB > profile.gpuMemoryGB) {
      cloudRequired.push(id);
    } else {
      totalVRAM += model.vramGB;
      totalRAM += model.minRamGB;
      localModels.push(id);
    }
  });

  return {
    totalVRAMRequired: totalVRAM,
    totalRAMRequired: totalRAM,
    fullyLocal: cloudRequired.length === 0,
    cloudRequired,
    localModels,
    uniqueModelCount: uniqueModels.size,
  };
}

/* ═══════════════════════════════════════════ */
/*  Persistence                               */
/* ═══════════════════════════════════════════ */

const STORAGE_KEY = 'openclaw_hardware_profile';

export function saveHardwareProfile(profile: HardwareProfile): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
}

export function loadHardwareProfile(): HardwareProfile | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch { /* ignore */ }
  return null;
}

/* ═══════════════════════════════════════════ */
/*  Internal Helpers                          */
/* ═══════════════════════════════════════════ */

function estimateGPUMemory(renderer: string, ramGB: number, _cores: number): number {
  const r = renderer.toLowerCase();
  // Apple Silicon — unified memory = all RAM is GPU accessible
  if (r.includes('apple')) return ramGB;
  // NVIDIA discrete GPUs
  if (r.includes('4090')) return 24;
  if (r.includes('4080')) return 16;
  if (r.includes('4070')) return 12;
  if (r.includes('4060')) return 8;
  if (r.includes('3090')) return 24;
  if (r.includes('3080')) return 10;
  if (r.includes('3070')) return 8;
  if (r.includes('3060')) return 12;
  if (r.includes('a100')) return 80;
  if (r.includes('h100')) return 80;
  if (r.includes('a6000')) return 48;
  if (r.includes('a40')) return 48;
  // AMD
  if (r.includes('7900 xtx')) return 24;
  if (r.includes('7900 xt')) return 20;
  if (r.includes('7800 xt')) return 16;
  // Fallback
  return Math.max(Math.round(ramGB * 0.3), 4);
}

function estimateRAMFromCores(cores: number): number {
  if (cores >= 24) return 128;
  if (cores >= 16) return 64;
  if (cores >= 12) return 32;
  if (cores >= 8) return 16;
  return 8;
}

function estimateUnifiedMemory(ramGB: number, _cores: number): number {
  // On Apple Silicon, all RAM is unified
  if (navigator.platform?.includes('Mac') || navigator.userAgent?.includes('Mac')) {
    return ramGB;
  }
  // On other platforms, estimate from RAM
  return Math.max(Math.round(ramGB * 0.3), 4);
}

function classifyDevice(
  ramGB: number,
  gpuGB: number
): HardwareProfile['deviceClass'] {
  if (gpuGB >= 160 || ramGB >= 256) return 'server';
  if (gpuGB >= 48 || ramGB >= 128) return 'workstation';
  if (gpuGB >= 24 || (gpuGB >= 16 && ramGB >= 32)) return 'high';
  if (gpuGB >= 8 || (gpuGB >= 6 && ramGB >= 16)) return 'mid';
  if (gpuGB >= 4 || ramGB >= 8) return 'low';
  return 'ultra-low';
}

function getDeviceLabel(deviceClass: HardwareProfile['deviceClass']): string {
  return {
    'ultra-low': 'Ultra-Low End',
    'low': 'Entry Level',
    'mid': 'Mid-Range',
    'high': 'High-End',
    'workstation': 'Workstation',
    'server': 'Server-Grade',
  }[deviceClass];
}

/* ═══════════════════════════════════════════ */
/*  Display Helpers                           */
/* ═══════════════════════════════════════════ */

export function getDeviceClassColor(dc: HardwareProfile['deviceClass']): string {
  return {
    'ultra-low': '#ff003c',
    'low': '#ffaa00',
    'mid': '#00f0ff',
    'high': '#00ff66',
    'workstation': '#9b59b6',
    'server': '#ff00ff',
  }[dc];
}

export function getDeviceClassIcon(dc: HardwareProfile['deviceClass']): string {
  return {
    'ultra-low': '📱',
    'low': '💻',
    'mid': '🖥️',
    'high': '🎮',
    'workstation': '🗄️',
    'server': '🏗️',
  }[dc];
}

export function getRunQualityColor(q: ModelRecommendation['runQuality']): string {
  return {
    'optimal': '#00ff66',
    'comfortable': '#00f0ff',
    'tight': '#ffaa00',
    'cloud-only': '#ff003c',
  }[q];
}

export function getRunQualityLabel(q: ModelRecommendation['runQuality']): string {
  return {
    'optimal': 'Runs Optimally',
    'comfortable': 'Runs Well',
    'tight': 'CPU Offloading',
    'cloud-only': 'Cloud Required',
  }[q];
}
