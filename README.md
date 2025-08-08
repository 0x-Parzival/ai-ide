# AI-Codium

A custom AI-powered IDE built on VSCodium with Ollama integration and autonomous agent system.

## Features

- Local AI model management through Ollama
- Autonomous code editing and task execution
- Model management UI
- Chat interface with AI models
- Terminal command execution
- Codebase understanding and manipulation

## Prerequisites

- Arch Linux
- Node.js and npm
- Git
- VSCodium
- Ollama

## Installation

1. Install dependencies:
```bash
sudo pacman -S base-devel git nodejs npm python3 rust
yay -S vscodium-bin
curl -fsSL https://ollama.com/install.sh | sh
```

2. Clone the repository:
```bash
git clone https://github.com/your-username/ai-codium.git
cd ai-codium
```

3. Install extension dependencies:
```bash
cd ai-codium-core
npm install
```

4. Build the extension:
```bash
npm run compile
```

## Usage

1. Start Ollama:
```bash
ollama serve
```

2. Install models:
```bash
ollama pull codellama
```

3. Launch VSCodium and open the extension:
- Install models from the "AI Models" view
- Chat with AI using the command palette (Ctrl+Shift+P)
- Execute AI tasks with the "Execute AI Task" command
- Edit code with AI using the "Edit Code with AI" command

## Commands

- `AI-Codium: Install LLM Model` - Install a new model from Ollama
- `AI-Codium: Chat with AI` - Start a chat session with a selected model
- `AI-Codium: Edit Code` - Edit current code file with AI assistance
- `AI-Codium: Execute Task` - Execute an autonomous AI task

## Development

To run the extension in development mode:

```bash
npm run watch
```

## License

MIT
