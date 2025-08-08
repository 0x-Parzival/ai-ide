export interface OllamaModel {
    name: string;
    modified_at: string;
    size: number;
    description?: string;
    running?: boolean;
}
export interface ChatMessage {
    role: 'user' | 'assistant' | 'system';
    content: string;
}
export declare class OllamaClient {
    private baseUrl;
    constructor();
    isServerRunning(): Promise<boolean>;
    listModels(): Promise<OllamaModel[]>;
    downloadModel(modelName: string): Promise<void>;
    private pullModel;
    getModelInfo(model: string): Promise<{
        size: string;
        description: string;
    } | null>;
    generateCompletion(model: string, messages: ChatMessage[]): Promise<string>;
    chat(model: string, messages: ChatMessage[]): Promise<string>;
    chatCompletion(model: string, messages: ChatMessage[]): Promise<string>;
    isModelRunning(modelName: string): Promise<boolean>;
    getAvailableModels(): Promise<string[]>;
    private formatSize;
}
