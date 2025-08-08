import * as vscode from 'vscode';
export declare class AIViewProvider implements vscode.WebviewViewProvider {
    private _view?;
    private _document?;
    private readonly _extensionUri;
    private _ollamaClient;
    private _modelManager;
    private _viewId;
    constructor(extensionUri: vscode.Uri, viewId: string);
    private loadHtmlContent;
    resolveWebviewView(webviewView: vscode.WebviewView, context: vscode.WebviewViewResolveContext, _token: vscode.CancellationToken): Promise<void>;
    private _handleInstallModel;
    private _handleChat;
    private _handleExecuteTask;
    private _getHtmlForWebview;
}
