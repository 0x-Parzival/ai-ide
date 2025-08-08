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
export declare abstract class BaseAgent {
    protected ollamaClient: OllamaClient;
    protected model: string;
    protected context: ChatMessage[];
    constructor(ollamaClient: OllamaClient, model?: string);
    abstract processTask(task: string): Promise<AgentObservation[]>;
    protected executeAction(action: AgentAction): Promise<AgentObservation>;
    protected readFile(filePath: string): Promise<AgentObservation>;
    protected writeFile(filePath: string, content: string): Promise<AgentObservation>;
    protected executeCommand(command: string): Promise<AgentObservation>;
    protected editCode(filePath: string, instructions: string): Promise<AgentObservation>;
}
