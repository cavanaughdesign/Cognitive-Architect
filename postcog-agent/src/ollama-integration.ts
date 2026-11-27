/**
 * Ollama Integration
 * 
 * Local LLM support via Ollama for privacy-focused deployments
 * and offline operation alongside OpenRouter.
 */

import { EventEmitter } from 'events';

/**
 * Ollama model information
 */
export interface OllamaModel {
  name: string;                  // Model name (e.g., "llama2", "codellama", "mistral")
  size: number;                  // Model size in bytes
  digest: string;                // Model digest/hash
  modified_at: string;           // Last modified timestamp
  details?: {
    format: string;              // Model format (e.g., "gguf")
    family: string;              // Model family
    parameter_size: string;      // Parameter size (e.g., "7B", "13B")
    quantization_level: string;  // Quantization level
  };
}

/**
 * Ollama generation options
 */
export interface OllamaGenerateOptions {
  model: string;                 // Model to use
  prompt: string;                // Input prompt
  system?: string;               // System prompt
  template?: string;             // Custom prompt template
  context?: number[];            // Context from previous generation
  stream?: boolean;              // Stream responses
  raw?: boolean;                 // Raw mode (no formatting)
  format?: 'json';               // Response format
  options?: {
    temperature?: number;        // Temperature (0.0-2.0)
    top_k?: number;              // Top-k sampling
    top_p?: number;              // Top-p (nucleus) sampling
    num_predict?: number;        // Max tokens to generate
    stop?: string[];             // Stop sequences
  };
}

/**
 * Ollama chat message
 */
export interface OllamaChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
  images?: string[];             // Base64 encoded images (for multimodal)
}

/**
 * Ollama chat options
 */
export interface OllamaChatOptions {
  model: string;
  messages: OllamaChatMessage[];
  stream?: boolean;
  format?: 'json';
  options?: {
    temperature?: number;
    top_k?: number;
    top_p?: number;
    num_predict?: number;
    stop?: string[];
  };
}

/**
 * Ollama response
 */
export interface OllamaResponse {
  model: string;
  created_at: string;
  response: string;
  done: boolean;
  context?: number[];
  total_duration?: number;
  load_duration?: number;
  prompt_eval_duration?: number;
  eval_duration?: number;
  eval_count?: number;
}

/**
 * Ollama chat response
 */
export interface OllamaChatResponse {
  model: string;
  created_at: string;
  message: OllamaChatMessage;
  done: boolean;
  total_duration?: number;
  load_duration?: number;
  prompt_eval_duration?: number;
  eval_duration?: number;
  eval_count?: number;
}

/**
 * Ollama Client
 */
export class OllamaClient extends EventEmitter {
  private baseUrl: string;
  private timeout: number;
  private available: boolean = false;
  
  constructor(config: {
    baseUrl?: string;            // Default: http://localhost:11434
    timeout?: number;            // Request timeout in ms
  } = {}) {
    super();
    this.baseUrl = config.baseUrl || process.env.OLLAMA_BASE_URL || 'http://localhost:11434';
    this.timeout = config.timeout || 60000; // 60 seconds
  }
  
  /**
   * Check if Ollama is available
   */
  async checkAvailability(): Promise<boolean> {
    try {
      const response = await fetch(`${this.baseUrl}/api/tags`, {
        method: 'GET',
        signal: AbortSignal.timeout(5000)
      });
      
      this.available = response.ok;
      
      if (this.available) {
        console.log('✅ Ollama is available at', this.baseUrl);
      }
      
      return this.available;
      
    } catch (error) {
      this.available = false;
      console.log('ℹ️  Ollama not available (this is optional)');
      return false;
    }
  }
  
  /**
   * List available models
   */
  async listModels(): Promise<OllamaModel[]> {
    try {
      const response = await fetch(`${this.baseUrl}/api/tags`, {
        method: 'GET',
        signal: AbortSignal.timeout(this.timeout)
      });
      
      if (!response.ok) {
        throw new Error(`Ollama API error: ${response.status}`);
      }
      
      const data = await response.json();
      return data.models || [];
      
    } catch (error: any) {
      console.error('Failed to list Ollama models:', error.message);
      return [];
    }
  }
  
  /**
   * Pull a model from Ollama library
   */
  async pullModel(modelName: string): Promise<void> {
    console.log(`📥 Pulling Ollama model: ${modelName}...`);
    
    try {
      const response = await fetch(`${this.baseUrl}/api/pull`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: modelName, stream: true })
      });
      
      if (!response.ok) {
        throw new Error(`Failed to pull model: ${response.status}`);
      }
      
      // Stream pull progress
      const reader = response.body?.getReader();
      const decoder = new TextDecoder();
      
      if (reader) {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          
          const chunk = decoder.decode(value);
          const lines = chunk.split('\n').filter(l => l.trim());
          
          for (const line of lines) {
            try {
              const data = JSON.parse(line);
              if (data.status) {
                console.log(`  ${data.status}`);
                this.emit('pull-progress', data);
              }
            } catch {
              // Ignore parse errors
            }
          }
        }
      }
      
      console.log(`✅ Model ${modelName} pulled successfully`);
      
    } catch (error: any) {
      console.error(`Failed to pull model ${modelName}:`, error.message);
      throw error;
    }
  }
  
  /**
   * Generate completion
   */
  async generate(options: OllamaGenerateOptions): Promise<OllamaResponse> {
    try {
      const response = await fetch(`${this.baseUrl}/api/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(options),
        signal: AbortSignal.timeout(this.timeout)
      });
      
      if (!response.ok) {
        throw new Error(`Ollama generate error: ${response.status}`);
      }
      
      if (options.stream) {
        // Stream mode - return first chunk, emit rest
        const reader = response.body?.getReader();
        const decoder = new TextDecoder();
        
        let fullResponse = '';
        let firstChunk: OllamaResponse | null = null;
        
        if (reader) {
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            
            const chunk = decoder.decode(value);
            const lines = chunk.split('\n').filter(l => l.trim());
            
            for (const line of lines) {
              try {
                const data: OllamaResponse = JSON.parse(line);
                fullResponse += data.response;
                
                if (!firstChunk) {
                  firstChunk = data;
                }
                
                this.emit('stream-chunk', data);
                
                if (data.done) {
                  return { ...data, response: fullResponse };
                }
              } catch {
                // Ignore parse errors
              }
            }
          }
        }
        
        return firstChunk || { model: options.model, created_at: new Date().toISOString(), response: '', done: true };
        
      } else {
        // Non-stream mode
        return await response.json();
      }
      
    } catch (error: any) {
      console.error('Ollama generate failed:', error.message);
      throw error;
    }
  }
  
  /**
   * Chat completion
   */
  async chat(options: OllamaChatOptions): Promise<OllamaChatResponse> {
    try {
      const response = await fetch(`${this.baseUrl}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(options),
        signal: AbortSignal.timeout(this.timeout)
      });
      
      if (!response.ok) {
        throw new Error(`Ollama chat error: ${response.status}`);
      }
      
      if (options.stream) {
        // Stream mode
        const reader = response.body?.getReader();
        const decoder = new TextDecoder();
        
        let fullResponse = '';
        let firstChunk: OllamaChatResponse | null = null;
        
        if (reader) {
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            
            const chunk = decoder.decode(value);
            const lines = chunk.split('\n').filter(l => l.trim());
            
            for (const line of lines) {
              try {
                const data: OllamaChatResponse = JSON.parse(line);
                fullResponse += data.message.content;
                
                if (!firstChunk) {
                  firstChunk = data;
                }
                
                this.emit('chat-stream', data);
                
                if (data.done) {
                  return {
                    ...data,
                    message: { ...data.message, content: fullResponse }
                  };
                }
              } catch {
                // Ignore parse errors
              }
            }
          }
        }
        
        return firstChunk || {
          model: options.model,
          created_at: new Date().toISOString(),
          message: { role: 'assistant', content: '' },
          done: true
        };
        
      } else {
        // Non-stream mode
        return await response.json();
      }
      
    } catch (error: any) {
      console.error('Ollama chat failed:', error.message);
      throw error;
    }
  }
  
  /**
   * Get embedding for text
   */
  async embeddings(model: string, prompt: string): Promise<number[]> {
    try {
      const response = await fetch(`${this.baseUrl}/api/embeddings`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ model, prompt }),
        signal: AbortSignal.timeout(this.timeout)
      });
      
      if (!response.ok) {
        throw new Error(`Ollama embeddings error: ${response.status}`);
      }
      
      const data = await response.json();
      return data.embedding || [];
      
    } catch (error: any) {
      console.error('Ollama embeddings failed:', error.message);
      throw error;
    }
  }
  
  /**
   * Delete a model
   */
  async deleteModel(modelName: string): Promise<void> {
    try {
      const response = await fetch(`${this.baseUrl}/api/delete`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: modelName })
      });
      
      if (!response.ok) {
        throw new Error(`Failed to delete model: ${response.status}`);
      }
      
      console.log(`✅ Model ${modelName} deleted`);
      
    } catch (error: any) {
      console.error(`Failed to delete model ${modelName}:`, error.message);
      throw error;
    }
  }
  
  /**
   * Get recommended models for different use cases
   */
  getRecommendedModels(): {
    coding: string[];
    chat: string[];
    reasoning: string[];
    fast: string[];
  } {
    return {
      coding: [
        'codellama:13b',        // Best for code generation
        'deepseek-coder:6.7b',  // Fast code completion
        'phind-codellama:34b'   // Advanced code reasoning
      ],
      chat: [
        'llama2:13b',           // General conversation
        'mistral:7b',           // Fast and capable
        'mixtral:8x7b'          // High quality responses
      ],
      reasoning: [
        'llama2:70b',           // Strong reasoning
        'mixtral:8x7b',         // Mixture of experts
        'wizardlm:13b'          // Instruction following
      ],
      fast: [
        'tinyllama:1.1b',       // Ultra-fast
        'phi:2.7b',             // Microsoft Phi-2
        'mistral:7b'            // Fast and good quality
      ]
    };
  }
  
  /**
   * Check if Ollama is available
   */
  isAvailable(): boolean {
    return this.available;
  }
}
