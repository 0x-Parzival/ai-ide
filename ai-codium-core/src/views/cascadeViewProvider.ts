import * as vscode from 'vscode';
import { OllamaClient } from '../services/ollamaClient';
import { StateService } from '../services/stateService';

export class CascadeViewProvider implements vscode.WebviewViewProvider {
  private _webviewView: vscode.WebviewView | undefined;
  private currentView: string = 'welcome';
  private _ollamaClient: OllamaClient;
  private _stateService: StateService;
  private _extensionUri: vscode.Uri;

  constructor(
    ollamaClient: OllamaClient,
    stateService: StateService,
    extensionUri: vscode.Uri
  ) {
    this._ollamaClient = ollamaClient;
    this._stateService = stateService;
    this._extensionUri = extensionUri;
  }

  public resolveWebviewView(
    webviewView: vscode.WebviewView,
    context: vscode.WebviewViewResolveContext,
    token: vscode.CancellationToken
  ): void | Thenable<void> {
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

  public async showView(viewId: string = 'modelManager'): Promise<void> {
    this.currentView = viewId;
    this.updateWebviewContent(viewId);
    this._stateService.addOpenView(viewId);
  }

  private updateWebviewContent(viewId: string): void {
    if (!this._webviewView) return;

    const html = this.getHtmlTemplate();
    this._webviewView.webview.html = html;
  }

  private getHtmlTemplate(): string {
    const nonce = this.generateNonce();
    const webview = this._webviewView?.webview;
    if (!webview) return '';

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

  public async loadModels(): Promise<void> {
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
      } catch (error: any) {
        console.error('Failed to load models:', error);
        this._webviewView.webview.postMessage({ 
          command: 'showError', 
          message: `Failed to load models: ${error.message}` 
        });
      } finally {
        this._webviewView.webview.postMessage({ command: 'setLoading', loading: false });
      }
    }
  }

  public async downloadModel(modelName: string): Promise<void> {
    if (this._webviewView) {
      try {
        this._webviewView.webview.postMessage({ command: 'setLoading', loading: true });
        await this._ollamaClient.downloadModel(modelName);
        this._webviewView.webview.postMessage({ command: 'modelDownloaded', modelName: modelName });
        vscode.window.showInformationMessage(`Model ${modelName} downloaded successfully!`);
        await this.loadModels();
      } catch (error: any) {
        console.error('Failed to download model:', error);
        this._webviewView.webview.postMessage({ 
          command: 'showError', 
          message: `Failed to download model: ${error.message}` 
        });
      } finally {
        this._webviewView.webview.postMessage({ command: 'setLoading', loading: false });
      }
    }
  }

  public async runModel(modelName: string): Promise<void> {
    try {
      // Test the model with a simple completion
      await this._ollamaClient.chat(modelName, [
        { role: 'user', content: 'Hello' }
      ]);
      vscode.window.showInformationMessage(`Model ${modelName} is ready to use!`);
      this._stateService.setLastActiveModel(modelName);
    } catch (error) {
      console.error('Failed to run model:', error);
      vscode.window.showErrorMessage(`Failed to run ${modelName}: ${error}`);
    }
  }

  private async handleWebviewMessages(message: any): Promise<void> {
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

  private generateNonce(): string {
    return Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
  }
}