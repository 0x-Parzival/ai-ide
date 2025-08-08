import * as vscode from 'vscode';
import { OllamaClient, ChatMessage } from '../services/ollamaClient';

export interface AgentAction {
  type: 'read_file' | 'write_file' | 'execute_command' | 'chat' | 'edit_code';
  data: any;
}

export interface AgentObservation {
  type: string;
  data: any;
  success: boolean;
  error?: string;
}

export abstract class BaseAgent {
  protected ollamaClient: OllamaClient;
  protected model: string;
  protected context: ChatMessage[] = [];

  constructor(ollamaClient: OllamaClient, model: string = 'codellama') {
    this.ollamaClient = ollamaClient;
    this.model = model;
  }

  abstract processTask(task: string): Promise<AgentObservation[]>;

  protected async executeAction(action: AgentAction): Promise<AgentObservation> {
    try {
      switch (action.type) {
        case 'read_file':
          return await this.readFile(action.data.path);
        case 'write_file':
          return await this.writeFile(action.data.path, action.data.content);
        case 'execute_command':
          return await this.executeCommand(action.data.command);
        case 'edit_code':
          return await this.editCode(action.data.path, action.data.instructions);
        default:
          throw new Error(`Unknown action type: ${action.type}`);
      }
    } catch (error) {
      return {
        type: action.type,
        data: null,
        success: false,
        error: error instanceof Error ? error.message : String(error)
      };
    }
  }

  protected async readFile(filePath: string): Promise<AgentObservation> {
    const uri = vscode.Uri.file(filePath);
    const document = await vscode.workspace.openTextDocument(uri);
    return {
      type: 'read_file',
      data: { path: filePath, content: document.getText() },
      success: true
    };
  }

  protected async writeFile(filePath: string, content: string): Promise<AgentObservation> {
    const uri = vscode.Uri.file(filePath);
    const encoder = new TextEncoder();
    await vscode.workspace.fs.writeFile(uri, encoder.encode(content));
    return {
      type: 'write_file',
      data: { path: filePath, content },
      success: true
    };
  }

  protected async executeCommand(command: string): Promise<AgentObservation> {
    return new Promise((resolve) => {
      const terminal = vscode.window.createTerminal('AI-Agent');
      terminal.show();
      terminal.sendText(command);
      
      // For simplicity, we'll return immediately
      // In a real implementation, you'd want to capture the output
      resolve({
        type: 'execute_command',
        data: { command, output: 'Command executed' },
        success: true
      });
    });
  }

  protected async editCode(filePath: string, instructions: string): Promise<AgentObservation> {
    const document = await vscode.workspace.openTextDocument(filePath);
    const originalCode = document.getText();
    
    const messages: ChatMessage[] = [
      { role: 'user', content: `
You are a code editor. Given the following code and instructions, provide the modified code.

Original code:
\`\`\`
${originalCode}
\`\`\`

Instructions: ${instructions}

Modified code:` }
    ];

    const modifiedCode = await this.ollamaClient.generateCompletion(this.model, messages);
    
    // Extract code from response (assuming it's wrapped in code blocks)
    const codeMatch = modifiedCode.match(/\`\`\`(.+?)\`\`\`/s);
    const finalCode = codeMatch ? codeMatch[1] : modifiedCode;
    
    await this.writeFile(filePath, finalCode);
    
    return {
      type: 'edit_code',
      data: { path: filePath, original: originalCode, modified: finalCode },
      success: true
    };
  }
}
