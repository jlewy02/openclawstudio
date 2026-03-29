/**
 * Cloud Model Providers
 *
 * Registry of open-source cloud inference providers that can run
 * the same models available in the Ollama catalog — useful when
 * local hardware is insufficient for large models.
 */

export interface CloudProvider {
  id: string;
  name: string;
  description: string;
  baseUrl: string;
  docsUrl: string;
  icon: string; // emoji
  color: string;
  /** Model IDs from our catalog that this provider can serve */
  supportedModels: string[];
  /** Pricing info per 1M tokens (input / output) */
  pricing: string;
  features: string[];
  apiKeyRequired: boolean;
}

export interface CloudProviderConfig {
  id: string;
  apiKey: string;
  enabled: boolean;
}

export const CLOUD_PROVIDERS: CloudProvider[] = [
  {
    id: 'openrouter',
    name: 'OpenRouter',
    description: 'Unified API gateway to 200+ models from every major provider. Best selection and automatic fallback.',
    baseUrl: 'https://openrouter.ai/api/v1',
    docsUrl: 'https://openrouter.ai/docs',
    icon: '🌐',
    color: '#6366f1',
    supportedModels: [
      'llama3.3', 'llama3.1:405b', 'llama3.1:70b', 'llama3.1:8b',
      'qwen2.5:72b', 'qwen2.5:32b', 'qwen2.5:7b', 'qwen2.5-coder:32b',
      'deepseek-r1', 'deepseek-r1-distill:70b', 'deepseek-r1:32b', 'deepseek-r1:14b', 'deepseek-r1:7b', 'deepseek-v3',
      'gemma3', 'gemma3:12b', 'gemma3:1b',
      'mistral-large:123b', 'mistral-small:22b', 'mixtral:8x22b',
      'phi-4:14b', 'codellama:70b', 'codellama:34b',
      'command-r:35b',
      'qwen3:235b', 'qwen3:30b', 'qwen3-coder:480b', 'qwen3-coder:32b',
      'deepseek-v3.2:685b',
      'gpt-5.4-mini', 'gpt-5.3-codex', 'gpt-5.3-codex-spark', 'gpt-5.1-codex-max',
      'gpt-4o', 'gpt-5.4', 'claude-3-5-sonnet', 'claude-4.6-opus', 'gemini-2.0-flash', 'gemini-3.1-pro', 'o1-preview', 'mistral-large',
      'glm-5', 'minimax-m2.7', 'qwen3.5:122b', 'nemotron-3-super', 'qwen3-coder-next',
    ],
    pricing: 'Pay-per-use · Varies by model · Free tier available',
    features: ['Unified API', 'Auto-fallback', '200+ models', 'Usage dashboard', 'Rate limiting'],
    apiKeyRequired: true,
  },
  {
    id: 'groq',
    name: 'Groq',
    description: 'Ultra-fast inference on custom LPU hardware. Free tier with generous limits for open-source models.',
    baseUrl: 'https://api.groq.com/openai/v1',
    docsUrl: 'https://console.groq.com/docs',
    icon: '⚡',
    color: '#f97316',
    supportedModels: [
      'llama3.3', 'llama3.1:70b', 'llama3.1:8b', 'llama3.2', 'llama3.2:1b',
      'gemma3:12b', 'gemma3:1b',
      'mistral-small',
      'deepseek-r1-distill:70b',
      'qwen2.5:72b', 'qwen2.5:32b',
      'nemotron-cascade-2', 'qwen3.5:9b',
    ],
    pricing: 'Free tier: 14.4K tokens/min · Paid: $0.05–$0.79/M tokens',
    features: ['Fastest inference', 'Free tier', 'OpenAI-compatible API', 'Tool use'],
    apiKeyRequired: true,
  },
  {
    id: 'together',
    name: 'Together AI',
    description: 'Serverless and dedicated inference for open-source models. Great for production workloads.',
    baseUrl: 'https://api.together.xyz/v1',
    docsUrl: 'https://docs.together.ai',
    icon: '🤝',
    color: '#06b6d4',
    supportedModels: [
      'llama3.3', 'llama3.1:405b', 'llama3.1:70b', 'llama3.1:8b',
      'qwen2.5:72b', 'qwen2.5:7b', 'qwen2.5-coder:32b',
      'deepseek-r1-distill:70b', 'deepseek-v3',
      'gemma3', 'gemma3:12b',
      'mistral-large:123b', 'mixtral:8x22b',
      'codellama:70b', 'codellama:34b',
      'qwen3:235b', 'qwen3:30b',
      'mistral-large',
      'nemotron-3-super', 'qwen3.5:122b', 'glm-5',
    ],
    pricing: '$0.10–$0.90/M tokens · Dedicated endpoints available',
    features: ['Dedicated endpoints', 'Fine-tuning', 'Embeddings', 'Batch inference'],
    apiKeyRequired: true,
  },
];

/**
 * Get cloud providers that support a specific model.
 */
export function getCloudProvidersForModel(modelId: string): CloudProvider[] {
  return CLOUD_PROVIDERS.filter(p => p.supportedModels.includes(modelId));
}

/**
 * Load saved cloud provider configs from localStorage.
 */
export function loadCloudConfigs(): CloudProviderConfig[] {
  try {
    const raw = localStorage.getItem('openclaw_cloud_providers');
    if (raw) return JSON.parse(raw);
  } catch { /* ignore */ }
  return CLOUD_PROVIDERS.map(p => ({ id: p.id, apiKey: '', enabled: false }));
}

/**
 * Save cloud provider configs to localStorage.
 */
export function saveCloudConfigs(configs: CloudProviderConfig[]): void {
  localStorage.setItem('openclaw_cloud_providers', JSON.stringify(configs));
}
