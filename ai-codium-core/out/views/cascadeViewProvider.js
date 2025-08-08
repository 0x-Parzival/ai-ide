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
exports.CascadeViewProvider = void 0;
const vscode = __importStar(require("vscode"));
class CascadeViewProvider {
    constructor(ollamaClient, stateService, extensionUri) {
        this.currentView = 'welcome';
        this._ollamaClient = ollamaClient;
        this._stateService = stateService;
        this._extensionUri = extensionUri;
    }
    resolveWebviewView(webviewView, context, token) {
        this._webviewView = webviewView;
        // Set webview options
        webviewView.webview.options = {
            enableScripts: true,
            localResourceRoots: [
                vscode.Uri.joinPath(this._extensionUri, 'media')
            ]
        };
        // Set initial content
        this.updateWebviewContent('welcome');
        // Handle messages from webview
        webviewView.webview.onDidReceiveMessage(async (message) => {
            switch (message.command) {
                case 'showView':
                    await this.showView(message.viewId);
                    break;
                case 'requestModels':
                    await this.loadModels();
                    break;
                case 'downloadModel':
                    await this.downloadModel(message.modelName);
                    break;
                case 'runModel':
                    await this.runModel(message.modelName);
                    break;
            }
        });
        // Auto-load models view on startup
        setTimeout(() => {
            this.showView('modelManager');
        }, 1000);
    }
    async showView(viewId = 'modelManager') {
        this.currentView = viewId;
        this.updateWebviewContent(viewId);
        this._stateService.addOpenView(viewId);
    }
    updateWebviewContent(viewId) {
        if (!this._webviewView)
            return;
        const html = this.getHtmlTemplate();
        this._webviewView.webview.html = html;
    }
    getHtmlTemplate() {
        var _a;
        const nonce = this.generateNonce();
        const webview = (_a = this._webviewView) === null || _a === void 0 ? void 0 : _a.webview;
        if (!webview)
            return '';
        const views = {
            welcome: `
          <div class="welcome-container">
              <div class="placeholder-text">
                  Drag a view here
              </div>
              <div class="view-buttons">
                  <div class="view-btn" onclick="showView('planning')">
                      <span>Planning</span>
                  </div>
                  <div class="view-btn" onclick="showView('chat')">
                      <span>Chat</span>
                  </div>
                  <div class="view-btn" onclick="showView('modelManager')">
                      <span>Models</span>
                  </div>
              </div>
          </div>
      `,
            planning: `
          <div class="planning-view">
              <h2>Planning</h2>
              <p>Planning view content will go here</p>
          </div>
      `,
            chat: `
          <div class="chat-view">
              <h2>Chat</h2>
              <p>Chat view content will go here</p>
          </div>
      `,
            modelManager: `
          <div class="model-manager">
              <div class="header">
                  <h2>AI Models</h2>
              </div>
              
              <div class="model-dropdown-container">
                  <select id="model-dropdown" class="model-dropdown">
                      <option value="">Select a model</option>
                  </select>
              </div>

              <div class="model-list" id="model-list"></div>
          </div>
      `
        };
        const html = `
        <!DOCTYPE html>
        <html lang="en">
        <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>AI Codium - ${this.currentView.charAt(0).toUpperCase() + this.currentView.slice(1)}</title>
            <link rel="stylesheet" href="${webview.asWebviewUri(vscode.Uri.joinPath(this._extensionUri, 'media', 'cascade.css'))}">
            <script nonce="${nonce}">
                const vscode = acquireVsCodeApi();
                const currentView = '${this.currentView}';

                function showView(viewId) {
                    vscode.postMessage({ command: 'showView', viewId });
                }

                function updateView(viewId) {
                    const container = document.getElementById('view-container');
                    if (container) {
                        container.innerHTML = views[viewId];
                    }
                }

                function setLoading(loading) {
                    const modelList = document.querySelector('#model-list');
                    if (!modelList) return;
                    
                    if (loading) {
                        modelList.innerHTML = '<div class="loading">Loading models...</div>';
                    } else {
                        modelList.innerHTML = '';
                    }
                }

                function showError(message) {
                    const errorDiv = document.querySelector('#error');
                    if (!errorDiv) return;
                    
                    errorDiv.textContent = message;
                    errorDiv.style.display = 'block';
                    setTimeout(() => {
                        errorDiv.style.display = 'none';
                    }, 5000);
                }

                // Initial view setup
                updateView(currentView);
            </script>
        </head>
        <body>
            <div id="view-container"></div>
            <div class="notification" id="notification"></div>
            <div class="error" id="error"></div>
            <script nonce="${nonce}" src="${webview.asWebviewUri(vscode.Uri.joinPath(this._extensionUri, 'media', 'cascade.js'))}"></script>
        </body>
        </html>
    `;
        return html;
    }
    async loadModels() {
        if (this._webviewView) {
            try {
                this._webviewView.webview.postMessage({ command: 'setLoading', loading: true });
                const installedModels = await this._ollamaClient.listModels();
                const availableModels = await this._ollamaClient.getAvailableModels();
                this._webviewView.webview.postMessage({
                    command: 'modelsLoaded',
                    installedModels,
                    availableModels
                });
            }
            catch (error) {
                console.error('Failed to load models:', error);
                this._webviewView.webview.postMessage({
                    command: 'showError',
                    message: `Failed to load models: ${error.message}`
                });
            }
            finally {
                this._webviewView.webview.postMessage({ command: 'setLoading', loading: false });
            }
        }
    }
    async downloadModel(modelName) {
        if (this._webviewView) {
            try {
                this._webviewView.webview.postMessage({ command: 'setLoading', loading: true });
                await this._ollamaClient.downloadModel(modelName);
                this._webviewView.webview.postMessage({ command: 'modelDownloaded', modelName: modelName });
                vscode.window.showInformationMessage(`Model ${modelName} downloaded successfully!`);
                await this.loadModels();
            }
            catch (error) {
                console.error('Failed to download model:', error);
                this._webviewView.webview.postMessage({
                    command: 'showError',
                    message: `Failed to download model: ${error.message}`
                });
            }
            finally {
                this._webviewView.webview.postMessage({ command: 'setLoading', loading: false });
            }
        }
    }
    async runModel(modelName) {
        try {
            // Test the model with a simple completion
            await this._ollamaClient.chat(modelName, [
                { role: 'user', content: 'Hello' }
            ]);
            vscode.window.showInformationMessage(`Model ${modelName} is ready to use!`);
            this._stateService.setLastActiveModel(modelName);
        }
        catch (error) {
            console.error('Failed to run model:', error);
            vscode.window.showErrorMessage(`Failed to run ${modelName}: ${error}`);
        }
    }
    async handleWebviewMessages(message) {
        switch (message.command) {
            case 'requestModels':
                await this.loadModels();
                break;
            case 'downloadModel':
                await this.downloadModel(message.modelName);
                break;
            case 'runModel':
                await this.runModel(message.modelName);
                break;
        }
    }
    generateNonce() {
        return Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
    }
}
exports.CascadeViewProvider = CascadeViewProvider;
