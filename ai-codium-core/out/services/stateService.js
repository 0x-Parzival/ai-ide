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
exports.StateService = void 0;
const vscode = __importStar(require("vscode"));
const ollamaClient_1 = require("./ollamaClient");
class StateService {
    constructor(context) {
        this.context = context;
        this.ollamaClient = new ollamaClient_1.OllamaClient();
        this.state = this.loadState();
    }
    static getInstance(context) {
        if (!StateService.instance) {
            StateService.instance = new StateService(context);
        }
        return StateService.instance;
    }
    loadState() {
        const savedState = this.context.globalState.get('workspaceState');
        return savedState || {
            openViews: ['modelManagerView'], // Default to model manager open
            lastActiveModel: null,
            agentContext: '',
            modelManagerState: {
                selectedModel: null,
                isRunning: false
            }
        };
    }
    saveState() {
        this.context.globalState.update('workspaceState', this.state);
    }
    addOpenView(viewId) {
        if (!this.state.openViews.includes(viewId)) {
            this.state.openViews.push(viewId);
            this.saveState();
        }
    }
    removeOpenView(viewId) {
        const index = this.state.openViews.indexOf(viewId);
        if (index > -1) {
            this.state.openViews.splice(index, 1);
            this.saveState();
        }
    }
    getOpenViews() {
        return this.state.openViews;
    }
    setLastActiveModel(model) {
        this.state.lastActiveModel = model;
        this.saveState();
    }
    getLastActiveModel() {
        return this.state.lastActiveModel;
    }
    setAgentContext(context) {
        this.state.agentContext = context;
        this.saveState();
    }
    getAgentContext() {
        return this.state.agentContext;
    }
    setModelManagerState(state) {
        this.state.modelManagerState = state;
        this.saveState();
    }
    getModelManagerState() {
        return this.state.modelManagerState;
    }
    async restoreState() {
        // Ensure model manager is always open
        if (!this.state.openViews.includes('modelManagerView')) {
            this.state.openViews.unshift('modelManagerView');
            this.saveState();
        }
        // Restore each view
        for (const view of this.state.openViews) {
            try {
                await vscode.commands.executeCommand(`cascade.show${this.capitalize(view)}`);
            }
            catch (error) {
                console.error(`Failed to restore view ${view}:`, error);
            }
        }
        // Check if we need to start Ollama
        if (this.state.lastActiveModel && !this.state.modelManagerState.isRunning) {
            try {
                await this.ollamaClient.isServerRunning();
            }
            catch (error) {
                vscode.window.showWarningMessage('Ollama server is not running. Starting it now...');
            }
        }
    }
    capitalize(s) {
        return s.charAt(0).toUpperCase() + s.slice(1);
    }
}
exports.StateService = StateService;
