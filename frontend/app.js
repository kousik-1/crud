const API_BASE_URL = 'https://r1anlvlzbf.execute-api.ap-south-1.amazonaws.com/Prod';

// State
let currentUser = null;
let authToken = localStorage.getItem('nexus_token');

// DOM Elements
const views = {
    auth: document.getElementById('auth-view'),
    dashboard: document.getElementById('dashboard-view')
};

// --- Initialization ---
document.addEventListener('DOMContentLoaded', () => {
    initTabs();
    initForms();
    initModal();
    
    // Check auth status
    if (authToken) {
        loadDashboard();
    } else {
        switchView('auth');
    }

    document.getElementById('logout-btn').addEventListener('click', logout);
});

// --- Navigation ---
function switchView(viewName) {
    Object.values(views).forEach(el => el.classList.remove('active'));
    views[viewName].classList.add('active');
}

function initTabs() {
    const tabs = document.querySelectorAll('.tab-btn');
    tabs.forEach(tab => {
        tab.addEventListener('click', () => {
            tabs.forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            
            document.querySelectorAll('.auth-form').forEach(f => f.classList.remove('active'));
            document.getElementById(tab.dataset.target).classList.add('active');
        });
    });
}

// --- API Helper ---
async function apiCall(endpoint, method, body = null) {
    const headers = {
        'Content-Type': 'application/json'
    };
    
    if (authToken) {
        headers['Authorization'] = `Bearer ${authToken}`;
    }

    try {
        const response = await fetch(`${API_BASE_URL}${endpoint}`, {
            method,
            headers,
            body: body ? JSON.stringify(body) : null
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || 'Something went wrong');
        }
        return data;
    } catch (error) {
        showToast(error.message, 'error');
        if (error.message === 'Unauthorized' || error.message.includes('expired')) {
            logout();
        }
        throw error;
    }
}

// --- Auth Handling ---
function initForms() {
    // Login
    document.getElementById('login-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        setLoading(e.target, true);

        const email = document.getElementById('login-email').value;
        const password = document.getElementById('login-password').value;

        try {
            const result = await apiCall('/signin', 'POST', { email, password });
            
            authToken = result.token;
            localStorage.setItem('nexus_token', authToken);
            showToast('Welcome back!', 'success');
            loadDashboard();
        } catch (err) {
            // Handled by apiCall
        } finally {
            setLoading(e.target, false);
        }
    });

    // Signup
    document.getElementById('signup-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        setLoading(e.target, true);

        const name = document.getElementById('signup-name').value;
        const email = document.getElementById('signup-email').value;
        const mobile_number = document.getElementById('signup-mobile').value;
        const password = document.getElementById('signup-password').value;

        try {
            await apiCall('/signup', 'POST', { name, email, mobile_number, password });
            showToast('Account created! Please sign in.', 'success');
            // Switch to login tab
            document.querySelector('[data-target="login-form"]').click();
        } catch (err) {
            // Handled
        } finally {
            setLoading(e.target, false);
        }
    });
}

function logout() {
    authToken = null;
    currentUser = null;
    localStorage.removeItem('nexus_token');
    switchView('auth');
    showToast('Logged out successfully', 'success');
}

// --- Dashboard Logic ---
async function loadDashboard() {
    try {
        const data = await apiCall('/home', 'GET');
        currentUser = data.user_details;
        updateDashboardUI();
        switchView('dashboard');
    } catch (err) {
        // likely redirect to auth
    }
}

function updateDashboardUI() {
    if(!currentUser) return;
    
    document.getElementById('welcome-msg').textContent = `Welcome, ${currentUser.name.split(' ')[0]}`;
    document.getElementById('display-name').textContent = currentUser.name;
    document.getElementById('display-email').textContent = currentUser.email;
    document.getElementById('display-mobile').textContent = currentUser.mobile_number || 'Not provided';
    document.getElementById('display-id').textContent = currentUser.id;
    
    // Initials
    const initials = currentUser.name.split(' ').map(n => n[0]).join('').substring(0,2).toUpperCase();
    document.getElementById('avatar-initials').textContent = initials;
}

// --- Edit Profile ---
function initModal() {
    const modal = document.getElementById('edit-modal');
    const openBtn = document.getElementById('edit-btn');
    const closeBtn = document.getElementById('close-modal');
    const cancelBtn = document.getElementById('cancel-edit');
    const form = document.getElementById('edit-form');

    function openModal() {
        document.getElementById('edit-name').value = currentUser.name;
        document.getElementById('edit-mobile').value = currentUser.mobile_number || '';
        modal.classList.add('open');
    }

    function closeModal() {
        modal.classList.remove('open');
    }

    openBtn.addEventListener('click', openModal);
    closeBtn.addEventListener('click', closeModal);
    cancelBtn.addEventListener('click', closeModal);

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        setLoading(form, true);

        const name = document.getElementById('edit-name').value;
        const mobile_number = document.getElementById('edit-mobile').value;

        try {
            await apiCall('/edit', 'PUT', { name, mobile_number });
            
            // Update local state
            currentUser.name = name;
            currentUser.mobile_number = mobile_number;
            updateDashboardUI();
            
            showToast('Profile updated successfully', 'success');
            closeModal();
        } catch (err) {
            // Error handled
        } finally {
            setLoading(form, false);
        }
    });
}

// --- UI Utilities ---
function setLoading(form, isLoading) {
    const btn = form.querySelector('button[type="submit"]');
    if (isLoading) {
        btn.classList.add('loading');
        btn.disabled = true;
    } else {
        btn.classList.remove('loading');
        btn.disabled = false;
    }
}

function showToast(message, type = 'success') {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.innerHTML = `
        <span class="toast-icon">${type === 'success' ? '✓' : '✕'}</span>
        <span class="toast-msg">${message}</span>
    `;
    
    container.appendChild(toast);
    
    // Remove after 3s
    setTimeout(() => {
        toast.style.animation = 'slideInLeft 0.3s ease-out reverse';
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}
