"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CodingAgent = void 0;
const baseAgent_1 = require("./baseAgent");
class CodingAgent extends baseAgent_1.BaseAgent {
    async processTask(task) {
        const observations = [];
        // Add task to context
        this.context.push({
            role: 'user',
            content: `Task: ${task}\n\nPlease break this down into actionable steps and execute them. You can read files, write files, execute commands, and edit code.`
        });
        // Get initial plan from LLM
        const planResponse = await this.ollamaClient.generateCompletion(this.model, [
            {
                role: 'system',
                content: `You are an autonomous coding agent. Given a task, break it down into actionable steps using these available actions:
- read_file: Read a file's contents
- write_file: Create or overwrite a file
- execute_command: Run a terminal command
- edit_code: Modify existing code with specific instructions

Respond with a JSON array of actions to execute.`
            },
            ...this.context
        ]);
        try {
            const actions = JSON.parse(planResponse);
            for (const action of actions) {
                const observation = await this.executeAction(action);
                observations.push(observation);
                // Add observation to context for next iteration
                this.context.push({
                    role: 'assistant',
                    content: `Executed ${action.type}: ${observation.success ? 'Success' : 'Failed'}`
                });
            }
        }
        catch (error) {
            observations.push({
                type: 'error',
                data: { error: `Failed to parse plan: ${error}` },
                success: false
            });
        }
        return observations;
    }
}
exports.CodingAgent = CodingAgent;
