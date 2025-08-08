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
Object.defineProperty(exports, "__esModule", { value: true });
exports.ModelManagerStateManager = void 0;
const vscode = __importStar(require("vscode"));
const stateService_1 = require("../services/stateService");
const modelManagerProvider_1 = require("../modelManagerProvider");
const ollamaClient_1 = require("../services/ollamaClient");
class ModelManagerStateManager {
    constructor(context) {
        this.stateService = stateService_1.StateService.getInstance(context);
        this.ollamaClient = new ollamaClient_1.OllamaClient();
        this.modelManager = new modelManagerProvider_1.ModelManagerProvider(this.ollamaClient);
    }
    static getInstance(context) {
        if (!ModelManagerStateManager.instance) {
            ModelManagerStateManager.instance = new ModelManagerStateManager(context);
        }
        return ModelManagerStateManager.instance;
    }
    async initialize() {
        // Load model manager state
        const state = this.stateService.getModelManagerState();
        // If we have a selected model and it's running, ensure it's still running
        if (state.selectedModel) {
            try {
                const isRunning = await this.ollamaClient.isModelRunning(state.selectedModel);
                this.stateService.setModelManagerState({
                    selectedModel: state.selectedModel,
                    isRunning: isRunning
                });
            }
            catch (error) {
                console.error('Error checking model state:', error);
                this.stateService.setModelManagerState({
                    selectedModel: null,
                    isRunning: false
                });
            }
        }
    }
    async handleModelSelection(model) {
        try {
            // Update state
            const isRunning = await this.ollamaClient.isModelRunning(model);
            this.stateService.setModelManagerState({
                selectedModel: model,
                isRunning: isRunning
            });
            // Refresh view
            this.modelManager.refresh();
        }
        catch (error) {
            console.error('Error handling model selection:', error);
            vscode.window.showErrorMessage('Failed to select model');
        }
    }
    async handleModelDownload(model) {
        try {
            if (!model) {
                throw new Error('Model name is required');
            }
            // Get model info
            const modelInfo = await this.ollamaClient.getModelInfo(model);
            if (!modelInfo) {
                throw new Error(`Model ${model} not found`);
            }
            // Check if model is running
            const isRunning = await this.ollamaClient.isModelRunning(model);
            if (isRunning) {
                vscode.window.showInformationMessage(`Model ${model} is already running!`);
                return;
            }
            // Show confirmation dialog
            const confirm = await vscode.window.showInformationMessage(`About to download ${model} (${modelInfo.size}):
${modelInfo.description}

Do you want to proceed?`, { modal: true }, 'Download', 'Cancel') || 'Cancel';
            if (confirm !== 'Download') {
                return;
            }
            // Download model
            await vscode.window.withProgress({
                location: vscode.ProgressLocation.Notification,
                title: `Downloading model ${model}`
            }, async (progressReporter) => {
                await this.ollamaClient.downloadModel(model);
            });
            // Update state
            this.stateService.setLastActiveModel(model);
            vscode.window.showInformationMessage(`Model ${model} downloaded successfully!`);
            this.modelManager.refresh();
        }
        catch (error) {
            console.error('Error downloading model:', error);
            vscode.window.showErrorMessage(`Failed to download model: ${error instanceof Error ? error.message : String(error)}`);
        }
    }
    async handleModelRun(model) {
        try {
            if (!model) {
                throw new Error('Model name is required');
            }
            // Check if model is running
            const isRunning = await this.ollamaClient.isModelRunning(model);
            if (isRunning) {
                vscode.window.showInformationMessage(`Model ${model} is already running!`);
                return;
            }
            // Start model
            await this.ollamaClient.generateCompletion(model, [
                { role: 'system', content: 'You are a helpful assistant.' }
            ]);
            // Wait for model to be ready
            await new Promise((resolve) => {
                setTimeout(() => {
                    this.stateService.setModelManagerState({
                        selectedModel: model,
                        isRunning: true
                    });
                    resolve();
                }, 2000);
            });
            vscode.window.showInformationMessage(`Model ${model} is ready to use!`);
        }
        catch (error) {
            console.error('Error running model:', error);
            vscode.window.showErrorMessage(`Failed to run model: ${error instanceof Error ? error.message : String(error)}`);
        }
    }
    async refresh() {
        try {
            this.modelManager.refresh();
        }
        catch (error) {
            console.error('Error refreshing model manager:', error);
        }
    }
}
exports.ModelManagerStateManager = ModelManagerStateManager;
