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
exports.AIViewProvider = void 0;
const vscode = __importStar(require("vscode"));
const ollamaClient_1 = require("../services/ollamaClient");
const modelManagerProvider_1 = require("../modelManagerProvider");
const codingAgent_1 = require("../agents/codingAgent");
class AIViewProvider {
    constructor(extensionUri, viewId) {
        console.log('AIViewProvider constructed for view:', viewId);
        console.log('Extension URI:', extensionUri.fsPath);
        console.log('View ID:', viewId);
        this._extensionUri = extensionUri;
        this._viewId = viewId;
        this._ollamaClient = new ollamaClient_1.OllamaClient();
        this._modelManager = new modelManagerProvider_1.ModelManagerProvider(this._ollamaClient);
        // Handle view ID mapping
        if (viewId === 'planning') {
            this._viewId = 'planningView';
        }
        else if (viewId === 'chat') {
            this._viewId = 'agentChatView';
        }
        else if (viewId === 'modelManager') {
            this._viewId = 'modelManagerView';
        }
    }
    async loadHtmlContent(htmlPath) {
        try {
            const htmlFile = vscode.Uri.joinPath(this._extensionUri, 'media', htmlPath);
            const content = await vscode.workspace.fs.readFile(htmlFile);
            return Buffer.from(content).toString('utf8');
        }
        catch (error) {
            console.error('Error loading HTML content:', error);
            throw new Error(`Failed to load HTML content: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
    }
    async resolveWebviewView(webviewView, context, _token) {
        this._view = webviewView;
        webviewView.webview.options = {
            enableScripts: true,
            localResourceRoots: [this._extensionUri]
        };
        // Get the appropriate HTML file based on view ID
        let htmlPath;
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
        }
        catch (error) {
            console.error('Error loading HTML content:', error);
            webviewView.webview.html = `
                <div style="padding: 20px; color: var(--vscode-editor-foreground)">
                    Error loading view content: ${error instanceof Error ? error.message : String(error)}
                </div>
            `;
        }
        // Handle messages from webview
        webviewView.webview.onDidReceiveMessage(async (message) => {
            switch (message.command) {
                case 'requestModelList':
                    try {
                        const models = await this._ollamaClient.listModels();
                        webviewView.webview.postMessage({
                            command: 'modelList',
                            models: models
                        });
                    }
                    catch (error) {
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
                    }
                    catch (error) {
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
                    }
                    catch (error) {
                        console.error('Error running model:', error);
                        webviewView.webview.postMessage({
                            command: 'showError',
                            message: error instanceof Error ? error.message : 'Failed to run model'
                        });
                    }
                    break;
                case 'chat':
                    try {
                        const messages = [
                            { role: 'user', content: message.prompt }
                        ];
                        const response = await this._ollamaClient.generateCompletion(message.model, messages);
                        webviewView.webview.postMessage({
                            command: 'updateChat',
                            response: response
                        });
                    }
                    catch (error) {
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
    async _handleInstallModel(modelName) {
        var _a, _b;
        try {
            await this._ollamaClient.downloadModel(modelName);
            (_a = this._view) === null || _a === void 0 ? void 0 : _a.webview.postMessage({ command: 'modelInstalled', modelName });
        }
        catch (error) {
            (_b = this._view) === null || _b === void 0 ? void 0 : _b.webview.postMessage({ command: 'error', message: error.message });
        }
    }
    async _handleChat(prompt, modelName) {
        var _a, _b;
        try {
            const messages = [{ role: 'user', content: prompt }];
            const response = await this._ollamaClient.generateCompletion(modelName, messages);
            (_a = this._view) === null || _a === void 0 ? void 0 : _a.webview.postMessage({ command: 'chatResponse', response });
        }
        catch (error) {
            (_b = this._view) === null || _b === void 0 ? void 0 : _b.webview.postMessage({ command: 'error', message: error.message });
        }
    }
    async _handleExecuteTask(task, modelName) {
        var _a, _b;
        try {
            const agent = new codingAgent_1.CodingAgent(this._ollamaClient);
            const observations = await agent.processTask(task);
            (_a = this._view) === null || _a === void 0 ? void 0 : _a.webview.postMessage({ command: 'taskCompleted', observations });
        }
        catch (error) {
            (_b = this._view) === null || _b === void 0 ? void 0 : _b.webview.postMessage({ command: 'error', message: error.message });
        }
    }
    _getHtmlForWebview(webview) {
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
exports.AIViewProvider = AIViewProvider;
