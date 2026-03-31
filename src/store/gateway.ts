/**
 * OpenClaw Gateway Store
 * 
 * Central state management for the OpenClaw Studio console.
 * All data types and connection logic live here.
 * 
 * To connect to a real OpenClaw instance:
 * 1. Call useGateway.getState().connect('ws://your-gateway:8080')
 * 2. The store will populate automatically via WebSocket messages
 * 3. All pages reactively update via zustand subscriptions
 */

import { create } from 'zustand';
import { pullModel as ollamaPull, listInstalledModels, checkOllamaStatus, deleteModel as ollamaDelete, evaluatePrompt } from '../services/ollamaService';
import { loadCloudConfigs, saveCloudConfigs, type CloudProviderConfig } from '../data/cloudProviders';

/* ═══════════════════════════════════════════ */
/*  Shared Types                              */
/* ═══════════════════════════════════════════ */

export interface AgentNode {
  id: string;
  name: string;
  role: string;
  theme: string;
  model: string;
  status: 'running' | 'idle' | 'error' | 'approval';
  currentTask: string;
  systemPrompt: string;
  tools: string[];
  children: AgentNode[];
}

export interface AgentConfig {
  id: string;
  name: string;
  department: string;
  role: string;
  theme: string;
  workspace: string;
  channels: { slack: boolean; discord: boolean; api: boolean; web: boolean };
  model: string;
  permissions: { fileSystem: boolean; network: boolean; shell: boolean; humanApproval: boolean };
}

export interface ModelInfo {
  id: string;
  provider: string;
  maxTokens: number;
  costPer1k: number;
  speed: 'fast' | 'medium' | 'slow';
  tier: 'premium' | 'standard' | 'budget';
  enabled: boolean;
}

export interface FallbackChain {
  name: string;
  color: string;
  description: string;
  models: string[];
  trigger: 'token_limit' | 'rate_limit' | 'error' | 'all';
  enabled: boolean;
}

export interface AgentRouting {
  agent: string;
  theme: string;
  chain: string;
  currentModel: string;
  fallbackCount: number;
  tokensUsed: number;
  tokenLimit: number;
}

export interface OptimizerRule {
  maxTokensPerTask?: number;
  costLimit?: number;
  preferLocal: boolean;
  speedBias: number;
  fallbackProviders: string[];
}

export interface OptimizerProfile {
  id: string;
  name: string;
  description: string;
  isActive: boolean;
  theme: string;
  rules: OptimizerRule;
}

export interface SubagentEntry {
  id: string;
  parentAgent: string;
  task: string;
  depth: number;
  requestedModel: string;
  actualModel: string;
  status: 'running' | 'complete' | 'error';
  duration: string;
  log: string;
}

export interface SessionMessage {
  role: 'user' | 'assistant' | 'tool' | 'system';
  content: string;
  timestamp: string;
  toolName?: string;
  tokens?: number;
}

export interface Session {
  id: string;
  agent: string;
  theme: string;
  model: string;
  startTime: string;
  duration: string;
  totalTokens: number;
  messageCount: number;
  status: 'active' | 'complete' | 'error';
  messages: SessionMessage[];
  isFork?: boolean;
}

export interface AgentCost {
  agent: string;
  theme: string;
  model: string;
  sessions: number;
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
  estimatedCost: number;
  trend: number;
  subagentTokens: number;
}

export interface SessionCost {
  id: string;
  agent: string;
  theme: string;
  model: string;
  time: string;
  duration: string;
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
  cost: number;
  subagents: number;
}

export interface ErrorEntry {
  time: string;
  agent: string;
  message: string;
}

export interface ActivityEntry {
  time: string;
  text: string;
}

/* ═══════════════════════════════════════════ */
/*  Security Types                            */
/* ═══════════════════════════════════════════ */

export interface ProxyStatus {
  online: boolean;
  provider: string;
  uptime: string;
  sslValid: boolean;
  sslExpiry: string;
  activeConnections: number;
}

export interface SecurityUpdate {
  available: boolean;
  currentVersion: string;
  latestVersion: string;
  releaseNotes: string;
  autoUpdate: boolean;
  isUpdating: boolean;
  updateProgress: number;
}

export interface WAFEvent {
  id: string;
  timestamp: string;
  ip: string;
  action: 'blocked' | 'challenged' | 'allowed';
  reason: string;
}

export interface NginxConfig {
  domain: string;
  email: string;
  internalPort: number;
}

export interface ProxyDeployment {
  isDeploying: boolean;
  progress: number;
  statusText: string;
  error?: string;
}

/* ═══════════════════════════════════════════ */
/*  Eval & Benchmarking Types                  */
/* ═══════════════════════════════════════════ */

export interface EvalTestCase {
  id: string;
  prompt: string;
  expectedKeywords: string[];
}

export interface EvalDataset {
  id: string;
  name: string;
  description: string;
  testCases: EvalTestCase[];
}

export interface EvalModelResult {
  modelId: string;
  accuracy: number; // 0-100
  avgLatencyMs: number;
  tokensPerSec: number;
  costPer10k: number;
  failures: number;
  score: number;
}

export interface EvalJob {
  id: string;
  agentId: string;
  datasetId: string;
  models: string[];
  status: 'running' | 'complete' | 'error';
  progress: number; // 0-100
  results: EvalModelResult[];
  startedAt: string;
}

/* ═══════════════════════════════════════════ */
/*  Skill Types                                */
/* ═══════════════════════════════════════════ */

export interface SkillParameter {
  name: string;
  type: 'string' | 'number' | 'boolean' | 'object';
  description: string;
  required: boolean;
}

export interface SkillDefinition {
  id: string;
  name: string;
  description: string;
  method: 'GET' | 'POST';
  endpoint: string;
  parameters: SkillParameter[];
}

/* ═══════════════════════════════════════════ */
/*  Memory Fleet Manager (RAG) Types           */
/* ═══════════════════════════════════════════ */

export interface KnowledgeBase {
  id: string;
  name: string;
  type: 'pdf' | 'github' | 'url' | 'drive';
  source: string;
  chunkStrategy: 'semantic' | 'fixed' | 'heading';
  embeddingModel: string;
  attachedAgents: string[];
  status: 'syncing' | 'ready' | 'error';
  lastSynced: string;
}

/* ═══════════════════════════════════════════ */
/*  HITL Trigger Types                         */
/* ═══════════════════════════════════════════ */

export interface HITLTrigger {
  id: string;
  name: string;
  agentId: string | 'all';
  conditionType: 'tool_intent' | 'confidence' | 'cost' | 'regex';
  operator: 'equals' | 'contains' | 'less_than' | 'greater_than';
  value: string;
  action: 'pause_and_notify' | 'pause_only' | 'notify_only';
  enabled: boolean;
}

/* ═══════════════════════════════════════════ */
/*  Gateway Store                             */
/* ═══════════════════════════════════════════ */

interface GatewayState {
  // Connection
  connected: boolean;
  gatewayUrl: string;
  defaultModel: string;
  ws: WebSocket | null;

  // Dashboard
  activeAgentCount: number;
  activeSubagentCount: number;
  queuedTasks: number;
  recentErrors: ErrorEntry[];
  activityFeed: ActivityEntry[];

  // Agent hierarchy (Manager)
  agentTree: AgentNode | null;

  // Agent configs (Agent Manager)
  agentConfigs: AgentConfig[];

  // Models
  availableModels: ModelInfo[];
  installedModels: string[]; // IDs of models downloaded via Ollama
  pullingModels: Record<string, number>; // modelId -> progress (0-100)
  pullingStatus: Record<string, string>; // modelId -> status text
  fallbackChains: FallbackChain[];
  agentRouting: AgentRouting[];
  optimizerProfiles: OptimizerProfile[];

  // Ollama
  ollamaUrl: string;
  ollamaOnline: boolean;

  // Cloud Providers
  cloudConfigs: CloudProviderConfig[];

  // Subagents
  subagents: SubagentEntry[];

  // Sessions
  sessions: Session[];

  // Costs
  agentCosts: AgentCost[];
  sessionCosts: SessionCost[];

  // Security
  proxyStatus: ProxyStatus;
  securityUpdate: SecurityUpdate;
  wafEvents: WAFEvent[];
  proxyDeployment: ProxyDeployment;

  // Evals
  evalDatasets: EvalDataset[];
  evalJobs: EvalJob[];

  // Skills
  customSkills: SkillDefinition[];

  // RAG / Knowledge Bases
  knowledgeBases: KnowledgeBase[];

  // HITL Triggers
  hitlTriggers: HITLTrigger[];

  // Actions
  connect: (url: string) => void;
  disconnect: () => void;
  setGatewayUrl: (url: string) => void;
  setDefaultModel: (model: string) => void;

  // Data setters (called by WebSocket message handlers)
  setConnected: (connected: boolean) => void;
  setAgentTree: (tree: AgentNode | null) => void;
  setAgentConfigs: (configs: AgentConfig[]) => void;
  setInstalledModels: (ids: string[]) => void;
  setPullProgress: (id: string, progress: number) => void;
  setPullStatus: (id: string, status: string) => void;
  pullModel: (id: string) => void;
  removeModel: (id: string) => void;
  refreshInstalledModels: () => void;
  checkOllama: () => void;
  setOllamaUrl: (url: string) => void;
  setCloudConfigs: (configs: CloudProviderConfig[]) => void;
  updateCloudApiKey: (providerId: string, apiKey: string) => void;
  setAvailableModels: (models: ModelInfo[]) => void;
  setFallbackChains: (chains: FallbackChain[]) => void; // Restored
  setAgentRouting: (routing: AgentRouting[]) => void; // Restored
  setOptimizerProfiles: (profiles: OptimizerProfile[]) => void;
  setActiveOptimizerProfile: (id: string) => void;
  setSubagents: (subagents: SubagentEntry[]) => void; // Restored
  setSessions: (sessions: Session[]) => void; // Restored
  setAgentCosts: (costs: AgentCost[]) => void; // Restored
  setSessionCosts: (costs: SessionCost[]) => void; // Restored
  setDashboard: (data: { activeAgentCount: number; activeSubagentCount: number; queuedTasks: number; recentErrors: ErrorEntry[]; activityFeed: ActivityEntry[] }) => void;
  
  // Debugger
  forkSession: (sessionId: string, messageIndex: number, newContent: string) => void;

  // Security Setters
  setProxyStatus: (status: ProxyStatus) => void;
  setSecurityUpdate: (update: SecurityUpdate) => void;
  setWafEvents: (events: WAFEvent[]) => void;
  addWafEvent: (event: WAFEvent) => void;
  setProxyDeployment: (deployment: Partial<ProxyDeployment>) => void;

  // Security Actions
  toggleAutoUpdate: () => void;
  triggerSecurityUpdate: () => Promise<void>;
  deployNginxProxy: (config: NginxConfig) => Promise<void>;

  // Eval Actions
  runBenchmark: (agentId: string, datasetId: string, models: string[]) => void;

  // Skill Actions
  setCustomSkills: (skills: SkillDefinition[]) => void;

  // RAG Actions
  setKnowledgeBases: (bases: KnowledgeBase[]) => void;
  addKnowledgeBase: (base: KnowledgeBase) => void;
  deleteKnowledgeBase: (id: string) => void;

  // HITL Actions
  setHITLTriggers: (triggers: HITLTrigger[]) => void;
  toggleHITLTrigger: (id: string) => void;
  deleteHITLTrigger: (id: string) => void;
  addHITLTrigger: (trigger: HITLTrigger) => void;

  // Convenience
  addError: (error: ErrorEntry) => void;
  addActivity: (activity: ActivityEntry) => void;
}

export const useGateway = create<GatewayState>((set, get) => ({
  // Connection — defaults
  connected: false,
  // Default OpenClaw gateway runs on 127.0.0.1:18789 (see `openclaw gateway status`).
  // Using localhost can resolve to IPv6 (::1) on some systems, causing connection failures.
  gatewayUrl: localStorage.getItem('openclaw_gateway_url') || 'ws://127.0.0.1:18789',
  defaultModel: '',
  ws: null,

  // Dashboard — empty
  activeAgentCount: 0,
  activeSubagentCount: 0,
  queuedTasks: 0,
  recentErrors: [],
  activityFeed: [],

  // All data — empty
  agentTree: null,
  agentConfigs: [],
  availableModels: [],
  installedModels: [],
  pullingModels: {},
  pullingStatus: {},
  fallbackChains: [],
  agentRouting: [],
  optimizerProfiles: [
    {
      id: 'opt1',
      name: 'Cost Minimizer',
      description: 'Strict preference for local models to keep costs at absolute minimum.',
      isActive: true,
      theme: '#00ff66',
      rules: { costLimit: 0.1, preferLocal: true, speedBias: 30, fallbackProviders: ['ollama', 'groq'] }
    },
    {
      id: 'opt2',
      name: 'High Performance',
      description: 'Prioritizes latency and benchmark scores; prefers premium cloud models for complex tasks.',
      isActive: false,
      theme: '#ffaa00',
      rules: { costLimit: 2.0, preferLocal: false, speedBias: 90, fallbackProviders: ['openai', 'anthropic'] }
    },
    {
      id: 'opt3',
      name: 'Locals Only',
      description: 'Enforces an air-gapped constraint. Tasks fail if local limit is exceeded, never falls back to cloud.',
      isActive: false,
      theme: '#ff00ff',
      rules: { preferLocal: true, speedBias: 50, fallbackProviders: ['ollama'] }
    }
  ],

  // Security
  proxyStatus: {
    online: true,
    provider: 'Nginx Edge Proxy',
    uptime: '14d 6h 22m',
    sslValid: true,
    sslExpiry: '2026-06-15',
    activeConnections: 42
  },
  securityUpdate: {
    available: true,
    currentVersion: 'v2.1.4',
    latestVersion: 'v2.1.5-sec',
    releaseNotes: 'Critical patch for CVE-2026-10442 (OpenClaw Gateway SSRF bypass)',
    autoUpdate: false,
    isUpdating: false,
    updateProgress: 0
  },
  wafEvents: [
    { id: 'ev1', timestamp: new Date(Date.now() - 60000).toISOString(), ip: '192.168.1.5', action: 'allowed', reason: 'Internal IP' },
    { id: 'ev2', timestamp: new Date(Date.now() - 360000).toISOString(), ip: '45.33.22.11', action: 'blocked', reason: 'SQL Injection attempt' },
    { id: 'ev3', timestamp: new Date(Date.now() - 720000).toISOString(), ip: '104.22.55.99', action: 'blocked', reason: 'Rate limit exceeded' },
  ],
  proxyDeployment: {
    isDeploying: false,
    progress: 0,
    statusText: '',
  },

  // Evals
  evalDatasets: [
    {
      id: 'd1',
      name: 'Customer Support Extraction',
      description: 'Tests if agent can correctly identify anger and extract contact info.',
      testCases: [
        { id: 't1', prompt: 'I am so mad my order never arrived! Call me at 555-1234.', expectedKeywords: ['angry', '555-1234'] },
        { id: 't2', prompt: 'Hey, I need help resetting my password.', expectedKeywords: ['password_reset'] },
        { id: 't3', prompt: 'Do you offer refunds for returned laptops?', expectedKeywords: ['refund', 'policy'] }
      ]
    },
    {
      id: 'd2',
      name: 'Code Generation Strictness',
      description: 'Ensures the agent outputs ONLY markdown code and no conversational filler.',
      testCases: [
        { id: 't1', prompt: 'Write a python script to reverse a list.', expectedKeywords: ['def', 'reverse', 'return', '```python'] }
      ]
    }
  ],
  evalJobs: [
    {
      id: 'job-1700000',
      agentId: 'SupportBot',
      datasetId: 'd1',
      models: ['Llama-3-8B-Instruct', 'gpt-4o'],
      status: 'complete',
      progress: 100,
      startedAt: '12:05 PM',
      results: [
        { modelId: 'gpt-4o', accuracy: 98, avgLatencyMs: 850, tokensPerSec: 45, costPer10k: 5.0, failures: 0, score: 92 },
        { modelId: 'Llama-3-8B-Instruct', accuracy: 82, avgLatencyMs: 150, tokensPerSec: 120, costPer10k: 0, failures: 1, score: 78 }
      ]
    }
  ],

  // Skills
  customSkills: [
    {
      id: 'skill-1',
      name: 'get_weather',
      description: 'Fetch the real-time weather data for a given location using wttr.in JSON API.',
      method: 'GET',
      endpoint: 'https://wttr.in/{{location}}?format=j1',
      parameters: [
        { name: 'location', type: 'string', description: 'The city or location name, e.g. London', required: true }
      ]
    },
    {
      id: 'skill-2',
      name: 'fetch_mock_todo',
      description: 'Fetch a single mock todo item from JSONPlaceholder.',
      method: 'GET',
      endpoint: 'https://jsonplaceholder.typicode.com/todos/{{id}}',
      parameters: [
        { name: 'id', type: 'number', description: 'The ID of the todo item (1-200)', required: true }
      ]
    }
  ],

  // RAG / Knowledge Bases
  knowledgeBases: [
    {
      id: 'kb-1',
      name: 'OpenClaw Documentation v2',
      type: 'pdf',
      source: 'Internal Drive / Docs',
      chunkStrategy: 'semantic',
      embeddingModel: 'text-embedding-3-small',
      attachedAgents: ['SupportBot', 'CodeBot'],
      status: 'ready',
      lastSynced: '2026-03-28T10:00:00Z'
    },
    {
      id: 'kb-2',
      name: 'Financial Compliance Logs',
      type: 'url',
      source: 'https://finance.internal/audit',
      chunkStrategy: 'fixed',
      embeddingModel: 'nomic-embed-text',
      attachedAgents: ['FinanceBot'],
      status: 'syncing',
      lastSynced: '2026-03-27T15:30:00Z'
    }
  ],

  // HITL Triggers
  hitlTriggers: [
    {
      id: 'trig-1',
      name: 'Prod DB Protection',
      agentId: 'all',
      conditionType: 'tool_intent',
      operator: 'contains',
      value: 'modify_production_db',
      action: 'pause_and_notify',
      enabled: true
    },
    {
      id: 'trig-2',
      name: 'Low Confidence Audit',
      agentId: 'FinanceBot',
      conditionType: 'confidence',
      operator: 'less_than',
      value: '0.85',
      action: 'pause_only',
      enabled: true
    }
  ],

  // Security Actions
  toggleAutoUpdate: () => {
    const state = get();
    const desired = !state.securityUpdate.autoUpdate;
    set(s => ({ securityUpdate: { ...s.securityUpdate, autoUpdate: desired } }));
    if (state.ws && state.connected) {
      state.ws.send(JSON.stringify({ type: 'set_auto_update', data: { enabled: desired } }));
    }
  },

  triggerSecurityUpdate: async () => {
    const state = get();
    if (state.ws && state.connected) {
      state.ws.send(JSON.stringify({ type: 'trigger_security_update' }));
    }
  },

  deployNginxProxy: async (config: NginxConfig) => {
    const state = get();
    
    if (!state.ws || !state.connected) {
      state.addError({ message: 'Gateway disconnected. Cannot deploy Edge Proxy.' } as unknown as any);
      return;
    }

    set(() => ({ proxyDeployment: { isDeploying: true, progress: 0, statusText: 'Sending deployment configuration to Gateway...' } }));
    state.ws.send(JSON.stringify({ type: 'deploy_nginx', config }));
  },

  runBenchmark: async (agentId, datasetId, models) => {
    const state = get();
    const dataset = state.evalDatasets.find(d => d.id === datasetId);
    if (!dataset) return;

    const jobId = `job-${Date.now()}`;
    const newJob: EvalJob = {
      id: jobId,
      agentId,
      datasetId,
      models,
      status: 'running',
      progress: 0,
      results: [],
      startedAt: new Date().toLocaleTimeString()
    };
    
    set(s => ({ evalJobs: [newJob, ...s.evalJobs] }));

    const ollamaUrl = get().ollamaUrl;
    const totalRuns = models.length * dataset.testCases.length;
    let completedRuns = 0;

    const results: EvalModelResult[] = [];

    // Run sequentially to prevent locking up local hardware
    for (const model of models) {
      let totalAcc = 0;
      let totalTtft = 0;
      let totalTps = 0;
      let failures = 0;

      for (const tc of dataset.testCases) {
        const result = await evaluatePrompt(model, tc.prompt, ollamaUrl);

        completedRuns++;
        set(s => ({
          evalJobs: s.evalJobs.map(j => j.id === jobId ? { ...j, progress: Math.floor((completedRuns / totalRuns) * 100) } : j)
        }));

        if (result.error) {
          failures++;
          continue;
        }

        totalTtft += result.ttftMs;
        totalTps += result.tokensPerSec;

        // Check accuracy
        const responseLower = result.responseText.toLowerCase();
        const passed = tc.expectedKeywords.every(kw => responseLower.includes(kw.toLowerCase()));
        if (passed) {
          totalAcc += 100;
        } else {
          failures++;
        }
      }

      if (dataset.testCases.length > 0) {
        totalAcc /= dataset.testCases.length;
        totalTtft /= dataset.testCases.length;
        totalTps /= dataset.testCases.length;
      }

      // Compute score (heuristic)
      const costPer10k = 0; // Local inference is free
      const score = Number(((totalAcc * 0.6) + (totalTps * 0.2) - (costPer10k * 5)).toFixed(1));

      results.push({
        modelId: model,
        accuracy: totalAcc,
        avgLatencyMs: totalTtft,
        tokensPerSec: totalTps,
        costPer10k,
        failures,
        score
      });
    }
    
    set(s => ({
      evalJobs: s.evalJobs.map(j => j.id === jobId ? { ...j, status: 'complete', progress: 100, results: results.sort((a,b) => b.score - a.score) } : j)
    }));
  },

  setKnowledgeBases: (bases) => {
    set({ knowledgeBases: bases });
    const ws = get().ws;
    if (ws && get().connected) ws.send(JSON.stringify({ type: 'sync_knowledge_bases', data: bases }));
  },
  addKnowledgeBase: (base) => {
    set(s => ({ knowledgeBases: [...s.knowledgeBases, base] }));
    const ws = get().ws;
    if (ws && get().connected) ws.send(JSON.stringify({ type: 'add_knowledge_base', data: base }));
  },
  deleteKnowledgeBase: (id) => {
    set(s => ({ knowledgeBases: s.knowledgeBases.filter(b => b.id !== id) }));
    const ws = get().ws;
    if (ws && get().connected) ws.send(JSON.stringify({ type: 'delete_knowledge_base', id }));
  },

  setHITLTriggers: (triggers) => {
    set({ hitlTriggers: triggers });
    const ws = get().ws;
    if (ws && get().connected) ws.send(JSON.stringify({ type: 'sync_hitl_triggers', data: triggers }));
  },
  toggleHITLTrigger: (id) => {
    set(s => ({ hitlTriggers: s.hitlTriggers.map(t => t.id === id ? { ...t, enabled: !t.enabled } : t) }));
    const ws = get().ws;
    if (ws && get().connected) {
      const trigger = get().hitlTriggers.find(t => t.id === id);
      if (trigger) ws.send(JSON.stringify({ type: 'update_hitl_trigger', data: trigger }));
    }
  },
  deleteHITLTrigger: (id) => {
    set(s => ({ hitlTriggers: s.hitlTriggers.filter(t => t.id !== id) }));
    const ws = get().ws;
    if (ws && get().connected) ws.send(JSON.stringify({ type: 'delete_hitl_trigger', id }));
  },
  addHITLTrigger: (trigger) => {
    set(s => ({ hitlTriggers: [...s.hitlTriggers, trigger] }));
    const ws = get().ws;
    if (ws && get().connected) ws.send(JSON.stringify({ type: 'add_hitl_trigger', data: trigger }));
  },

  ollamaUrl: localStorage.getItem('openclaw_ollama_url') || 'http://localhost:11434',
  ollamaOnline: false,
  cloudConfigs: loadCloudConfigs(),
  subagents: [],
  sessions: [],
  agentCosts: [],
  sessionCosts: [],

  // ── Connection ──────────────────────────

  connect: (url: string) => {
    const existing = get().ws;
    if (existing) existing.close();

    try {
      const ws = new WebSocket(url);

      ws.onopen = () => {
        set({ connected: true, gatewayUrl: url, ws });
        // Request initial state from gateway
        ws.send(JSON.stringify({ type: 'subscribe', channels: ['agents', 'models', 'sessions', 'costs', 'subagents', 'security', 'optimizer', 'knowledge', 'triggers'] }));
      };

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data);
          const state = get();

          switch (msg.type) {
            case 'dashboard':
              state.setDashboard(msg.data);
              break;
            case 'agent_tree':
              state.setAgentTree(msg.data);
              break;
            case 'agent_configs':
              state.setAgentConfigs(msg.data);
              break;
            case 'models':
              state.setAvailableModels(msg.data);
              break;
            case 'fallback_chains':
              state.setFallbackChains(msg.data);
              break;
            case 'agent_routing':
              state.setAgentRouting(msg.data);
              break;
            case 'optimizer_profiles':
              state.setOptimizerProfiles(msg.data);
              break;
            case 'subagents':
              state.setSubagents(msg.data);
              break;
            case 'sessions':
              state.setSessions(msg.data);
              break;
            case 'agent_costs':
              state.setAgentCosts(msg.data);
              break;
            case 'session_costs':
              state.setSessionCosts(msg.data);
              break;
            case 'installed_models':
              state.setInstalledModels(msg.data);
              break;
            case 'pull_progress':
              state.setPullProgress(msg.data.id, msg.data.progress);
              break;
            case 'error':
              state.addError(msg.data);
              break;
            case 'activity':
              state.addActivity(msg.data);
              break;
            case 'proxy_status':
              state.setProxyStatus(msg.data);
              break;
            case 'security_update':
              state.setSecurityUpdate(msg.data);
              break;
            case 'waf_events':
              state.setWafEvents(msg.data);
              break;
            case 'waf_event':
              state.addWafEvent(msg.data);
              break;
            case 'nginx_deployment_update':
              state.setProxyDeployment(msg.data);
              break;
            case 'knowledge_bases':
              state.setKnowledgeBases(msg.data);
              break;
            case 'hitl_triggers':
              state.setHITLTriggers(msg.data);
              break;
            default:
              console.log('[OpenClaw] Unknown message type:', msg.type);
          }
        } catch (e) {
          console.error('[OpenClaw] Failed to parse message:', e);
        }
      };

      ws.onclose = () => {
        set({ connected: false, ws: null });
      };

      ws.onerror = (err) => {
        console.error('[OpenClaw] WebSocket error:', err);
        set({ connected: false });
      };

    } catch (e) {
      console.error('[OpenClaw] Failed to connect:', e);
      set({ connected: false });
    }
  },

  disconnect: () => {
    const ws = get().ws;
    if (ws) ws.close();
    set({ connected: false, ws: null });
  },

  setGatewayUrl: (url) => {
    // Normalize common user inputs (hostnames, http URLs) into a ws:// URL.
    let next = (url || '').trim();
    if (!next) return;
    // Accept http(s) dashboard URLs and convert to ws(s)
    next = next.replace(/^https?:\/\//i, (m) => (m.toLowerCase() === 'https://' ? 'wss://' : 'ws://'));
    // If user provided host:port without scheme, default to ws://
    if (!/^wss?:\/\//i.test(next)) next = `ws://${next}`;
    // Default port if none provided
    if (/^wss?:\/\/[^/]+$/i.test(next)) {
      // no path; if no port, append 18789
      const host = next.replace(/^wss?:\/\//i, '');
      if (!host.includes(':')) next = `${next}:18789`;
    }
    set({ gatewayUrl: next });
    localStorage.setItem('openclaw_gateway_url', next);
  },
  setDefaultModel: (model) => set({ defaultModel: model }),

  // ── Data Setters ────────────────────────

  setConnected: (connected) => set({ connected }),
  setAgentTree: (agentTree) => set({ agentTree }),
  setAgentConfigs: (agentConfigs) => set({ agentConfigs }),
  setAvailableModels: (availableModels) => set({ availableModels }),
  setInstalledModels: (installedModels) => set({ installedModels }),
  setPullProgress: (id, progress) => set((s) => ({
    pullingModels: { ...s.pullingModels, [id]: progress }
  })),
  setPullStatus: (id, status) => set((s) => ({
    pullingStatus: { ...s.pullingStatus, [id]: status }
  })),

  pullModel: (id) => {
    const ws = get().ws;
    if (ws) {
      // If connected to gateway, let the gateway handle the pull
      ws.send(JSON.stringify({ type: 'pull_model', id }));
      return;
    }

    const ollamaUrl = get().ollamaUrl;
    get().setPullProgress(id, 1);
    get().setPullStatus(id, 'Starting download...');
    get().addActivity({ time: new Date().toLocaleTimeString(), text: `Pulling model: ${id}` });

    ollamaPull(
      id,
      (pct, status) => {
        if (pct >= 0) {
          get().setPullProgress(id, pct);
        }
        get().setPullStatus(id, status);
      },
      () => {
        // On complete
        set((s) => ({
          installedModels: [...new Set([...s.installedModels, id])],
          pullingModels: { ...s.pullingModels, [id]: 0 },
          pullingStatus: { ...s.pullingStatus, [id]: '' },
        }));
        get().addActivity({ time: new Date().toLocaleTimeString(), text: `Model downloaded successfully: ${id}` });
      },
      (err) => {
        // On error
        set((s) => ({
          pullingModels: { ...s.pullingModels, [id]: 0 },
          pullingStatus: { ...s.pullingStatus, [id]: '' },
        }));
        get().addError({ time: new Date().toLocaleTimeString(), agent: 'System', message: `Failed to pull ${id}: ${err}` });
      },
      ollamaUrl,
    );
  },

  removeModel: (id) => {
    const ollamaUrl = get().ollamaUrl;
    ollamaDelete(id, ollamaUrl).then((ok) => {
      if (ok) {
        set((s) => ({ installedModels: s.installedModels.filter(m => m !== id) }));
        get().addActivity({ time: new Date().toLocaleTimeString(), text: `Model deleted: ${id}` });
      } else {
        get().addError({ time: new Date().toLocaleTimeString(), agent: 'System', message: `Failed to delete model: ${id}` });
      }
    });
  },

  refreshInstalledModels: () => {
    const state = get();
    // Re-check logic here
    if (state.ollamaOnline) {
      listInstalledModels(state.ollamaUrl).then(models => set({ installedModels: models.map(m => m.name) })).catch(() => {});
    }
  },

  checkOllama: () => {
    const ollamaUrl = get().ollamaUrl;
    checkOllamaStatus(ollamaUrl).then(({ online }) => {
      set({ ollamaOnline: online });
      if (online) get().refreshInstalledModels();
    });
  },

  setOllamaUrl: (url) => {
    localStorage.setItem('openclaw_ollama_url', url);
    set({ ollamaUrl: url });
  },

  setCloudConfigs: (configs) => {
    saveCloudConfigs(configs);
    set({ cloudConfigs: configs });
  },

  updateCloudApiKey: (providerId, apiKey) => {
    const configs = get().cloudConfigs.map(c =>
      c.id === providerId ? { ...c, apiKey, enabled: apiKey.length > 0 } : c
    );
    saveCloudConfigs(configs);
    set({ cloudConfigs: configs });
  },

  setFallbackChains: (fallbackChains) => set({ fallbackChains }),
  setAgentRouting: (agentRouting) => set({ agentRouting }),
  setOptimizerProfiles: (optimizerProfiles) => set({ optimizerProfiles }),
  setActiveOptimizerProfile: (id) => {
    set((s) => ({
      optimizerProfiles: s.optimizerProfiles.map(p => ({ ...p, isActive: p.id === id }))
    }));
    const state = get();
    if (state.ws && state.connected) {
      state.ws.send(JSON.stringify({ type: 'set_optimizer_profile', id }));
    }
  },
  setSubagents: (subagents) => set({ subagents }),
  setSessions: (sessions) => set({ sessions }),
  setAgentCosts: (agentCosts) => set({ agentCosts }),
  setSessionCosts: (sessionCosts) => set({ sessionCosts }),
  setDashboard: (dashboard) => set(dashboard),

  forkSession: (sessionId, messageIndex, newContent) => {
    const state = get();
    const sourceSess = state.sessions.find(s => s.id === sessionId);
    if (!sourceSess) return;

    const newMessages = [...sourceSess.messages.slice(0, messageIndex + 1)];
    if (newMessages.length > 0) {
      newMessages[newMessages.length - 1] = { ...newMessages[newMessages.length - 1], content: newContent };
    }

    const newSess: Session = {
      ...sourceSess,
      id: `${sessionId}-fork-${Math.floor(Math.random() * 10000)}`,
      startTime: new Date().toLocaleTimeString(),
      messages: newMessages,
      messageCount: newMessages.length,
      status: 'active',
      isFork: true,
    };

    set({ sessions: [newSess, ...state.sessions] });

    if (state.ws && state.connected) {
      state.ws.send(JSON.stringify({ type: 'fork_session', data: { originalId: sessionId, messageIndex, newContent } }));
    }
  },

  // ── Eval Setters ────────────────────────

  setCustomSkills: (skills) => set({ customSkills: skills }),

  // ── Security Setters ────────────────────
  setProxyStatus: (proxyStatus) => set({ proxyStatus }),
  setSecurityUpdate: (updateData) => set((s) => ({
    securityUpdate: { ...s.securityUpdate, ...updateData }
  })),
  setWafEvents: (wafEvents) => set({ wafEvents }),
  addWafEvent: (event) => set((s) => ({
    wafEvents: [event, ...s.wafEvents].slice(0, 100) // Keep last 100 events
  })),
  setProxyDeployment: (deployment) => set((s) => ({
    proxyDeployment: { ...s.proxyDeployment, ...deployment }
  })),

  addError: (error) => set((s) => ({ recentErrors: [error, ...s.recentErrors].slice(0, 50) })),
  addActivity: (activity) => set((s) => ({ activityFeed: [activity, ...s.activityFeed].slice(0, 50) })),
}));
