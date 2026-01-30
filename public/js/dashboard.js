// Check authentication on page load
if (!checkAuth()) {
    // Redirected to login
} else {
    initUser();
    loadDashboard();
}

// Show/hide sections
function showSection(sectionName) {
    // Hide all sections
    document.querySelectorAll('.section').forEach(section => {
        section.classList.add('hidden');
    });
    
    // Remove active class from all nav links
    document.querySelectorAll('.nav-link').forEach(link => {
        link.classList.remove('active');
    });
    
    // Show selected section
    const sectionMap = {
        'dashboard': 'dashboardSection',
        'request': 'requestSection',
        'history': 'historySection',
        'calendar': 'calendarSection'
    };
    
    const sectionId = sectionMap[sectionName];
    if (sectionId) {
        document.getElementById(sectionId).classList.remove('hidden');
        
        // Add active class to clicked nav link
        event.target.classList.add('active');
        
        // Load data for the section
        if (sectionName === 'history') {
            loadLeaveHistory();
        }else if (sectionName === 'calendar') {
            document.getElementById('calendarSection').classList.remove('hidden');

            // ✅ Initialize calendar ONLY when section is visible
            if (!window.calendarInitialized) {
                initCalendar();
                window.calendarInitialized = true;
            }
        } 

        }

    }


// Load dashboard data
async function loadDashboard() {
    try {
        // Load leave balances
        const balancesResult = await leaveAPI.getLeaveBalances();
        displayLeaveBalances(balancesResult.balances);
        
        // Load recent leaves
        const leavesResult = await leaveAPI.getMyLeaves();
        displayRecentLeaves(leavesResult.leaves.slice(0, 5));
        
        // Load leave types for the form
        const typesResult = await leaveAPI.getLeaveTypes();
        populateLeaveTypes(typesResult.types);
        
        // Set minimum date for date inputs (today)
        const today = new Date().toISOString().split('T')[0];
        document.getElementById('startDate').min = today;
        document.getElementById('endDate').min = today;
        
    } catch (error) {
        console.error('Error loading dashboard:', error);
    }
}

// Display leave balances
function displayLeaveBalances(balances) {
    const container = document.getElementById('leaveBalances');
    
    if (balances.length === 0) {
        container.innerHTML = '<p>No leave balances found.</p>';
        return;
    }
    
    container.innerHTML = balances.map(balance => `
        <div class="stat-card">
            <div class="stat-label">${balance.leave_type_name}</div>
            <div class="stat-value">${balance.remaining_days}</div>
            <div class="stat-subtext">
                ${balance.used_days} used / ${balance.total_days} total days
            </div>
        </div>
    `).join('');
}

// Display recent leaves
function displayRecentLeaves(leaves) {
    const tbody = document.getElementById('recentLeavesTable');
    
    if (leaves.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5" class="text-center">No leave requests found.</td></tr>';
        return;
    }
    
    tbody.innerHTML = leaves.map(leave => `
        <tr>
            <td>${leave.leave_type_name}</td>
            <td>${formatDate(leave.start_date)}</td>
            <td>${formatDate(leave.end_date)}</td>
            <td>${leave.total_days}</td>
            <td>${getStatusBadge(leave.status)}</td>
        </tr>
    `).join('');
}

// Populate leave types dropdown
function populateLeaveTypes(types) {
    const select = document.getElementById('leaveType');
    
    types.forEach(type => {
        const option = document.createElement('option');
        option.value = type.id;
        option.textContent = type.name;
        select.appendChild(option);
    });
}

// Handle leave request form submission
document.getElementById('leaveRequestForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const formData = {
        leave_type_id: parseInt(document.getElementById('leaveType').value),
        start_date: document.getElementById('startDate').value,
        end_date: document.getElementById('endDate').value,
        reason: document.getElementById('reason').value
    };
    
    try {
        await leaveAPI.submitLeave(formData);
        showAlert('requestAlert', 'Leave request submitted successfully!', 'success');
        
        // Reset form
        document.getElementById('leaveRequestForm').reset();
        
        // Reload dashboard data
        setTimeout(() => {
            showSection('dashboard');
            loadDashboard();
        }, 2000);
        
    } catch (error) {
        showAlert('requestAlert', error.message, 'error');
    }
});

// Load leave history
async function loadLeaveHistory() {
    try {
        const result = await leaveAPI.getMyLeaves();
        displayLeaveHistory(result.leaves);
    } catch (error) {
        console.error('Error loading leave history:', error);
    }
}

// Display leave history
function displayLeaveHistory(leaves) {
    const tbody = document.getElementById('leaveHistoryTable');
    
    if (leaves.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7" class="text-center">No leave history found.</td></tr>';
        return;
    }
    
    tbody.innerHTML = leaves.map(leave => `
        <tr>
            <td>${leave.leave_type_name}</td>
            <td>${formatDate(leave.start_date)}</td>
            <td>${formatDate(leave.end_date)}</td>
            <td>${leave.total_days}</td>
            <td>${leave.reason}</td>
            <td>${getStatusBadge(leave.status)}</td>
            <td>${leave.manager_comment || '-'}</td>
        </tr>
    `).join('');
}

// Load calendar
// async function loadCalendar() {
//     try {
//         const result = await leaveAPI.getCalendar();
//         displayCalendar(result.leaves);
//     } catch (error) {
//         console.error('Error loading calendar:', error);
//     }
// }

// // Display calendar
// function displayCalendar(leaves) {
//     const container = document.getElementById('calendarContent');
    
//     if (leaves.length === 0) {
//         container.innerHTML = '<p class="text-center">No approved leaves to display.</p>';
//         return;
//     }
    
//     container.innerHTML = `
//         <h3 style="margin-bottom: 1.5rem;">Upcoming and Current Leaves</h3>
//         ${leaves.map(leave => `
//             <div class="leave-item">
//                 <div class="leave-item-header">
//                     <span class="leave-item-name">${leave.employee_name} - ${leave.leave_type_name}</span>
//                     <span class="badge badge-approved">${leave.total_days} days</span>
//                 </div>
//                 <div class="leave-item-dates">
//                     ${formatDate(leave.start_date)} - ${formatDate(leave.end_date)}
//                 </div>
//             </div>
//         `).join('')}
//     `;
// }

// Update end date minimum when start date changes
document.getElementById('startDate').addEventListener('change', function() {
    const startDate = this.value;
    document.getElementById('endDate').min = startDate;
});
