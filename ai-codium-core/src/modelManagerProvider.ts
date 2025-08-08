import * as vscode from 'vscode';
import { OllamaClient, ChatMessage } from './services/ollamaClient';

export class ModelItem extends vscode.TreeItem {
    public readonly name: string;
    public readonly contextValue: string;
    public readonly command?: { command: string; title: string; arguments: any[] };

    constructor(
        name: string,
        collapsibleState: vscode.TreeItemCollapsibleState,
        contextValue: string,
        command?: { command: string; title: string; arguments: any[] }
    ) {
        super(name, collapsibleState);
        this.name = name;
        this.contextValue = contextValue;
        this.command = command;
    }
}

export class ModelManagerProvider implements vscode.TreeDataProvider<ModelItem> {
    private models: ModelItem[] = [];
    private _onDidChangeTreeData: vscode.EventEmitter<ModelItem | undefined> = new vscode.EventEmitter<ModelItem | undefined>();
    readonly onDidChangeTreeData: vscode.Event<ModelItem | undefined> = this._onDidChangeTreeData.event;

    constructor(private ollamaClient: OllamaClient) {
        this.refresh();
    }

    async refresh(): Promise<void> {
        try {
            const models = await this.ollamaClient.listModels();
            this.models = models.map(model => new ModelItem(
                model.name,
                vscode.TreeItemCollapsibleState.None,
                'model',
                {
                    command: 'cmm.selectModel',
                    title: 'Select Model',
                    arguments: [model.name]
                }
            ));
            this._onDidChangeTreeData.fire(undefined);
        } catch (error) {
            console.error('Error refreshing models:', error);
            this.models = [];
            this._onDidChangeTreeData.fire(undefined);
        }
    }

    getTreeItem(element: ModelItem): vscode.TreeItem {
        return element;
    }

    getChildren(element?: ModelItem): vscode.ProviderResult<ModelItem[]> {
        return element ? [] : this.models;
    }

    async isModelRunning(modelName: string): Promise<boolean> {
        try {
            return await this.ollamaClient.isModelRunning(modelName);
        } catch (error) {
            console.error('Error checking model status:', error);
            return false;
        }
    }

    async pullModel(modelName: string, onProgress?: (progress: number) => void): Promise<void> {
        try {
            await this.ollamaClient.downloadModel(modelName);
        } catch (error) {
            throw new Error(`Failed to download model ${modelName}: ${error}`);
        }
    }

    async chatCompletion(modelName: string, messages: ChatMessage[]): Promise<void> {
        try {
            await this.ollamaClient.generateCompletion(modelName, messages);
        } catch (error) {
            throw new Error(`Failed to generate completion with model ${modelName}: ${error}`);
        }
    }
}
