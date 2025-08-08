"use strict";
// @ts-nocheck
const vscode = acquireVsCodeApi();
// Handle messages from extension
window.addEventListener('message', (event) => {
    const message = event.data;
    switch (message.command) {
        case 'setLoading':
            setLoading(message.loading);
            break;
        case 'modelsLoaded':
            if (message.installedModels && Array.isArray(message.installedModels)) {
                updateModelDropdown(message.installedModels, message.availableModels);
                updateModelList(message.installedModels);
            }
            else {
                showError('Failed to load models: Invalid data format');
            }
            break;
        case 'modelDownloaded':
            showNotification(`Model ${message.modelName} downloaded successfully`);
            break;
        case 'modelRunning':
            showNotification(`Model ${message.modelName} is running`);
            break;
        case 'error':
            showError(message.message);
            break;
        case 'updateModels':
            updateModelDropdown(message.installedModels, message.availableModels);
            break;
        case 'updateModelList':
            updateModelList(message.models);
            break;
        case 'showNotification':
            showNotification(message.message);
            break;
        case 'showError':
            showError(message.message);
            break;
    }
});
function createOption(value, text) {
    const option = document.createElement('option');
    option.value = value;
    option.textContent = text;
    return option;
}
function formatSize(bytes) {
    if (bytes === 0)
        return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}
function updateModelDropdown(installedModels, availableModels) {
    const dropdown = document.querySelector('#model-dropdown');
    if (!dropdown)
        return;
    dropdown.innerHTML = '';
    dropdown.appendChild(createOption('', 'Select a model'));
    // Add installed models first
    const installedOption = createOption('installed', 'Installed Models');
    dropdown.appendChild(installedOption);
    installedModels.forEach(model => {
        const option = createOption(model.name, model.name);
        option.className = 'installed';
        dropdown.appendChild(option);
    });
    // Add available models
    const availableOption = createOption('available', 'Available Models');
    dropdown.appendChild(availableOption);
    availableModels.forEach(m => {
        const option = createOption(m.name, m.name);
        option.className = 'available';
        dropdown.appendChild(option);
    });
    dropdown.addEventListener('change', (e) => {
        const select = e.target;
        if (!(select instanceof HTMLSelectElement))
            return;
        const model = select.options[select.selectedIndex];
        if (model.className === 'available') {
            vscode.postMessage({ command: 'downloadModel', modelName: model.value });
        }
        else if (model.className === 'installed') {
            vscode.postMessage({ command: 'runModel', modelName: model.value });
        }
    });
}
function updateModelList(models) {
    const modelList = document.querySelector('#model-list');
    if (!modelList)
        return;
    modelList.innerHTML = '';
    if (models && Array.isArray(models)) {
        models.forEach(model => {
            const item = document.createElement('div');
            item.className = 'model-item';
            item.innerHTML = `
                <div class="model-name">${model.name}</div>
                <div class="model-size">${formatSize(model.size)}</div>
                <div class="model-actions">
                    <button onclick="runModel('${model.name}')">Run</button>
                    <button onclick="downloadModel('${model.name}')">Download</button>
                </div>
            `;
            modelList.appendChild(item);
        });
    }
    else {
        showError('Failed to load models: Invalid data format');
    }
}
function showNotification(message) {
    const notification = document.querySelector('#notification');
    if (!notification)
        return;
    notification.textContent = message;
    notification.style.display = 'block';
    setTimeout(() => {
        notification.style.display = 'none';
    }, 3000);
}
function setLoading(loading) {
    const modelList = document.querySelector('#model-list');
    if (!modelList)
        return;
    if (loading) {
        modelList.innerHTML = '<div class="loading">Loading models...</div>';
    }
    else {
        modelList.innerHTML = '';
    }
}
function showError(message) {
    const error = document.querySelector('#error');
    if (!error)
        return;
    error.textContent = message;
    error.style.display = 'block';
}
function downloadModel(modelName) {
    vscode.postMessage({ command: 'downloadModel', modelName });
}
function runModel(modelName) {
    vscode.postMessage({ command: 'runModel', modelName });
}
// Initial request for models
vscode.postMessage({ command: 'requestModels' });
