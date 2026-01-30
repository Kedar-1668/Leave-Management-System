# Employee Leave Management System

A full-stack web application for managing employee leave requests built with Node.js, Express, MySQL, and vanilla JavaScript.

## Features

### Employee Features
- 🔐 Secure login and authentication
- 📝 Submit leave requests with date range and reason
- 📊 View leave balances (vacation, sick leave, personal, emergency)
- 📅 View leave history and status
- 🗓️ Calendar view of approved leaves
- ✅ Real-time leave balance updates

### Manager Features
- 👀 View all pending leave requests
- ✓ Approve or reject leave requests with comments
- 📋 View all leave requests with filtering options
- 📊 Team leave calendar
- 💬 Add comments when approving/rejecting requests

## Tech Stack

- **Backend**: Node.js, Express.js
- **Database**: MySQL
- **Authentication**: JWT (JSON Web Tokens)
- **Password Encryption**: bcryptjs
- **Frontend**: HTML5, CSS3, Vanilla JavaScript
- **API**: RESTful API architecture

## Project Structure

```
employee-leave-system/
├── server.js                 # Main server file
├── package.json             # Dependencies
├── .env                     # Environment variables
├── config/
│   ├── database.js         # Database configuration
│   └── schema.sql          # Database schema
├── controllers/
│   ├── authController.js   # Authentication logic
│   └── leaveController.js  # Leave management logic
├── middleware/
│   └── auth.js             # Authentication middleware
├── routes/
│   ├── authRoutes.js       # Auth routes
│   └── leaveRoutes.js      # Leave routes
└── public/
    ├── login.html          # Login page
    ├── dashboard.html      # Employee dashboard
    ├── manager.html        # Manager dashboard
    ├── css/
    │   └── style.css       # Styles
    └── js/
        ├── api.js          # API helper functions
        ├── auth.js         # Auth functions
        ├── dashboard.js    # Employee dashboard logic
        └── manager.js      # Manager dashboard logic
```

## Installation & Setup

### Prerequisites
- Node.js (v14 or higher)
- MySQL (v5.7 or higher)
- npm or yarn

### Step 1: Clone or Extract the Project

```bash
cd employee-leave-system
```

### Step 2: Install Dependencies

```bash
npm install
```

### Step 3: Setup MySQL Database

1. Start your MySQL server
2. Create a new database:

```sql
CREATE DATABASE leave_management;
```

3. Import the schema:

```bash
mysql -u root -p leave_management < config/schema.sql
```

Or run the SQL commands from `config/schema.sql` manually in your MySQL client.

### Step 4: Configure Environment Variables

Edit the `.env` file with your database credentials:

```env
PORT=3000
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=leave_management
JWT_SECRET=your_jwt_secret_key_change_this_in_production
```

### Step 5: Start the Server

```bash
npm start
```

Or for development with auto-reload:

```bash
npm run dev
```

The server will start at `http://localhost:3000`

## Default Test Credentials

The system comes with pre-configured test accounts:

### Manager Account
- **Email**: manager@company.com
- **Password**: manager123

### Employee Accounts
- **Email**: employee1@company.com | **Password**: employee123
- **Email**: employee2@company.com | **Password**: employee123
- **Email**: employee3@company.com | **Password**: employee123

**Note**: The default passwords in the database are hashed. To use the test accounts, you'll need to update the hashed passwords. Run this script after setting up the database:

```javascript
// update-passwords.js
const bcrypt = require('bcryptjs');
const db = require('./config/database');

async function updatePasswords() {
    const managerPassword = await bcrypt.hash('manager123', 10);
    const employeePassword = await bcrypt.hash('employee123', 10);
    
    await db.query('UPDATE users SET password = ? WHERE email = ?', 
        [managerPassword, 'manager@company.com']);
    
    await db.query('UPDATE users SET password = ? WHERE email LIKE ?', 
        [employeePassword, 'employee%@company.com']);
    
    console.log('Passwords updated successfully!');
    process.exit(0);
}

updatePasswords();
```

Run with: `node update-passwords.js`

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/profile` - Get user profile (authenticated)

### Leave Management (Employee)
- `POST /api/leaves/request` - Submit leave request
- `GET /api/leaves/my-leaves` - Get user's leave requests
- `GET /api/leaves/balances` - Get leave balances
- `GET /api/leaves/types` - Get leave types
- `GET /api/leaves/calendar` - Get calendar data

### Leave Management (Manager)
- `GET /api/leaves/pending` - Get pending leave requests
- `GET /api/leaves/all` - Get all leave requests (with filters)
- `PUT /api/leaves/:id/status` - Approve/reject leave request

## Database Schema

### Tables
1. **users** - Employee and manager information
2. **leave_types** - Types of leaves (vacation, sick, etc.)
3. **leave_balances** - Employee leave balances per type
4. **leave_requests** - Leave request records

## Features in Detail

### Leave Request Validation
- Checks for sufficient leave balance
- Prevents overlapping leave requests
- Validates date ranges
- Automatic leave balance updates on approval

### Security
- JWT-based authentication
- Password hashing with bcryptjs
- Role-based access control (RBAC)
- Protected API routes

### User Experience
- Clean, modern UI
- Responsive design
- Real-time feedback
- Loading states
- Error handling

## Usage Guide

### For Employees

1. **Login**: Use your credentials to log in
2. **Dashboard**: View your leave balances and recent requests
3. **Request Leave**: 
   - Click "Request Leave"
   - Select leave type, dates, and provide reason
   - Submit request
4. **View History**: Check status of all your leave requests
5. **Calendar**: See when you'll be on leave

### For Managers

1. **Login**: Use manager credentials
2. **Pending Requests**: Review team's pending leave requests
3. **Approve/Reject**: 
   - Click Approve or Reject
   - Add optional comments
   - Submit decision
4. **All Requests**: View and filter all team leave requests
5. **Team Calendar**: See team's leave schedule

## Troubleshooting

### Database Connection Issues
- Verify MySQL is running
- Check credentials in `.env` file
- Ensure database exists

### Authentication Issues
- Clear browser localStorage
- Verify JWT_SECRET is set in `.env`
- Check token expiration (24 hours default)

### Port Already in Use
- Change PORT in `.env` file
- Or kill the process using port 3000

## Future Enhancements

- [ ] Email notifications
- [ ] Leave request reports
- [ ] Export to PDF/Excel
- [ ] Multi-level approval workflow
- [ ] Public holidays integration
- [ ] Mobile app
- [ ] File attachments (medical certificates)
- [ ] Department-wise leave management

## Contributing

1. Fork the repository
2. Create your feature branch
3. Commit your changes
4. Push to the branch
5. Create a Pull Request

## License

This project is open source and available under the MIT License.

## Support

For issues and questions, please create an issue in the repository.

---

**Developed as part of employee management system learning project**
