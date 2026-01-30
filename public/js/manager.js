// Check authentication and role on page load
if (!checkAuth() || !checkRole('manager')) {
    // Redirected
} else {
    initUser();
    loadPendingLeaves();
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
        'pending': 'pendingSection',
        'all': 'allSection',
        'calendar': 'calendarSection'
    };
    
    const sectionId = sectionMap[sectionName];
    if (sectionId) {
        document.getElementById(sectionId).classList.remove('hidden');
        
        // Add active class to clicked nav link
        event.target.classList.add('active');
        
        // Load data for the section
        if (sectionName === 'pending') {
            loadPendingLeaves();
        } else if (sectionName === 'all') {
            loadAllLeaves();
        } else if (sectionName === 'calendar') {
            initCalendar();
        }
    }
}

// Load pending leave requests
async function loadPendingLeaves() {
    try {
        const result = await leaveAPI.getPendingLeaves();
        displayPendingLeaves(result.leaves);
    } catch (error) {
        console.error('Error loading pending leaves:', error);
        showAlert('pendingAlert', 'Error loading pending requests', 'error');
    }
}

// Display pending leaves
function displayPendingLeaves(leaves) {
    const tbody = document.getElementById('pendingLeavesTable');
    
    if (leaves.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7" class="text-center">No pending leave requests.</td></tr>';
        return;
    }
    
    tbody.innerHTML = leaves.map(leave => `
        <tr>
            <td>${leave.employee_name}<br><small style="color: #6b7280;">${leave.employee_email}</small></td>
            <td>${leave.leave_type_name}</td>
            <td>${formatDate(leave.start_date)}</td>
            <td>${formatDate(leave.end_date)}</td>
            <td>${leave.total_days}</td>
            <td>${leave.reason}</td>
            <td>
                <button class="btn btn-success" style="padding: 0.5rem 1rem; margin-right: 0.5rem;" 
                        onclick="openApprovalModal(${leave.id}, 'approved', '${leave.employee_name}')">
                    Approve
                </button>
                <button class="btn btn-danger" style="padding: 0.5rem 1rem;" 
                        onclick="openApprovalModal(${leave.id}, 'rejected', '${leave.employee_name}')">
                    Reject
                </button>
            </td>
        </tr>
    `).join('');
}

// Load all leave requests
async function loadAllLeaves() {
    try {
        const status = document.getElementById('statusFilter').value;
        const result = await leaveAPI.getAllLeaves(status);
        displayAllLeaves(result.leaves);
    } catch (error) {
        console.error('Error loading all leaves:', error);
    }
}

// Display all leaves
function displayAllLeaves(leaves) {
    const tbody = document.getElementById('allLeavesTable');
    
    if (leaves.length === 0) {
        tbody.innerHTML = '<tr><td colspan="8" class="text-center">No leave requests found.</td></tr>';
        return;
    }
    
    tbody.innerHTML = leaves.map(leave => `
        <tr>
            <td>${leave.employee_name}<br><small style="color: #6b7280;">${leave.employee_email}</small></td>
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

// Open approval modal
function openApprovalModal(leaveId, status, employeeName) {
    const modal = document.getElementById('approvalModal');
    const modalTitle = document.getElementById('modalTitle');
    
    document.getElementById('leaveRequestId').value = leaveId;
    document.getElementById('approvalStatus').value = status;
    document.getElementById('managerComment').value = '';
    document.getElementById('modalAlert').innerHTML = '';
    
    modalTitle.textContent = `${status === 'approved' ? 'Approve' : 'Reject'} Leave Request - ${employeeName}`;
    
    modal.classList.add('active');
}

// Close modal
function closeModal() {
    const modal = document.getElementById('approvalModal');
    modal.classList.remove('active');
}

// Handle approval form submission
document.getElementById('approvalForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const leaveId = document.getElementById('leaveRequestId').value;
    const status = document.getElementById('approvalStatus').value;
    const comment = document.getElementById('managerComment').value;
    
    try {
        await leaveAPI.updateLeaveStatus(leaveId, status, comment);
        
        showAlert('modalAlert', `Leave request ${status} successfully!`, 'success');
        
        setTimeout(() => {
            closeModal();
            loadPendingLeaves();
        }, 1500);
        
    } catch (error) {
        showAlert('modalAlert', error.message, 'error');
    }
});

// Close modal when clicking outside
document.getElementById('approvalModal').addEventListener('click', function(e) {
    if (e.target === this) {
        closeModal();
    }
});

// Load team calendar
// async function loadTeamCalendar() {
//     try {
//         const result = await leaveAPI.getCalendar();
//         displayTeamCalendar(result.leaves);
//     } catch (error) {
//         console.error('Error loading team calendar:', error);
//     }
// }

// Display team calendar
// function displayTeamCalendar(leaves) {
//     const container = document.getElementById('calendarContent');
    
//     if (leaves.length === 0) {
//         container.innerHTML = '<p class="text-center">No approved leaves to display.</p>';
//         return;
//     }
    
//     // Group leaves by month
//     const leavesByMonth = {};
//     leaves.forEach(leave => {
//         const date = new Date(leave.start_date);
//         const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
        
//         if (!leavesByMonth[monthKey]) {
//             leavesByMonth[monthKey] = [];
//         }
//         leavesByMonth[monthKey].push(leave);
//     });
    
//     // Display leaves grouped by month
//     container.innerHTML = Object.keys(leavesByMonth)
//         .sort()
//         .reverse()
//         .map(monthKey => {
//             const [year, month] = monthKey.split('-');
//             const monthName = new Date(year, parseInt(month) - 1).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
            
//             return `
//                 <div style="margin-bottom: 2rem;">
//                     <h3 style="margin-bottom: 1rem; color: var(--primary-color);">${monthName}</h3>
//                     ${leavesByMonth[monthKey].map(leave => `
//                         <div class="leave-item">
//                             <div class="leave-item-header">
//                                 <span class="leave-item-name">${leave.employee_name} - ${leave.leave_type_name}</span>
//                                 <span class="badge badge-approved">${leave.total_days} days</span>
//                             </div>
//                             <div class="leave-item-dates">
//                                 ${formatDate(leave.start_date)} - ${formatDate(leave.end_date)}
//                             </div>
//                         </div>
//                     `).join('')}
//                 </div>
//             `;
//         }).join('');
// }
