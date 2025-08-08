import * as vscode from 'vscode';
import { OllamaClient } from './ollamaClient';

export interface WorkspaceState {
    openViews: string[];
    lastActiveModel: string | null;
    agentContext: string;
    modelManagerState: {
        selectedModel: string | null;
        isRunning: boolean;
    };
}

export class StateService {
    private static instance: StateService;
    private context: vscode.ExtensionContext;
    private state: WorkspaceState;
    private ollamaClient: OllamaClient;

    private constructor(context: vscode.ExtensionContext) {
        this.context = context;
        this.ollamaClient = new OllamaClient();
        this.state = this.loadState();
    }

    public static getInstance(context: vscode.ExtensionContext): StateService {
        if (!StateService.instance) {
            StateService.instance = new StateService(context);
        }
        return StateService.instance;
    }

    private loadState(): WorkspaceState {
        const savedState = this.context.globalState.get<WorkspaceState>('workspaceState');
        return savedState || {
            openViews: ['modelManagerView'], // Default to model manager open
            lastActiveModel: null,
            agentContext: '',
            modelManagerState: {
                selectedModel: null,
                isRunning: false
            }
        };
    }

    private saveState(): void {
        this.context.globalState.update('workspaceState', this.state);
    }

    public addOpenView(viewId: string): void {
        if (!this.state.openViews.includes(viewId)) {
            this.state.openViews.push(viewId);
            this.saveState();
        }
    }

    public removeOpenView(viewId: string): void {
        const index = this.state.openViews.indexOf(viewId);
        if (index > -1) {
            this.state.openViews.splice(index, 1);
            this.saveState();
        }
    }

    public getOpenViews(): string[] {
        return this.state.openViews;
    }

    public setLastActiveModel(model: string): void {
        this.state.lastActiveModel = model;
        this.saveState();
    }

    public getLastActiveModel(): string | null {
        return this.state.lastActiveModel;
    }

    public setAgentContext(context: string): void {
        this.state.agentContext = context;
        this.saveState();
    }

    public getAgentContext(): string {
        return this.state.agentContext;
    }

    public setModelManagerState(state: {
        selectedModel: string | null;
        isRunning: boolean;
    }): void {
        this.state.modelManagerState = state;
        this.saveState();
    }

    public getModelManagerState(): {
        selectedModel: string | null;
        isRunning: boolean;
    } {
        return this.state.modelManagerState;
    }

    public async restoreState(): Promise<void> {
        // Ensure model manager is always open
        if (!this.state.openViews.includes('modelManagerView')) {
            this.state.openViews.unshift('modelManagerView');
            this.saveState();
        }

        // Restore each view
        for (const view of this.state.openViews) {
            try {
                await vscode.commands.executeCommand(`cascade.show${this.capitalize(view)}`);
            } catch (error) {
                console.error(`Failed to restore view ${view}:`, error);
            }
        }

        // Check if we need to start Ollama
        if (this.state.lastActiveModel && !this.state.modelManagerState.isRunning) {
            try {
                await this.ollamaClient.isServerRunning();
            } catch (error) {
                vscode.window.showWarningMessage('Ollama server is not running. Starting it now...');
            }
        }
    }

    private capitalize(s: string): string {
        return s.charAt(0).toUpperCase() + s.slice(1);
    }
}
