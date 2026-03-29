/**
 * Ollama Service
 *
 * Direct integration with the Ollama REST API running at localhost:11434.
 * Handles model listing, pulling (with streaming progress), and deletion.
 */

const DEFAULT_OLLAMA_URL = 'http://localhost:11434';

export interface OllamaLocalModel {
  name: string;
  model: string;
  modified_at: string;
  size: number;
  digest: string;
  details: {
    parent_model: string;
    format: string;
    family: string;
    parameter_size: string;
    quantization_level: string;
  };
}

export interface OllamaTagsResponse {
  models: OllamaLocalModel[];
}

export interface OllamaPullProgress {
  status: string;
  digest?: string;
  total?: number;
  completed?: number;
}

/**
 * Check if Ollama is running and reachable.
 */
export async function checkOllamaStatus(baseUrl = DEFAULT_OLLAMA_URL): Promise<{ online: boolean; version?: string }> {
  try {
    const res = await fetch(baseUrl, { signal: AbortSignal.timeout(3000) });
    if (res.ok) {
      const text = await res.text();
      return { online: true, version: text.includes('Ollama') ? text.trim() : 'Unknown' };
    }
    return { online: false };
  } catch {
    return { online: false };
  }
}

/**
 * List all models currently installed in Ollama.
 */
export async function listInstalledModels(baseUrl = DEFAULT_OLLAMA_URL): Promise<OllamaLocalModel[]> {
  try {
    const res = await fetch(`${baseUrl}/api/tags`, { signal: AbortSignal.timeout(5000) });
    if (!res.ok) return [];
    const data: OllamaTagsResponse = await res.json();
    return data.models || [];
  } catch {
    return [];
  }
}

/**
 * Pull (download) a model from the Ollama registry.
 * Uses streaming NDJSON to report progress.
 *
 * @param modelName - e.g. "llama3.2:1b", "qwen2.5:7b"
 * @param onProgress - callback with progress percentage (0-100) and status text
 * @param onComplete - callback when pull finishes successfully
 * @param onError - callback on failure
 */
export async function pullModel(
  modelName: string,
  onProgress: (pct: number, status: string) => void,
  onComplete: () => void,
  onError: (err: string) => void,
  baseUrl = DEFAULT_OLLAMA_URL,
): Promise<void> {
  try {
    const res = await fetch(`${baseUrl}/api/pull`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: modelName, stream: true }),
    });

    if (!res.ok) {
      onError(`Ollama returned ${res.status}: ${res.statusText}`);
      return;
    }

    const reader = res.body?.getReader();
    if (!reader) {
      onError('No response stream available');
      return;
    }

    const decoder = new TextDecoder();
    let buffer = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() || ''; // Keep incomplete line in buffer

      for (const line of lines) {
        if (!line.trim()) continue;
        try {
          const event: OllamaPullProgress = JSON.parse(line);

          if (event.status === 'success') {
            onProgress(100, 'Complete');
            onComplete();
            return;
          }

          // Calculate percentage from digest download progress
          if (event.total && event.completed) {
            const pct = Math.round((event.completed / event.total) * 100);
            onProgress(pct, event.status);
          } else {
            // Non-download steps (verifying, writing manifest, etc.)
            onProgress(-1, event.status); // -1 = indeterminate
          }
        } catch {
          // Skip malformed JSON lines
        }
      }
    }

    // Stream ended without explicit success
    onComplete();
  } catch (err: any) {
    onError(err.message || 'Failed to connect to Ollama');
  }
}

/**
 * Delete a model from Ollama.
 */
export async function deleteModel(modelName: string, baseUrl = DEFAULT_OLLAMA_URL): Promise<boolean> {
  try {
    const res = await fetch(`${baseUrl}/api/delete`, {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: modelName }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export interface OllamaEvalResult {
  responseText: string;
  ttftMs: number;
  tokensPerSec: number;
  error?: string;
}

/**
 * Execute a prompt against Ollama and measure performance metrics.
 */
export async function evaluatePrompt(
  modelName: string,
  prompt: string,
  baseUrl = DEFAULT_OLLAMA_URL
): Promise<OllamaEvalResult> {
  const startTime = performance.now();
  let firstTokenTime: number | null = null;
  let responseText = '';

  try {
    const res = await fetch(`${baseUrl}/api/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: modelName, prompt, stream: true }),
    });

    if (!res.ok) {
      return { responseText: '', ttftMs: 0, tokensPerSec: 0, error: `HTTP ${res.status}` };
    }

    const reader = res.body?.getReader();
    if (!reader) {
      return { responseText: '', ttftMs: 0, tokensPerSec: 0, error: 'No stream' };
    }

    const decoder = new TextDecoder();
    let buffer = '';
    let evalCount = 0;
    let evalDurationNs = 0;

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      if (!firstTokenTime) {
        firstTokenTime = performance.now();
      }

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() || ''; 

      for (const line of lines) {
        if (!line.trim()) continue;
        try {
          const chunk = JSON.parse(line);
          responseText += chunk.response || '';
          
          if (chunk.done) {
            evalCount = chunk.eval_count || 0;
            evalDurationNs = chunk.eval_duration || 0;
          }
        } catch {
          // ignore invalid json from incomplete chunks
        }
      }
    }

    const ttftMs = firstTokenTime ? firstTokenTime - startTime : 0;
    let tokensPerSec = 0;
    if (evalCount > 0 && evalDurationNs > 0) {
      tokensPerSec = evalCount / (evalDurationNs / 1e9);
    } else {
       // fallback estimate
       const totalSec = (performance.now() - startTime) / 1000;
       tokensPerSec = (responseText.length / 4) / totalSec; 
    }

    return { responseText, ttftMs, tokensPerSec };
  } catch (err: any) {
     return { responseText: '', ttftMs: 0, tokensPerSec: 0, error: err.message };
  }
}

