import * as vscode from 'vscode';
import { OllamaClient, ChatMessage } from './services/ollamaClient';
export declare class ModelItem extends vscode.TreeItem {
    readonly name: string;
    readonly contextValue: string;
    readonly command?: {
        command: string;
        title: string;
        arguments: any[];
    };
    constructor(name: string, collapsibleState: vscode.TreeItemCollapsibleState, contextValue: string, command?: {
        command: string;
        title: string;
        arguments: any[];
    });
}
export declare class ModelManagerProvider implements vscode.TreeDataProvider<ModelItem> {
    private ollamaClient;
    private models;
    private _onDidChangeTreeData;
    readonly onDidChangeTreeData: vscode.Event<ModelItem | undefined>;
    constructor(ollamaClient: OllamaClient);
    refresh(): Promise<void>;
    getTreeItem(element: ModelItem): vscode.TreeItem;
    getChildren(element?: ModelItem): vscode.ProviderResult<ModelItem[]>;
    isModelRunning(modelName: string): Promise<boolean>;
    pullModel(modelName: string, onProgress?: (progress: number) => void): Promise<void>;
    chatCompletion(modelName: string, messages: ChatMessage[]): Promise<void>;
}
