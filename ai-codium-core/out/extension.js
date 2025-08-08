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
exports.activate = activate;
exports.deactivate = deactivate;
const vscode = __importStar(require("vscode"));
const ollamaClient_1 = require("./services/ollamaClient");
const cascadeViewProvider_1 = require("./views/cascadeViewProvider");
const stateService_1 = require("./services/stateService");
let cascadeProvider;
async function activate(context) {
    try {
        console.log('🚀 AI-Codium extension is activating...');
        // Initialize services
        const stateService = stateService_1.StateService.getInstance(context);
        const ollamaClient = new ollamaClient_1.OllamaClient();
        // Check Ollama server status
        const isRunning = await ollamaClient.isServerRunning();
        if (!isRunning) {
            const installOption = 'Install Ollama';
            const startOption = 'Start Ollama';
            const result = await vscode.window.showWarningMessage('Ollama server is not running. Would you like to install or start it?', installOption, startOption);
            if (result === installOption) {
                await vscode.env.openExternal(vscode.Uri.parse('https://ollama.ai/download'));
                vscode.window.showInformationMessage('Please install Ollama and restart VS Code.');
                return;
            }
            else if (result === startOption) {
                await vscode.env.openExternal(vscode.Uri.parse('https://ollama.ai/docs/quickstart'));
                vscode.window.showInformationMessage('Please start Ollama and restart VS Code.');
                return;
            }
        }
        // Register webview provider
        cascadeProvider = new cascadeViewProvider_1.CascadeViewProvider(ollamaClient, stateService, context.extensionUri);
        context.subscriptions.push(vscode.window.registerWebviewViewProvider('cascadeView', cascadeProvider));
        // Register commands
        const commands = [
            vscode.commands.registerCommand('cascadeView.toggleCascade', () => {
                if (cascadeProvider) {
                    vscode.commands.executeCommand('workbench.view.extension.cascadeView');
                }
            }),
            vscode.commands.registerCommand('cascadeView.showPlanning', () => {
                if (cascadeProvider) {
                    cascadeProvider.showView('planning');
                }
            }),
            vscode.commands.registerCommand('cascadeView.showChat', () => {
                if (cascadeProvider) {
                    cascadeProvider.showView('chat');
                }
            }),
            vscode.commands.registerCommand('cascadeView.showModels', () => {
                if (cascadeProvider) {
                    cascadeProvider.showView('modelManager');
                }
            })
        ];
        commands.forEach(cmd => context.subscriptions.push(cmd));
        // Auto-load model manager if it was open last time
        const openViews = stateService.getOpenViews();
        if (openViews.includes('modelManager')) {
            cascadeProvider === null || cascadeProvider === void 0 ? void 0 : cascadeProvider.showView('modelManager');
        }
        else {
            // Show model manager by default
            cascadeProvider === null || cascadeProvider === void 0 ? void 0 : cascadeProvider.showView('modelManager');
        }
        // Show a welcome message
        vscode.window.showInformationMessage('AI-Codium activated! 🚀 The Cascade panel is now available.', 'Open Cascade').then(selection => {
            if (selection === 'Open Cascade') {
                vscode.commands.executeCommand('workbench.view.cascade');
            }
        });
        console.log('✅ AI-Codium extension activated successfully!');
    }
    catch (error) {
        console.error('❌ Extension activation failed:', error);
        vscode.window.showErrorMessage(`AI-Codium activation failed: ${error}`);
    }
}
function deactivate() {
    console.log('AI-Codium extension deactivated');
}
