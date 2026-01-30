const API_URL = 'http://localhost:3000/api';

// Get token from localStorage
function getToken() {
    return localStorage.getItem('token');
}

// Get user from localStorage
function getUser() {
    const user = localStorage.getItem('user');
    return user ? JSON.parse(user) : null;
}

// API call wrapper
async function apiCall(endpoint, method = 'GET', data = null) {
    const headers = {
        'Content-Type': 'application/json'
    };

    const token = getToken();
    if (token) {
        headers['Authorization'] = `Bearer ${token}`;
    }

    const config = {
        method,
        headers
    };

    if (data && (method === 'POST' || method === 'PUT')) {
        config.body = JSON.stringify(data);
    }

    try {
        const response = await fetch(`${API_URL}${endpoint}`, config);
        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.error || 'Something went wrong');
        }

        return result;
    } catch (error) {
        console.error('API Error:', error);
        throw error;
    }
}

// Auth APIs
const authAPI = {
    login: (email, password) => apiCall('/auth/login', 'POST', { email, password }),
    register: (data) => apiCall('/auth/register', 'POST', data),
    getProfile: () => apiCall('/auth/profile')
};

// Leave APIs
const leaveAPI = {
    submitLeave: (data) => apiCall('/leaves/request', 'POST', data),
    getMyLeaves: () => apiCall('/leaves/my-leaves'),
    getLeaveBalances: () => apiCall('/leaves/balances'),
    getLeaveTypes: () => apiCall('/leaves/types'),
    getCalendar: () => apiCall('/leaves/calendar'),
    
    // Manager APIs
    getPendingLeaves: () => apiCall('/leaves/pending'),
    getAllLeaves: (status = '') => {
        const query = status ? `?status=${status}` : '';
        return apiCall(`/leaves/all${query}`);
    },
    updateLeaveStatus: (id, status, comment) => 
        apiCall(`/leaves/${id}/status`, 'PUT', { status, manager_comment: comment })
};

// Show alert message
function showAlert(containerId, message, type = 'success') {
    const container = document.getElementById(containerId);
    const alertClass = type === 'success' ? 'alert-success' : 'alert-error';
    
    container.innerHTML = `
        <div class="alert ${alertClass}">
            ${message}
        </div>
    `;

    setTimeout(() => {
        container.innerHTML = '';
    }, 5000);
}

// Format date
function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { 
        year: 'numeric', 
        month: 'short', 
        day: 'numeric' 
    });
}

// Get status badge HTML
function getStatusBadge(status) {
    const badges = {
        pending: '<span class="badge badge-pending">Pending</span>',
        approved: '<span class="badge badge-approved">Approved</span>',
        rejected: '<span class="badge badge-rejected">Rejected</span>'
    };
    return badges[status] || status;
}
