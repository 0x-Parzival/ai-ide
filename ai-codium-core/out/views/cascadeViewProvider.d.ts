import * as vscode from 'vscode';
import { OllamaClient } from '../services/ollamaClient';
import { StateService } from '../services/stateService';
export declare class CascadeViewProvider implements vscode.WebviewViewProvider {
    private _webviewView;
    private currentView;
    private _ollamaClient;
    private _stateService;
    private _extensionUri;
    constructor(ollamaClient: OllamaClient, stateService: StateService, extensionUri: vscode.Uri);
    resolveWebviewView(webviewView: vscode.WebviewView, context: vscode.WebviewViewResolveContext, token: vscode.CancellationToken): void | Thenable<void>;
    showView(viewId?: string): Promise<void>;
    private updateWebviewContent;
    private getHtmlTemplate;
    loadModels(): Promise<void>;
    downloadModel(modelName: string): Promise<void>;
    runModel(modelName: string): Promise<void>;
    private handleWebviewMessages;
    private generateNonce;
}
