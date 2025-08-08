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
exports.BaseAgent = void 0;
const vscode = __importStar(require("vscode"));
class BaseAgent {
    constructor(ollamaClient, model = 'codellama') {
        this.context = [];
        this.ollamaClient = ollamaClient;
        this.model = model;
    }
    async executeAction(action) {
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
        }
        catch (error) {
            return {
                type: action.type,
                data: null,
                success: false,
                error: error instanceof Error ? error.message : String(error)
            };
        }
    }
    async readFile(filePath) {
        const uri = vscode.Uri.file(filePath);
        const document = await vscode.workspace.openTextDocument(uri);
        return {
            type: 'read_file',
            data: { path: filePath, content: document.getText() },
            success: true
        };
    }
    async writeFile(filePath, content) {
        const uri = vscode.Uri.file(filePath);
        const encoder = new TextEncoder();
        await vscode.workspace.fs.writeFile(uri, encoder.encode(content));
        return {
            type: 'write_file',
            data: { path: filePath, content },
            success: true
        };
    }
    async executeCommand(command) {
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
    async editCode(filePath, instructions) {
        const document = await vscode.workspace.openTextDocument(filePath);
        const originalCode = document.getText();
        const messages = [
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
exports.BaseAgent = BaseAgent;
