const modelsTab = document.getElementById('models-tab');
const chatTab = document.getElementById('chat-tab');
const tasksTab = document.getElementById('tasks-tab');
const modelsView = document.getElementById('models-view');
const chatView = document.getElementById('chat-view');
const tasksView = document.getElementById('tasks-view');
const installModelBtn = document.getElementById('install-model');
const chatInput = document.getElementById('chat-input');
const sendChatBtn = document.getElementById('send-chat');
const taskInput = document.getElementById('task-input');
const executeTaskBtn = document.getElementById('execute-task');

// Initialize tabs
modelsTab.addEventListener('click', () => {
    modelsView.classList.remove('hidden');
    chatView.classList.add('hidden');
    tasksView.classList.add('hidden');
});

chatTab.addEventListener('click', () => {
    modelsView.classList.add('hidden');
    chatView.classList.remove('hidden');
    tasksView.classList.add('hidden');
});

tasksTab.addEventListener('click', () => {
    modelsView.classList.add('hidden');
    chatView.classList.add('hidden');
    tasksView.classList.remove('hidden');
});

// Models tab functionality
installModelBtn.addEventListener('click', async () => {
    const modelSelect = document.getElementById('model-select');
    const modelName = modelSelect.value;
    vscode.postMessage({ command: 'installModel', model: modelName });
});

// Chat tab functionality
sendChatBtn.addEventListener('click', async () => {
    const modelSelect = document.getElementById('chat-model-select');
    const modelName = modelSelect.value;
    const prompt = chatInput.value;
    
    if (!prompt.trim()) return;

    // Add user message
    const messagesDiv = document.getElementById('chat-messages');
    const userMessage = document.createElement('div');
    userMessage.className = 'message user-message';
    userMessage.textContent = prompt;
    messagesDiv.appendChild(userMessage);
    messagesDiv.scrollTop = messagesDiv.scrollHeight;

    // Clear input
    chatInput.value = '';

    // Send message to extension
    vscode.postMessage({ command: 'chat', prompt, model: modelName });
});

// Tasks tab functionality
executeTaskBtn.addEventListener('click', async () => {
    const modelSelect = document.getElementById('task-model-select');
    const modelName = modelSelect.value;
    const task = taskInput.value;
    
    if (!task.trim()) return;

    vscode.postMessage({ command: 'executeTask', task, model: modelName });
});

// Handle messages from extension
window.addEventListener('message', (event) => {
    const message = event.data;
    
    switch (message.command) {
        case 'modelInstalled':
            alert(`Model ${message.modelName} installed successfully!`);
            break;
        case 'chatResponse':
            const messagesDiv = document.getElementById('chat-messages');
            const aiMessage = document.createElement('div');
            aiMessage.className = 'message ai-message';
            aiMessage.textContent = message.response;
            messagesDiv.appendChild(aiMessage);
            messagesDiv.scrollTop = messagesDiv.scrollHeight;
            break;
        case 'taskCompleted':
            const resultsDiv = document.getElementById('task-results');
            const result = document.createElement('div');
            result.className = 'message';
            result.textContent = 'Task completed successfully!';
            resultsDiv.appendChild(result);
            break;
        case 'error':
            alert(`Error: ${message.message}`);
            break;
    }
});
