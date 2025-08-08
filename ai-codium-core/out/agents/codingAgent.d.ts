import { BaseAgent, AgentObservation } from './baseAgent';
export declare class CodingAgent extends BaseAgent {
    processTask(task: string): Promise<AgentObservation[]>;
}
