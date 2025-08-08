import axios from 'axios';

const OLLAMA_API_URL = 'http://localhost:11434';

interface OllamaResponse {
  response: string;
  done: boolean;
}

interface OllamaError {
  error: string;
}

export interface OllamaModel {
  name: string;
  path: string;
  size: number;
}

export class OllamaService {
  private static instance: OllamaService;

  private constructor() {}

  public static getInstance(): OllamaService {
    if (!OllamaService.instance) {
      OllamaService.instance = new OllamaService();
    }
    return OllamaService.instance;
  }

  async listModels(): Promise<OllamaModel[]> {
    try {
      const response = await axios.get(`${OLLAMA_API_URL}/api/tags`);
      return response.data.models;
    } catch (error) {
      console.error('Error listing Ollama models:', error);
      throw error;
    }
  }

  async *generateResponse(
    model: string,
    prompt: string,
    options: {
      temperature?: number;
      top_p?: number;
      top_k?: number;
      repetition_penalty?: number;
      max_tokens?: number;
    } = {}
  ): AsyncGenerator<string> {
    try {
      const response = await axios.post(
        `${OLLAMA_API_URL}/api/generate`,
        {
          model,
          prompt,
          stream: true,
          options,
        },
        {
          responseType: 'stream',
        }
      );

      const reader = response.data.getReader();
      const decoder = new TextDecoder();

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const text = decoder.decode(value);
        const lines = text.split('\n');

        for (const line of lines) {
          if (!line.trim()) continue;
          try {
            const data = JSON.parse(line);
            if (data.response) {
              yield data.response;
            }
          } catch (e) {
            console.error('Error parsing Ollama response:', e);
          }
        }
      }
    } catch (error) {
      console.error('Error generating response:', error);
      throw error;
    }
  }

  async pullModel(modelName: string): Promise<void> {
    try {
      await axios.post(`${OLLAMA_API_URL}/api/pull`, { name: modelName });
    } catch (error) {
      console.error('Error pulling Ollama model:', error);
      throw error;
    }
  }
}

// Export singleton instance
export const ollamaService = OllamaService.getInstance();
