import * as vscode from 'vscode';
export interface WorkspaceState {
    openViews: string[];
    lastActiveModel: string | null;
    agentContext: string;
    modelManagerState: {
        selectedModel: string | null;
        isRunning: boolean;
    };
}
export declare class StateService {
    private static instance;
    private context;
    private state;
    private ollamaClient;
    private constructor();
    static getInstance(context: vscode.ExtensionContext): StateService;
    private loadState;
    private saveState;
    addOpenView(viewId: string): void;
    removeOpenView(viewId: string): void;
    getOpenViews(): string[];
    setLastActiveModel(model: string): void;
    getLastActiveModel(): string | null;
    setAgentContext(context: string): void;
    getAgentContext(): string;
    setModelManagerState(state: {
        selectedModel: string | null;
        isRunning: boolean;
    }): void;
    getModelManagerState(): {
        selectedModel: string | null;
        isRunning: boolean;
    };
    restoreState(): Promise<void>;
    private capitalize;
}
