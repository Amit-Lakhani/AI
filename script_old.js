// Gmail sign-in functionality
function signInWithGmail() {
    // Replace this with your actual Gmail OAuth implementation
    window.location.href = 'https://accounts.google.com/o/oauth2/v2/auth?' +
        'client_id=YOUR_CLIENT_ID' +
        '&redirect_uri=' + encodeURIComponent(window.location.origin) +
        '&response_type=code' +
        '&scope=email profile' +
        '&prompt=select_account';
}

// Configuration
const API_KEY = 'your-openai-api-key'; // Replace with actual API key
const API_ENDPOINT = 'https://api.openai.com/v1/chat/completions';

// Tool-specific prompts
const TOOL_PROMPTS = {
    // Add other tool prompts here
};

// Load component function
async function loadComponent(containerId, filePath) {
    try {
        const response = await fetch(filePath);
        if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
        const html = await response.text();
        const container = document.getElementById(containerId);
        if (!container) throw new Error(`Container ${containerId} not found`);

        container.innerHTML = html;

        // Initialize specific component behaviors
        switch (containerId) {
            case 'sidebar-container':
                initializeSidebar();
                break;
            case 'header-container':
                initializeHeader();
                break;
        }

        return true;
    } catch (error) {
        console.error(`Error loading ${filePath}:`, error);
        document.getElementById(containerId).innerHTML = `
            <div class="p-4 text-red-500">
                Error loading component. Please refresh the page.
            </div>
        `;
        return false;
    }
}

// Initialize sidebar functionality
function initializeSidebar() {
    const sidebar = document.querySelector('aside');
    if (sidebar) {
        const toolCards = sidebar.querySelectorAll('[data-tool]');
        toolCards.forEach(card => {
            card.addEventListener('click', () => {
                const toolName = card.getAttribute('data-tool');
                loadToolContent(toolName);

                // Update active states
                toolCards.forEach(c => {
                    const cardDiv = c.querySelector('div');
                    if (cardDiv) cardDiv.classList.remove('border-primary');
                });
                const activeCardDiv = card.querySelector('div');
                if (activeCardDiv) activeCardDiv.classList.add('border-primary');
            });
        });
    }
}

// Initialize header functionality
function initializeHeader() {
    const mobileMenuBtn = document.querySelector('.md\\:hidden button');
    const mobileMenu = document.querySelector('.md\\:hidden.bg-gray-800');

    if (mobileMenuBtn && mobileMenu) {
        mobileMenuBtn.addEventListener('click', () => {
            mobileMenu.classList.toggle('hidden');
        });
    }
}

// Load tool content
async function loadToolContent(toolName) {
    const mainContainer = document.getElementById('main-container');

    // Clear previous content and show loading spinner
    mainContainer.innerHTML = `
        <div class="flex items-center justify-center p-8">
            <div class="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        </div>
    `;

    // If no tool is selected, load the welcome page
    if (!toolName) {
        const response = await fetch('main.html');
        const html = await response.text();
        mainContainer.innerHTML = html;
        return;
    }

    try {
        // Load the HTML content
        const response = await fetch(`tools/${toolName}.html`);
        if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
        const html = await response.text();

        // Set innerHTML and then execute scripts
        mainContainer.innerHTML = html;

        // Execute scripts in the loaded content
        const scripts = mainContainer.querySelectorAll('script');
        scripts.forEach(script => {
            const newScript = document.createElement('script');
            if (script.src) {
                newScript.src = script.src;
            } else {
                newScript.textContent = script.textContent;
            }
            // Add to document head to ensure execution
            document.head.appendChild(newScript);
            // Remove after a short delay to clean up
            setTimeout(() => {
                if (newScript.parentNode) {
                    newScript.parentNode.removeChild(newScript);
                }
            }, 100);
        });

        // All JavaScript is now included in the HTML files themselves
        // Tools handle their own form processing and API calls

        console.log(`✅ Tool ${toolName} loaded successfully`);
    } catch (error) {
        console.error(`Error loading tool ${toolName}:`, error);
        mainContainer.innerHTML = `
            <div class="max-w-4xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
                <div class="text-center mb-8">
                    <h2 class="text-3xl font-bold text-gray-900 mb-4">Tool Not Available</h2>
                    <p class="text-xl text-gray-600">This tool is currently under development. Please check back later.</p>
                </div>
                <div class="bg-white rounded-2xl shadow-lg border border-border p-8 text-center">
                    <svg class="w-24 h-24 mx-auto text-gray-400 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 14l-7 7m0 0l-7-7m7 7V3"></path>
                    </svg>
                    <p class="text-lg text-gray-600 mb-6">We're working hard to bring you this feature soon!</p>
                    <button onclick="loadToolContent('rewrite-article')" class="bg-primary hover:bg-secondary text-white font-medium py-3 px-6 rounded-lg transition-colors duration-200 text-lg">
                        Try Rewrite Article Instead
                    </button>
                </div>
            </div>
        `;
    }
}

// Initialize tool form
function initializeToolForm(form) {
    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const submitButton = form.querySelector('button[type="submit"]');
        const originalButtonContent = submitButton.innerHTML;

        try {
            submitButton.disabled = true;
            submitButton.innerHTML = `
                <svg class="animate-spin -ml-1 mr-3 h-5 w-5 text-white inline" fill="none" viewBox="0 0 24 24">
                    <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                    <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Processing...
            `;

            const formData = new FormData(form);
            const toolName = form.getAttribute('data-tool');
            const result = await callOpenAI(toolName, formData);

            submitButton.disabled = false;
            submitButton.innerHTML = originalButtonContent;

            displayResults(result);
        } catch (error) {
            console.error('Error:', error);
            submitButton.disabled = false;
            submitButton.innerHTML = originalButtonContent;

            const errorDiv = document.createElement('div');
            errorDiv.className = 'mt-4 p-4 bg-red-50 border-l-4 border-red-400 text-red-700';
            errorDiv.innerHTML = `
                <h3 class="font-medium">Error</h3>
                <p class="mt-2">An error occurred while processing your request. Please try again.</p>
            `;
            form.appendChild(errorDiv);
        }
    });
}

// Initialize the application
document.addEventListener('DOMContentLoaded', async () => {
    try {
        // Load all components
        await Promise.all([
            loadComponent('header-container', 'header.html'),
            loadComponent('sidebar-container', 'side.html'),
            loadComponent('main-container', 'content.html'),
            loadComponent('footer-container', 'footer.html')
        ]);
    } catch (error) {
        console.error('Error initializing application:', error);
    }
});
