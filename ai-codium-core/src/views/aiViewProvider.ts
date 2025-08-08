import * as vscode from 'vscode';
import { OllamaClient, ChatMessage } from '../services/ollamaClient';
import { ModelManagerProvider } from '../modelManagerProvider';
import { CodingAgent } from '../agents/codingAgent';
import * as fs from 'fs';

export class AIViewProvider implements vscode.WebviewViewProvider {
    private _view?: vscode.WebviewView;
    private _document?: vscode.TextDocument;
    private readonly _extensionUri: vscode.Uri;
    private _ollamaClient: OllamaClient;
    private _modelManager: ModelManagerProvider;
    private _viewId: string;

    constructor(extensionUri: vscode.Uri, viewId: string) {
        console.log('AIViewProvider constructed for view:', viewId);
        console.log('Extension URI:', extensionUri.fsPath);
        console.log('View ID:', viewId);
        this._extensionUri = extensionUri;
        this._viewId = viewId;
        this._ollamaClient = new OllamaClient();
        this._modelManager = new ModelManagerProvider(this._ollamaClient);
        
        // Handle view ID mapping
        if (viewId === 'planning') {
            this._viewId = 'planningView';
        } else if (viewId === 'chat') {
            this._viewId = 'agentChatView';
        } else if (viewId === 'modelManager') {
            this._viewId = 'modelManagerView';
        }
    }

    private async loadHtmlContent(htmlPath: string): Promise<string> {
        try {
            const htmlFile = vscode.Uri.joinPath(this._extensionUri, 'media', htmlPath);
            const content = await vscode.workspace.fs.readFile(htmlFile);
            return Buffer.from(content).toString('utf8');
        } catch (error) {
            console.error('Error loading HTML content:', error);
            throw new Error(`Failed to load HTML content: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
    }


    public async resolveWebviewView(
        webviewView: vscode.WebviewView,
        context: vscode.WebviewViewResolveContext,
        _token: vscode.CancellationToken
    ): Promise<void> {
        this._view = webviewView;

        webviewView.webview.options = {
            enableScripts: true,
            localResourceRoots: [this._extensionUri]
        };

        // Get the appropriate HTML file based on view ID
        let htmlPath: string;
        switch (this._viewId) {
            case 'cascade':
                htmlPath = 'cascade.html';
                break;
            case 'planningView':
                htmlPath = 'planning.html';
                break;
            case 'agentChatView':
                htmlPath = 'chat.html';
                break;
            case 'modelManagerView':
                htmlPath = 'modelManager.html';
                break;
            default:
                htmlPath = 'cascade.html';
        }

        try {
            const htmlContent = await this.loadHtmlContent(htmlPath);
            webviewView.webview.html = htmlContent;
        } catch (error) {
            console.error('Error loading HTML content:', error);
            webviewView.webview.html = `
                <div style="padding: 20px; color: var(--vscode-editor-foreground)">
                    Error loading view content: ${error instanceof Error ? error.message : String(error)}
                </div>
            `;
        }

        // Handle messages from webview
        webviewView.webview.onDidReceiveMessage(async (message: { command: string; [key: string]: any }) => {
            switch (message.command) {
                case 'requestModelList':
                    try {
                        const models = await this._ollamaClient.listModels();
                        webviewView.webview.postMessage({
                            command: 'modelList',
                            models: models
                        });
                    } catch (error) {
                        console.error('Error loading models:', error);
                        webviewView.webview.postMessage({
                            command: 'showError',
                            message: error instanceof Error ? error.message : 'Failed to load models'
                        });
                    }
                    break;
                case 'downloadModel':
                    try {
                        await this._ollamaClient.downloadModel(message.modelName);
                        webviewView.webview.postMessage({
                            command: 'showMessage',
                            message: 'Model downloaded successfully'
                        });
                    } catch (error) {
                        console.error('Error downloading model:', error);
                        webviewView.webview.postMessage({
                            command: 'showError',
                            message: error instanceof Error ? error.message : 'Failed to download model'
                        });
                    }
                    break;
                case 'runModel':
                    try {
                        await this._ollamaClient.downloadModel(message.modelName);
                        webviewView.webview.postMessage({
                            command: 'showMessage',
                            message: 'Model running successfully'
                        });
                    } catch (error) {
                        console.error('Error running model:', error);
                        webviewView.webview.postMessage({
                            command: 'showError',
                            message: error instanceof Error ? error.message : 'Failed to run model'
                        });
                    }
                    break;
                case 'chat':
                    try {
                        const messages: ChatMessage[] = [
                            { role: 'user', content: message.prompt }
                        ];
                        const response = await this._ollamaClient.generateCompletion(message.model, messages);
                        webviewView.webview.postMessage({
                            command: 'updateChat',
                            response: response
                        });
                    } catch (error) {
                        console.error('Error in chat:', error);
                        webviewView.webview.postMessage({
                            command: 'showError',
                            message: error instanceof Error ? error.message : 'Chat failed'
                        });
                    }
                    break;
            }
        });
    }

    private async _handleInstallModel(modelName: string): Promise<void> {
        try {
            await this._ollamaClient.downloadModel(modelName);
            this._view?.webview.postMessage({ command: 'modelInstalled', modelName });
        } catch (error) {
            this._view?.webview.postMessage({ command: 'error', message: (error as Error).message });
        }
    }

    private async _handleChat(prompt: string, modelName: string): Promise<void> {
        try {
            const messages: ChatMessage[] = [{ role: 'user', content: prompt }];
            const response = await this._ollamaClient.generateCompletion(modelName, messages);
            this._view?.webview.postMessage({ command: 'chatResponse', response });
        } catch (error) {
            this._view?.webview.postMessage({ command: 'error', message: (error as Error).message });
        }
    }

    private async _handleExecuteTask(task: string, modelName: string): Promise<void> {
        try {
            const agent = new CodingAgent(this._ollamaClient);
            const observations = await agent.processTask(task);
            this._view?.webview.postMessage({ command: 'taskCompleted', observations });
        } catch (error) {
            this._view?.webview.postMessage({ command: 'error', message: (error as Error).message });
        }
    }

    private _getHtmlForWebview(webview: vscode.Webview): string {
        const scriptUri = webview.asWebviewUri(vscode.Uri.joinPath(this._extensionUri, 'media', 'main.js'));
        const styleUri = webview.asWebviewUri(vscode.Uri.joinPath(this._extensionUri, 'media', 'styles.css'));

        return `<!DOCTYPE html>
        <html lang="en">
        <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>AI-Codium</title>
            <link href="${styleUri}" rel="stylesheet"/>
        </head>
        <body>
            <div class="container">
                <div class="sidebar">
                    <div class="tab" id="models-tab">Models</div>
                    <div class="tab" id="chat-tab">Chat</div>
                    <div class="tab" id="tasks-tab">Tasks</div>
                </div>
                <div class="content">
                    <div id="models-view" class="view">
                        <h2>Available Models</h2>
                        <select id="model-select">
                            <option value="codellama">CodeLlama</option>
                            <option value="llama2">Llama 2</option>
                            <option value="mistral">Mistral</option>
                        </select>
                        <button id="install-model">Install Model</button>
                        <div id="model-list"></div>
                    </div>
                    <div id="chat-view" class="view hidden">
                        <h2>Chat</h2>
                        <select id="chat-model-select"></select>
                        <textarea id="chat-input" placeholder="Type your message here..."></textarea>
                        <button id="send-chat">Send</button>
                        <div id="chat-messages"></div>
                    </div>
                    <div id="tasks-view" class="view hidden">
                        <h2>Tasks</h2>
                        <select id="task-model-select"></select>
                        <textarea id="task-input" placeholder="Describe your task..."></textarea>
                        <button id="execute-task">Execute Task</button>
                        <div id="task-results"></div>
                    </div>
                </div>
            </div>
            <script src="${scriptUri}"></script>
        </body>
        </html>`;
    }
}
