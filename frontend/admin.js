const API_BASE_URL = 'https://r1anlvlzbf.execute-api.ap-south-1.amazonaws.com/Prod';

// State
let authToken = localStorage.getItem('nexus_admin_token'); // Use separate token key for admin
let usersData = [];
let deleteTargetId = null;

// DOM Elements
const usersTableBody = document.getElementById('users-table-body');
const logoutBtn = document.getElementById('logout-btn');
const refreshBtn = document.getElementById('refresh-btn');

// Modals
const editModal = document.getElementById('admin-edit-modal');
const editForm = document.getElementById('admin-edit-form');
const deleteModal = document.getElementById('delete-modal');

// --- Initialization ---
document.addEventListener('DOMContentLoaded', () => {
    // Determine if we are on the login page or dashboard
    const isLoginPage = document.getElementById('admin-login-form');

    if (isLoginPage) {
        if (authToken) {
            window.location.href = 'admin.html'; // Redirect to dashboard if already logged in
        }
        // Listener attach is done in html inline script or we can do it here if element exists
        // (Handled by inline script in admin_login.html calling handleAdminLogin)
        return;
    }

    // Dashboard handling
    if (!authToken) {
        window.location.href = 'admin_login.html';
        return;
    }

    loadUsers();

    if (logoutBtn) logoutBtn.addEventListener('click', logout);
    if (refreshBtn) refreshBtn.addEventListener('click', loadUsers);
    initModals();
});

// --- Admin Auth ---
async function handleAdminLogin(e) {
    e.preventDefault();
    const form = e.target;
    setLoading(form, true);

    const email = document.getElementById('admin-email').value;
    const password = document.getElementById('admin-password').value;

    try {
        const result = await apiCall('/admin/signin', 'POST', { email, password });

        authToken = result.token;
        localStorage.setItem('nexus_admin_token', authToken);
        showToast('Admin access granted', 'success');

        setTimeout(() => {
            window.location.href = 'admin.html';
        }, 1000);

    } catch (err) {
        // Handled by apiCall
    } finally {
        setLoading(form, false);
    }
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

// --- Core Logic ---

async function loadUsers() {
    try {
        usersTableBody.innerHTML = '<tr><td colspan="6" style="text-align:center;">Loading...</td></tr>';
        const users = await apiCall('/admin/users', 'GET');
        usersData = users; // Store for local access
        renderUsers(users);
    } catch (err) {
        usersTableBody.innerHTML = '<tr><td colspan="6" style="text-align:center; color: var(--error-color);">Failed to load users</td></tr>';
    }
}

function renderUsers(users) {
    usersTableBody.innerHTML = '';

    if (!users || users.length === 0) {
        usersTableBody.innerHTML = '<tr><td colspan="6" style="text-align:center;">No users found</td></tr>';
        return;
    }

    users.forEach(user => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>#${user.id}</td>
            <td>${user.name || '-'}</td>
            <td>${user.email || '-'}</td>
            <td>${user.mobile_number || '-'}</td>
            <td><span class="status-badge ${user.account_status?.toLowerCase()}">${user.account_status || 'Active'}</span></td>
            <td>${user.created_at || '-'}</td>
            <td class="actions-cell">
                <button class="btn-small btn-edit" onclick="openEditModal(${user.id})">Edit</button>
                <button class="btn-small btn-danger" onclick="openDeleteModal(${user.id})">Delete</button>
            </td>
        `;
        usersTableBody.appendChild(row);
    });
}

function logout() {
    localStorage.removeItem('nexus_admin_token');
    window.location.href = 'admin_login.html';
}

// --- Modals & Actions ---

function initModals() {
    // Edit Modal
    document.getElementById('close-admin-edit').addEventListener('click', () => editModal.classList.remove('open'));
    document.getElementById('cancel-admin-edit').addEventListener('click', () => editModal.classList.remove('open'));

    editForm.addEventListener('submit', handleEditSubmit);

    // Delete Modal
    document.getElementById('close-delete-modal').addEventListener('click', () => deleteModal.classList.remove('open'));
    document.getElementById('cancel-delete').addEventListener('click', () => deleteModal.classList.remove('open'));
    document.getElementById('confirm-delete-btn').addEventListener('click', handleDeleteConfirm);
}

// Global functions for onclick handlers
window.openEditModal = (id) => {
    const user = usersData.find(u => u.id === id);
    if (!user) return;

    document.getElementById('admin-edit-id').value = user.id;
    document.getElementById('admin-edit-name').value = user.name;
    document.getElementById('admin-edit-email').value = user.email;
    document.getElementById('admin-edit-mobile').value = user.mobile_number || '';
    document.getElementById('admin-edit-status').value = user.account_status || 'Active';

    editModal.classList.add('open');
};

window.openDeleteModal = (id) => {
    deleteTargetId = id;
    deleteModal.classList.add('open');
};

async function handleEditSubmit(e) {
    e.preventDefault();
    setLoading(editForm, true);

    const id = document.getElementById('admin-edit-id').value;
    const name = document.getElementById('admin-edit-name').value;
    const email = document.getElementById('admin-edit-email').value;
    const mobile_number = document.getElementById('admin-edit-mobile').value;
    const account_status = document.getElementById('admin-edit-status').value;

    try {
        await apiCall(`/admin/users/${id}`, 'PUT', { name, email, mobile_number, account_status });
        showToast('User updated successfully', 'success');
        editModal.classList.remove('open');
        loadUsers(); // Refresh list
    } catch (err) {
        // Handled
    } finally {
        setLoading(editForm, false);
    }
}

async function handleDeleteConfirm() {
    if (!deleteTargetId) return;

    const btn = document.getElementById('confirm-delete-btn');
    btn.classList.add('loading');
    btn.disabled = true;

    try {
        await apiCall(`/admin/users/${deleteTargetId}`, 'DELETE');
        showToast('User deleted', 'success');
        deleteModal.classList.remove('open');
        loadUsers();
    } catch (err) {
        // Handled
    } finally {
        btn.classList.remove('loading');
        btn.disabled = false;
        deleteTargetId = null;
    }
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

    setTimeout(() => {
        toast.style.animation = 'slideInLeft 0.3s ease-out reverse';
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}
