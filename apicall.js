// API Configuration
const API_CONFIG = {
    // Python Backend Configuration (API key is stored securely in Python backend)
    PYTHON_BACKEND_URL: 'http://localhost:8000',
    USE_PYTHON_BACKEND: true // Always use Python backend for security
};

/**
 * Enhanced callOpenAI function that uses Python backend exclusively
 * @param {string|FormData} promptOrToolName - Either a direct prompt string or tool name for FormData mode
 * @param {function|FormData} onSuccessOrFormData - Success callback or FormData object
 * @param {function} onError - Error callback (optional for FormData mode)
 * @param {function} onProgress - Progress callback (optional)
 * @returns {Promise<string>} - The generated content from Python backend.
 */
async function callOpenAI(promptOrToolName, onSuccessOrFormData, onError = null, onProgress = null) {
    // Always use Python backend for security (API key stored securely on backend)
    return await callPythonBackend(promptOrToolName, onSuccessOrFormData, onError, onProgress);
}

/**
 * Function to call Python backend
 * @param {string|FormData} promptOrToolName - Either a direct prompt string or tool name for FormData mode
 * @param {function|FormData} onSuccessOrFormData - Success callback or FormData object
 * @param {function} onError - Error callback (optional for FormData mode)
 * @param {function} onProgress - Progress callback (optional)
 * @returns {Promise<string>} - The generated content from Python backend.
 */
async function callPythonBackend(promptOrToolName, onSuccessOrFormData, onError = null, onProgress = null) {
    try {
        let response;
        let requestBody;

        if (typeof promptOrToolName === 'string' && typeof onSuccessOrFormData === 'function') {
            // New API: callOpenAI(prompt, onSuccess, onError, onProgress)
            requestBody = {
                prompt: promptOrToolName,
                max_tokens: 2000,
                temperature: 0.7,
                top_p: 1.0,
                frequency_penalty: 0.0,
                presence_penalty: 0.0
            };

            response = await fetch(`${API_CONFIG.PYTHON_BACKEND_URL}/api/openai`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(requestBody)
            });
        } else {
            // Old API: callOpenAI(toolName, formData)
            const toolName = promptOrToolName;
            const formData = onSuccessOrFormData;

            requestBody = {
                tool_name: toolName,
                form_data: Object.fromEntries(formData.entries())
            };

            response = await fetch(`${API_CONFIG.PYTHON_BACKEND_URL}/api/openai-form`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(requestBody)
            });
        }

        if (!response.ok) {
            throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }

        const data = await response.json();

        if (data.success) {
            if (typeof onSuccessOrFormData === 'function') {
                onSuccessOrFormData(data.content);
            }
            return data.content;
        } else {
            const errorMessage = data.error_message || 'Unknown error from Python backend';
            if (onError) onError(errorMessage);
            return;
        }

    } catch (error) {
        const errorMessage = `Python Backend Error: ${error.message}`;
        if (onError) onError(errorMessage);
        return;
    }
}

/**
 * Utility function to check Python backend health
 * @returns {Promise<boolean>} - Whether the Python backend is healthy
 */
async function checkPythonBackendHealth() {
    try {
        const response = await fetch(`${API_CONFIG.PYTHON_BACKEND_URL}/health`);
        const data = await response.json();
        return data.status === 'healthy';
    } catch (error) {
        console.error('Python backend health check failed:', error);
        return false;
    }
}

/**
 * Function to update API key in Python backend
 * @param {string} newApiKey - The new API key to set
 * @returns {Promise<boolean>} - Whether the update was successful
 */
async function updatePythonBackendAPIKey(newApiKey) {
    try {
        const response = await fetch(`${API_CONFIG.PYTHON_BACKEND_URL}/api/update-key`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ api_key: newApiKey })
        });

        const data = await response.json();
        return data.success;
    } catch (error) {
        console.error('Failed to update Python backend API key:', error);
        return false;
    }
}

/**
 * Function to get Python backend configuration
 * @returns {Promise<object>} - Configuration object
 */
async function getPythonBackendConfig() {
    try {
        const response = await fetch(`${API_CONFIG.PYTHON_BACKEND_URL}/api/config`);
        return await response.json();
    } catch (error) {
        console.error('Failed to get Python backend config:', error);
        return null;
    }
}

/**
 * Utility function to validate if API key is configured in Python backend
 * @returns {Promise<boolean>} - Whether API key is configured in backend
 */
async function isAPIKeyConfigured() {
    try {
        const config = await getPythonBackendConfig();
        return config && config.api_key_configured === true;
    } catch (error) {
        console.error('Failed to check API key configuration:', error);
        return false;
    }
}

/**
 * Function to update API key in Python backend only
 * @param {string} newApiKey - The new API key to set
 * @returns {Promise<boolean>} - Whether the update was successful
 */
async function updateAPIKey(newApiKey) {
    return await updatePythonBackendAPIKey(newApiKey);
}

// Export functions for use in other files
window.APICall = {
    callOpenAI,
    callPythonBackend,
    checkPythonBackendHealth,
    updatePythonBackendAPIKey,
    getPythonBackendConfig,
    isAPIKeyConfigured,
    updateAPIKey
};

// Initialize and check backend health on load
window.addEventListener('DOMContentLoaded', async () => {
    const isHealthy = await checkPythonBackendHealth();
    console.log(`Python backend health: ${isHealthy ? '✅ Healthy' : '❌ Unhealthy'}`);

    if (!isHealthy) {
        console.error('⚠️ Python backend is not responding. Please ensure your Python backend server is running on http://localhost:8000');
    }
});

// Example usage:
/*
// Basic usage with callback (goes through Python backend)
callOpenAI(
    "Write a short poem about coding",
    (response) => {
        console.log("Success:", response);
    },
    (error) => {
        console.error("Error:", error);
    }
);

// Advanced usage with form data (goes through Python backend)
const formData = new FormData();
formData.append('task', 'Generate a story');
formData.append('genre', 'fantasy');
formData.append('length', 'short');

callOpenAI(
    'story_generator',
    formData
).then(response => {
    console.log('Story generated:', response);
}).catch(error => {
    console.error('Error:', error);
});

// Check backend health
checkPythonBackendHealth().then(isHealthy => {
    console.log("Python backend is healthy:", isHealthy);
});

// Get backend configuration
getPythonBackendConfig().then(config => {
    console.log("Backend config:", config);
});

// Update API key in backend
updateAPIKey('your-new-api-key').then(success => {
    console.log("API key updated:", success);
});
*/
