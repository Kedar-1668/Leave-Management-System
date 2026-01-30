// Check if user is authenticated
function checkAuth() {
    const token = getToken();
    const user = getUser();
    
    if (!token || !user) {
        window.location.href = '/';
        return false;
    }
    return true;
}

// Login handler
async function handleLogin(e) {
    e.preventDefault();
    
    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;
    
    const loginBtn = document.querySelector('#loginForm button');
    const loginText = document.getElementById('loginText');
    const loginLoading = document.getElementById('loginLoading');
    
    // Show loading state
    loginText.classList.add('hidden');
    loginLoading.classList.remove('hidden');
    loginBtn.disabled = true;

    try {
        const result = await authAPI.login(email, password);
        
        // Store token and user info
        localStorage.setItem('token', result.token);
        localStorage.setItem('user', JSON.stringify(result.user));
        
        // Redirect based on role
        if (result.user.role === 'manager') {
            window.location.href = '/manager';
        } else {
            window.location.href = '/dashboard';
        }
    } catch (error) {
        showAlert('alertContainer', error.message, 'error');
        
        // Reset button state
        loginText.classList.remove('hidden');
        loginLoading.classList.add('hidden');
        loginBtn.disabled = false;
    }
}

// Logout handler
function logout() {
    // Clear all data
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    localStorage.clear();
    
    // Redirect to login page
    window.location.replace('./login.html');
    
    // Fallback if replace doesn't work
    setTimeout(() => {
        window.location.href = './login.html';
    }, 100);
}

// Initialize user info on protected pages
function initUser() {
    const user = getUser();
    if (user) {
        const userNameElement = document.getElementById('userName');
        if (userNameElement) {
            userNameElement.textContent = user.name;
        }
    }
}

// Check role-based access
function checkRole(requiredRole) {
    const user = getUser();
    if (user && user.role !== requiredRole) {
        window.location.href = '/';
        return false;
    }
    return true;
}
