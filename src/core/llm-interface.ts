import { GoogleGenerativeAI } from '@google/generative-ai';

export interface LLMInterface {
  generateText(prompt: string): Promise<string>;
}

class GeminiLLM implements LLMInterface {
  private genAI: GoogleGenerativeAI;

  constructor(apiKey: string) {
    this.genAI = new GoogleGenerativeAI(apiKey);
  }

  async generateText(prompt: string): Promise<string> {
    const configuredModel = (process.env.GEMINI_TEXT_MODEL || '').trim() || 'gemini-2.5-pro';
    const fallbackModels = ['gemini-2.5-flash', 'gemini-2.5-flash-lite', 'gemini-2.0-flash'];
    const modelCandidates = Array.from(new Set([configuredModel, ...fallbackModels]));
    const attemptErrors: Array<{ model: string; error: any }> = [];

    for (const modelId of modelCandidates) {
      try {
        const model = this.genAI.getGenerativeModel({ model: modelId });
        const result = await model.generateContent(prompt);
        const response = await result.response;

        if (modelId !== configuredModel) {
          console.warn(`[GeminiLLM] Falling back to model '${modelId}' after '${configuredModel}' failed.`);
        }

        return response.text();
      } catch (error: any) {
        attemptErrors.push({ model: modelId, error });

        const status = error?.status ?? error?.response?.status;
        const message = error?.message ? String(error.message) : '';
        const isMissingModel = status === 404 || /404/.test(message) || /model(\s|\S)*not\s+found/i.test(message);

        console.warn(`[GeminiLLM] Model '${modelId}' failed (${status || 'unknown status'}): ${message || error}`);

        // Continue to next candidate when the model is unavailable or not found.
        if (isMissingModel) {
          continue;
        }

        // For other errors, still try remaining fallbacks in case they succeed.
        continue;
      }
    }

    const errorMessages = attemptErrors
      .map(({ model, error }, index) => {
        const status = error?.status ?? error?.response?.status ?? 'unknown';
        const message = error?.message ?? String(error);
        return `Attempt ${index + 1} with '${model}' failed (status: ${status}): ${message}`;
      })
      .join('; ');

    throw new Error(`Failed to generate text with configured Gemini models. ${errorMessages}`);
  }
}

let llmInstance: LLMInterface | null = null;

export function getLLMInterface(): LLMInterface {
  if (!llmInstance) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error('GEMINI_API_KEY not found in environment variables.');
    }
    llmInstance = new GeminiLLM(apiKey);
  }
  return llmInstance;
}