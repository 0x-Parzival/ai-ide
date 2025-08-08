import * as vscode from 'vscode';
export declare class ModelManagerStateManager {
    private static instance;
    private stateService;
    private modelManager;
    private ollamaClient;
    private constructor();
    static getInstance(context: vscode.ExtensionContext): ModelManagerStateManager;
    initialize(): Promise<void>;
    handleModelSelection(model: string): Promise<void>;
    handleModelDownload(model: string): Promise<void>;
    handleModelRun(model: string): Promise<void>;
    refresh(): Promise<void>;
}
