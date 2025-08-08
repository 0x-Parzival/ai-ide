import * as vscode from 'vscode';
import axios from 'axios';

export interface OllamaModel {
  name: string;
  modified_at: string;
  size: number;
  description?: string;
  running?: boolean;
}

export interface ChatMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

export class OllamaClient {
  private baseUrl: string;

  constructor() {
    this.baseUrl = vscode.workspace.getConfiguration('ai-codium').get('ollamaEndpoint', 'http://localhost:11434');
  }

  public async isServerRunning(): Promise<boolean> {
    try {
      await axios.get(`${this.baseUrl}/api/tags`, { timeout: 5000 });
      return true;
    } catch (error) {
      console.error('Ollama server check failed:', error);
      return false;
    }
  }

  public async listModels(): Promise<OllamaModel[]> {
    try {
      const response = await axios.get(`${this.baseUrl}/api/tags`, { timeout: 5000 });
      const models = response.data.models || [];

      if (models.length === 0) {
        console.log('No models found on Ollama server');
      }

      return models.map((model: any) => ({
        name: model.name,
        modified_at: model.modified_at,
        size: model.size,
        description: `${model.name} (${this.formatSize(model.size)})`,
        running: false
      }));
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      throw new Error(`Failed to list models: ${errorMessage}`);
    }
  }

  public async downloadModel(modelName: string): Promise<void> {
    try {
      await this.pullModel(modelName);
    } catch (error) {
      throw new Error(`Failed to download model ${modelName}: ${error}`);
    }
  }

  private async pullModel(modelName: string, onProgress?: (progress: number) => void): Promise<void> {
    try {
      const response = await axios.post(`${this.baseUrl}/api/pull`, {
        name: modelName
      }, {
        timeout: 300000, // 5 minutes timeout for model download
        onDownloadProgress: (progressEvent) => {
          if (onProgress && progressEvent.total) {
            const progress = Math.round((progressEvent.loaded / progressEvent.total) * 100);
            onProgress(progress);
          }
        }
      });

      console.log(`Model ${modelName} pulled successfully`);
    } catch (error) {
      throw new Error(`Failed to pull model ${modelName}: ${error}`);
    }
  }

  public async getModelInfo(model: string): Promise<{ size: string; description: string } | null> {
    try {
      const modelInfo = await this.listModels();
      const foundModel = modelInfo.find(m => m.name === model);
      if (!foundModel) return null;

      return {
        size: this.formatSize(foundModel.size),
        description: `${model} (${this.formatSize(foundModel.size)})`
      };
    } catch (error) {
      console.error('Failed to get model info:', error);
      return null;
    }
  }

  public async generateCompletion(model: string, messages: ChatMessage[]): Promise<string> {
    try {
      const response = await axios.post(`${this.baseUrl}/api/chat`, {
        model,
        messages,
        stream: false
      }, { timeout: 30000 });

      return response.data.message?.content || '';
    } catch (error) {
      throw new Error(`Failed to generate completion: ${error}`);
    }
  }

  public async chat(model: string, messages: ChatMessage[]): Promise<string> {
    try {
      const response = await axios.post(`${this.baseUrl}/api/chat`, {
        model,
        messages,
        stream: false
      }, { timeout: 30000 });

      return response.data.message?.content || '';
    } catch (error) {
      throw new Error(`Failed to chat: ${error}`);
    }
  }

  public async chatCompletion(model: string, messages: ChatMessage[]): Promise<string> {
    try {
      const response = await axios.post(`${this.baseUrl}/api/chat`, {
        model,
        messages,
        stream: false
      }, { timeout: 30000 });

      return response.data.message?.content || '';
    } catch (error) {
      throw new Error(`Failed to chat: ${error}`);
    }
  }

  public async isModelRunning(modelName: string): Promise<boolean> {
    try {
      const models = await this.listModels();
      return models.some(model => model.name === modelName);
    } catch (error) {
      console.error('Error checking model status:', error);
      return false;
    }
  }

  public async getAvailableModels(): Promise<string[]> {
    // Popular coding models available on Ollama
    return [
      'codellama:7b',
      'codellama:13b',
      'deepseek-coder:6.7b',
      'deepseek-coder:33b',
      'llama3.2:3b',
      'llama3.2:8b',
      'phi3:3.8b',
      'phi3:14b',
      'mistral:7b',
      'granite-code:8b',
      'granite-code:20b',
      'qwen2.5-coder:7b',
      'starcoder2:7b',
      'starcoder2:15b'
    ];
  }

  private formatSize(bytes: number): string {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }
}