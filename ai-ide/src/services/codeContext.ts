import { ollamaService } from './ollama';

export interface CodeContext {
  filePath: string;
  code: string;
  language: string;
  imports: string[];
  exports: string[];
  dependencies: string[];
}

export interface CodeSuggestion {
  type: 'suggestion' | 'fix' | 'completion';
  content: string;
  description: string;
  position: {
    start: number;
    end: number;
  };
}

export class CodeContextService {
  private static instance: CodeContextService;

  private constructor() {}

  public static getInstance(): CodeContextService {
    if (!CodeContextService.instance) {
      CodeContextService.instance = new CodeContextService();
    }
    return CodeContextService.instance;
  }

  async analyzeCode(context: CodeContext): Promise<CodeSuggestion[]> {
    const prompt = `
      Analyze the following ${context.language} code:
      
      ${context.code}
      
      Please provide:
      1. Code suggestions for improvement
      2. Potential error fixes
      3. Inline code completions
      
      Format your response as JSON:
      [
        {
          "type": "suggestion|fix|completion",
          "content": "code suggestion",
          "description": "brief description",
          "position": { "start": 0, "end": 0 }
        }
      ]
    `;

    try {
      const suggestions: CodeSuggestion[] = [];
      const generator = ollamaService.generateResponse('llama3.1', prompt);
      
      let response = '';
      for await (const chunk of generator) {
        response += chunk;
      }

      try {
        const parsed = JSON.parse(response);
        if (Array.isArray(parsed)) {
          return parsed;
        }
      } catch (e) {
        console.error('Error parsing suggestions:', e);
      }

      return suggestions;
    } catch (error) {
      console.error('Error analyzing code:', error);
      return [];
    }
  }

  async validateCode(context: CodeContext): Promise<{ isValid: boolean; errors: string[] }> {
    const prompt = `
      Validate the following ${context.language} code:
      
      ${context.code}
      
      List any potential errors or issues:
      1. Syntax errors
      2. Type errors
      3. Runtime issues
      4. Security concerns
      
      Format your response as JSON:
      {
        "isValid": true|false,
        "errors": ["error description"]
      }
    `;

    try {
      const generator = ollamaService.generateResponse('llama3.1', prompt);
      let response = '';
      for await (const chunk of generator) {
        response += chunk;
      }

      try {
        return JSON.parse(response);
      } catch (e) {
        console.error('Error parsing validation response:', e);
        return { isValid: false, errors: ['Failed to validate code'] };
      }
    } catch (error) {
      console.error('Error validating code:', error);
      return { isValid: false, errors: ['Validation failed'] };
    }
  }
}

export const codeContextService = CodeContextService.getInstance();
