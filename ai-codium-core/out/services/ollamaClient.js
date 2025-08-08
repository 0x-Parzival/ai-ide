"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.OllamaClient = void 0;
const vscode = __importStar(require("vscode"));
const axios_1 = __importDefault(require("axios"));
class OllamaClient {
    constructor() {
        this.baseUrl = vscode.workspace.getConfiguration('ai-codium').get('ollamaEndpoint', 'http://localhost:11434');
    }
    async isServerRunning() {
        try {
            await axios_1.default.get(`${this.baseUrl}/api/tags`, { timeout: 5000 });
            return true;
        }
        catch (error) {
            console.error('Ollama server check failed:', error);
            return false;
        }
    }
    async listModels() {
        try {
            const response = await axios_1.default.get(`${this.baseUrl}/api/tags`, { timeout: 5000 });
            const models = response.data.models || [];
            if (models.length === 0) {
                console.log('No models found on Ollama server');
            }
            return models.map((model) => ({
                name: model.name,
                modified_at: model.modified_at,
                size: model.size,
                description: `${model.name} (${this.formatSize(model.size)})`,
                running: false
            }));
        }
        catch (error) {
            const errorMessage = error instanceof Error ? error.message : 'Unknown error';
            throw new Error(`Failed to list models: ${errorMessage}`);
        }
    }
    async downloadModel(modelName) {
        try {
            await this.pullModel(modelName);
        }
        catch (error) {
            throw new Error(`Failed to download model ${modelName}: ${error}`);
        }
    }
    async pullModel(modelName, onProgress) {
        try {
            const response = await axios_1.default.post(`${this.baseUrl}/api/pull`, {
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
        }
        catch (error) {
            throw new Error(`Failed to pull model ${modelName}: ${error}`);
        }
    }
    async getModelInfo(model) {
        try {
            const modelInfo = await this.listModels();
            const foundModel = modelInfo.find(m => m.name === model);
            if (!foundModel)
                return null;
            return {
                size: this.formatSize(foundModel.size),
                description: `${model} (${this.formatSize(foundModel.size)})`
            };
        }
        catch (error) {
            console.error('Failed to get model info:', error);
            return null;
        }
    }
    async generateCompletion(model, messages) {
        var _a;
        try {
            const response = await axios_1.default.post(`${this.baseUrl}/api/chat`, {
                model,
                messages,
                stream: false
            }, { timeout: 30000 });
            return ((_a = response.data.message) === null || _a === void 0 ? void 0 : _a.content) || '';
        }
        catch (error) {
            throw new Error(`Failed to generate completion: ${error}`);
        }
    }
    async chat(model, messages) {
        var _a;
        try {
            const response = await axios_1.default.post(`${this.baseUrl}/api/chat`, {
                model,
                messages,
                stream: false
            }, { timeout: 30000 });
            return ((_a = response.data.message) === null || _a === void 0 ? void 0 : _a.content) || '';
        }
        catch (error) {
            throw new Error(`Failed to chat: ${error}`);
        }
    }
    async chatCompletion(model, messages) {
        var _a;
        try {
            const response = await axios_1.default.post(`${this.baseUrl}/api/chat`, {
                model,
                messages,
                stream: false
            }, { timeout: 30000 });
            return ((_a = response.data.message) === null || _a === void 0 ? void 0 : _a.content) || '';
        }
        catch (error) {
            throw new Error(`Failed to chat: ${error}`);
        }
    }
    async isModelRunning(modelName) {
        try {
            const models = await this.listModels();
            return models.some(model => model.name === modelName);
        }
        catch (error) {
            console.error('Error checking model status:', error);
            return false;
        }
    }
    async getAvailableModels() {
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
    formatSize(bytes) {
        if (bytes === 0)
            return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    }
}
exports.OllamaClient = OllamaClient;
