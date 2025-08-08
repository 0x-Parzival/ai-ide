import * as vscode from 'vscode';
import { OllamaClient } from './services/ollamaClient';
import { CascadeViewProvider } from './views/cascadeViewProvider';
import { StateService } from './services/stateService';

let cascadeProvider: CascadeViewProvider;

export async function activate(context: vscode.ExtensionContext) {
  try {
    console.log('🚀 AI-Codium extension is activating...');

    // Initialize services
    const stateService = StateService.getInstance(context);
    const ollamaClient = new OllamaClient();

    // Check Ollama server status
    const isRunning = await ollamaClient.isServerRunning();

    if (!isRunning) {
      const installOption = 'Install Ollama';
      const startOption = 'Start Ollama';
      const result = await vscode.window.showWarningMessage(
        'Ollama server is not running. Would you like to install or start it?',
        installOption,
        startOption
      );

      if (result === installOption) {
        await vscode.env.openExternal(vscode.Uri.parse('https://ollama.ai/download'));
        vscode.window.showInformationMessage('Please install Ollama and restart VS Code.');
        return;
      } else if (result === startOption) {
        await vscode.env.openExternal(vscode.Uri.parse('https://ollama.ai/docs/quickstart'));
        vscode.window.showInformationMessage('Please start Ollama and restart VS Code.');
        return;
      }
    }

    // Register webview provider
    cascadeProvider = new CascadeViewProvider(ollamaClient, stateService, context.extensionUri);
    context.subscriptions.push(
      vscode.window.registerWebviewViewProvider('cascadeView', cascadeProvider)
    );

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
      cascadeProvider?.showView('modelManager');
    } else {
      // Show model manager by default
      cascadeProvider?.showView('modelManager');
    }

    // Show a welcome message
    vscode.window.showInformationMessage(
      'AI-Codium activated! 🚀 The Cascade panel is now available.',
      'Open Cascade'
    ).then(selection => {
      if (selection === 'Open Cascade') {
        vscode.commands.executeCommand('workbench.view.extension.cascadeView');
      }
    });

    console.log('✅ AI-Codium extension activated successfully!');
  } catch (error) {
    console.error('❌ Extension activation failed:', error);
    vscode.window.showErrorMessage(`AI-Codium activation failed: ${error}`);
  }
}

export function deactivate() {
  console.log('AI-Codium extension deactivated');
}