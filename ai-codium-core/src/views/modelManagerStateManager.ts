import * as vscode from 'vscode';
import { StateService } from '../services/stateService';
import { ModelManagerProvider } from '../modelManagerProvider';
import { OllamaClient } from '../services/ollamaClient';

export class ModelManagerStateManager {
    private static instance: ModelManagerStateManager;
    private stateService: StateService;
    private modelManager: ModelManagerProvider;
    private ollamaClient: OllamaClient;

    private constructor(context: vscode.ExtensionContext) {
        this.stateService = StateService.getInstance(context);
        this.ollamaClient = new OllamaClient();
        this.modelManager = new ModelManagerProvider(this.ollamaClient);
    }

    public static getInstance(context: vscode.ExtensionContext): ModelManagerStateManager {
        if (!ModelManagerStateManager.instance) {
            ModelManagerStateManager.instance = new ModelManagerStateManager(context);
        }
        return ModelManagerStateManager.instance;
    }

    public async initialize(): Promise<void> {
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
            } catch (error) {
                console.error('Error checking model state:', error);
                this.stateService.setModelManagerState({
                    selectedModel: null,
                    isRunning: false
                });
            }
        }
    }

    public async handleModelSelection(model: string): Promise<void> {
        try {
            // Update state
            const isRunning = await this.ollamaClient.isModelRunning(model);
            this.stateService.setModelManagerState({
                selectedModel: model,
                isRunning: isRunning
            });

            // Refresh view
            this.modelManager.refresh();
        } catch (error) {
            console.error('Error handling model selection:', error);
            vscode.window.showErrorMessage('Failed to select model');
        }
    }

    public async handleModelDownload(model: string): Promise<void> {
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
            const confirm = await vscode.window.showInformationMessage(
                `About to download ${model} (${modelInfo.size}):
${modelInfo.description}

Do you want to proceed?`,
                { modal: true },
                'Download',
                'Cancel'
            ) as 'Download' | 'Cancel' || 'Cancel';

            if (confirm !== 'Download') {
                return;
            }

            // Download model
            await vscode.window.withProgress({
                location: vscode.ProgressLocation.Notification,
                title: `Downloading model ${model}`
            }, async (progressReporter: vscode.Progress<{ message?: string; increment?: number }>) => {
                await this.ollamaClient.downloadModel(model);
            });

            // Update state
            this.stateService.setLastActiveModel(model);
            
            vscode.window.showInformationMessage(`Model ${model} downloaded successfully!`);
            this.modelManager.refresh();
        } catch (error: unknown) {
            console.error('Error downloading model:', error);
            vscode.window.showErrorMessage(`Failed to download model: ${error instanceof Error ? error.message : String(error)}`);
        }
    }

    public async handleModelRun(model: string): Promise<void> {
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
            await new Promise<void>((resolve: () => void) => {
                setTimeout(() => {
                    this.stateService.setModelManagerState({
                        selectedModel: model,
                        isRunning: true
                    });
                    resolve();
                }, 2000);
            });

            vscode.window.showInformationMessage(`Model ${model} is ready to use!`);
        } catch (error: unknown) {
            console.error('Error running model:', error);
            vscode.window.showErrorMessage(`Failed to run model: ${error instanceof Error ? error.message : String(error)}`);
        }
    }

    public async refresh(): Promise<void> {
        try {
            this.modelManager.refresh();
        } catch (error) {
            console.error('Error refreshing model manager:', error);
        }
    }
}
