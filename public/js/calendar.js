let currentDate = new Date();
let calendarLeaves = [];

async function fetchCalendarLeaves() {
    const response = await fetch('http://localhost:3000/api/leaves/calendar', {
        headers: {
            'Authorization': 'Bearer ' + localStorage.getItem('token')
        }
    });

    if (!response.ok) {
        throw new Error('Failed to fetch calendar data');
    }

    return response.json();
}



async function initCalendar() {
    try {
        const result = await fetchCalendarLeaves();

        calendarLeaves = (result.leaves || []).map(l => ({
            ...l,
            status: l.status.toLowerCase()
        }));

        renderCalendar();   

    } catch (error) {
        console.error('Calendar init error:', error);
    }
}


function renderCalendar() {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();

    document.getElementById('currentMonth').textContent =
        currentDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const calendarDays = document.getElementById('calendarDays');
    calendarDays.innerHTML = '';

    for (let i = 0; i < firstDay; i++) {
        calendarDays.appendChild(createDay('', true));
    }

    for (let day = 1; day <= daysInMonth; day++) {
        calendarDays.appendChild(createDay(day));
    }
}

function createDay(day, otherMonth = false) {
    const div = document.createElement('div');
    div.className = 'calendar-day';

    if (otherMonth) {
        div.classList.add('other-month');
        return div;
    }

    const checkDate = new Date(
        currentDate.getFullYear(),
        currentDate.getMonth(),
        day
    );
    checkDate.setHours(0,0,0,0);

    const leaves = calendarLeaves.filter(l => {
        const check = new Date(
            currentDate.getFullYear(),
            currentDate.getMonth(),
            day
        );
        check.setHours(0,0,0,0);

        const start = new Date(l.start_date);
        const end = new Date(l.end_date);

        start.setHours(0,0,0,0);
        end.setHours(0,0,0,0);

        return check.getTime() >= start.getTime() &&
            check.getTime() <= end.getTime();
    });


    if (leaves.length > 0) {
        div.classList.add('has-leave');

        const statuses = leaves.map(l => l.status);

        if (statuses.includes('rejected')) {
            div.classList.add('rejected');
        } else if (statuses.includes('pending')) {
            div.classList.add('pending');
        } else {
            div.classList.add('approved');
        }

        div.onclick = () => showDayDetails(
            checkDate.toISOString().split('T')[0],
            leaves
        );
    }

    const today = new Date();
    today.setHours(0,0,0,0);

    if (!leaves.length && checkDate.getTime() === today.getTime()) {
        div.classList.add('today');
    }

    div.innerHTML = `<div class="day-number">${day}</div>`;
    return div;
}



function showDayDetails(dateStr, leaves) {
    const modal = document.getElementById('dayModal');
    const title = document.getElementById('dayModalTitle');
    const content = document.getElementById('dayModalContent');

    // Format date nicely
    const dateObj = new Date(dateStr + 'T00:00:00');
    title.textContent = dateObj.toLocaleDateString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    });

    // Build leave cards
    content.innerHTML = leaves.map(leave => `
        <div class="leave-card ${leave.status}">
            <div style="display:flex; justify-content:space-between; align-items:center;">
                <strong>${leave.leave_type_name}</strong>
                <span class="badge badge-${leave.status}">
                    ${leave.status.toUpperCase()}
                </span>
            </div>

            <div style="margin-top:0.5rem; font-size:0.9rem; color:#6b7280;">
                <div><strong>Employee:</strong> ${leave.employee_name || 'You'}</div>
                <div><strong>From:</strong> ${leave.start_date}</div>
                <div><strong>To:</strong> ${leave.end_date}</div>
                <div><strong>Total Days:</strong> ${leave.total_days}</div>
            </div>
        </div>
    `).join('');

    // Show modal
    modal.classList.add('active');
}


function closeDayModal() {
    document.getElementById('dayModal').classList.remove('active');
}

function previousMonth() {
    currentDate.setMonth(currentDate.getMonth() - 1);
    renderCalendar();
}

function nextMonth() {
    currentDate.setMonth(currentDate.getMonth() + 1);
    renderCalendar();
}

function goToToday() {
    currentDate = new Date();
    renderCalendar();
}


