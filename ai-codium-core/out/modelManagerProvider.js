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
exports.ModelManagerProvider = exports.ModelItem = void 0;
const vscode = __importStar(require("vscode"));
class ModelItem extends vscode.TreeItem {
    constructor(name, collapsibleState, contextValue, command) {
        super(name, collapsibleState);
        this.name = name;
        this.contextValue = contextValue;
        this.command = command;
    }
}
exports.ModelItem = ModelItem;
class ModelManagerProvider {
    constructor(ollamaClient) {
        this.ollamaClient = ollamaClient;
        this.models = [];
        this._onDidChangeTreeData = new vscode.EventEmitter();
        this.onDidChangeTreeData = this._onDidChangeTreeData.event;
        this.refresh();
    }
    async refresh() {
        try {
            const models = await this.ollamaClient.listModels();
            this.models = models.map(model => new ModelItem(model.name, vscode.TreeItemCollapsibleState.None, 'model', {
                command: 'cmm.selectModel',
                title: 'Select Model',
                arguments: [model.name]
            }));
            this._onDidChangeTreeData.fire(undefined);
        }
        catch (error) {
            console.error('Error refreshing models:', error);
            this.models = [];
            this._onDidChangeTreeData.fire(undefined);
        }
    }
    getTreeItem(element) {
        return element;
    }
    getChildren(element) {
        return element ? [] : this.models;
    }
    async isModelRunning(modelName) {
        try {
            return await this.ollamaClient.isModelRunning(modelName);
        }
        catch (error) {
            console.error('Error checking model status:', error);
            return false;
        }
    }
    async pullModel(modelName, onProgress) {
        try {
            await this.ollamaClient.downloadModel(modelName);
        }
        catch (error) {
            throw new Error(`Failed to download model ${modelName}: ${error}`);
        }
    }
    async chatCompletion(modelName, messages) {
        try {
            await this.ollamaClient.generateCompletion(modelName, messages);
        }
        catch (error) {
            throw new Error(`Failed to generate completion with model ${modelName}: ${error}`);
        }
    }
}
exports.ModelManagerProvider = ModelManagerProvider;
