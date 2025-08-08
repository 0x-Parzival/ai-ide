import { invoke } from '@tauri-apps/api/core';

export async function listDirectory(path: string): Promise<string[]> {
  return invoke('list_directory', { dir_path: path });
}

export async function read_file_content(path: string): Promise<string> {
  return invoke('read_file_content', { file_path: path });
}

export async function write_file_content(path: string, content: string): Promise<void> {
  await invoke('write_file_content', { file_path: path, content });
}

export async function execute_command(command: string): Promise<string> {
  return invoke('execute_command', { command });
}

export interface OllamaRequest {
  model: string;
  prompt: string;
  stream: boolean;
  options: {
    temperature?: number;
    top_p?: number;
    top_k?: number;
    repetition_penalty?: number;
    max_tokens?: number;
  } | null;
}

export async function call_ollama(request: OllamaRequest): Promise<string> {
  return invoke('call_ollama', { request });
}
