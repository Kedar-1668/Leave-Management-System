# Employee Leave Management System - Setup Guide

## Quick Start (5 Minutes)

Follow these steps to get the system running quickly:

### 1. Prerequisites Check

Make sure you have these installed:
- **Node.js**: Download from https://nodejs.org/ (version 14 or higher)
- **MySQL**: Download from https://dev.mysql.com/downloads/ (version 5.7 or higher)

Verify installation:
```bash
node --version
npm --version
mysql --version
```

### 2. Database Setup

**Option A: Using MySQL Workbench (Recommended for beginners)**
1. Open MySQL Workbench
2. Connect to your local MySQL server
3. Click "Create a new schema" button
4. Name it: `leave_management`
5. Open `config/schema.sql` file
6. Copy all content and paste in a new SQL tab
7. Click the lightning bolt icon to execute

**Option B: Using Command Line**
```bash
# Login to MySQL
mysql -u root -p

# Create database
CREATE DATABASE leave_management;

# Exit MySQL
exit

# Import schema
mysql -u root -p leave_management < config/schema.sql
```

### 3. Install Project Dependencies

```bash
# Navigate to project folder
cd employee-leave-system

# Install all required packages
npm install
```

This will install:
- express (web framework)
- mysql2 (database driver)
- bcryptjs (password encryption)
- jsonwebtoken (authentication)
- dotenv (environment variables)
- cors (cross-origin requests)

### 4. Configure Environment

Edit `.env` file with your MySQL credentials:

```env
PORT=3000
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_mysql_password_here
DB_NAME=leave_management
JWT_SECRET=my_super_secret_jwt_key_12345
```

**Important**: Replace `your_mysql_password_here` with your actual MySQL password!

### 5. Update Default Passwords

Run this command to set up test account passwords:

```bash
node update-passwords.js
```

You should see:
```
✓ Manager password updated
✓ Employee passwords updated
✅ All passwords updated successfully!
```

### 6. Start the Server

```bash
npm start
```

You should see:
```
Server is running on http://localhost:3000
========================================
Employee Leave Management System
========================================
```

### 7. Access the Application

Open your browser and go to: **http://localhost:3000**

## Test the System

### Test as Employee

1. Login with: `employee1@company.com` / `employee123`
2. View your leave balances (you should see 20 vacation days, 10 sick days, etc.)
3. Click "Request Leave"
4. Select leave type: "Vacation"
5. Choose dates (start and end date)
6. Enter reason: "Summer vacation"
7. Submit the request
8. View your request in "My Leaves"

### Test as Manager

1. Logout (click Logout button)
2. Login with: `manager@company.com` / `manager123`
3. You should see the pending leave request from employee1
4. Click "Approve" button
5. Add comment (optional): "Approved. Enjoy your vacation!"
6. Submit approval
7. Check "All Requests" to see approved leaves
8. View "Team Calendar" to see the team schedule

## Common Issues & Solutions

### Issue 1: "Cannot connect to database"
**Solution**: 
- Check if MySQL is running
- Verify credentials in `.env` file
- Make sure database `leave_management` exists

### Issue 2: "Port 3000 already in use"
**Solution**: 
- Change PORT in `.env` to 3001 or another number
- Or find and kill the process using port 3000:
  ```bash
  # On Windows
  netstat -ano | findstr :3000
  taskkill /PID <process_id> /F
  
  # On Mac/Linux
  lsof -ti:3000 | xargs kill -9
  ```

### Issue 3: "Login failed" or "Invalid credentials"
**Solution**: 
- Make sure you ran `node update-passwords.js`
- Try resetting the database by running `schema.sql` again
- Check browser console for errors (F12)

### Issue 4: "JWT must be provided"
**Solution**: 
- Clear browser localStorage (F12 → Application → Local Storage → Clear)
- Login again

### Issue 5: Dependencies installation fails
**Solution**: 
```bash
# Clear npm cache
npm cache clean --force

# Delete node_modules and package-lock.json
rm -rf node_modules package-lock.json

# Reinstall
npm install
```

## Development Mode

For development with auto-reload on code changes:

```bash
npm run dev
```

This requires nodemon, which is included in devDependencies.

## Project Structure Explained

```
employee-leave-system/
│
├── config/                      # Configuration files
│   ├── database.js             # MySQL connection setup
│   └── schema.sql              # Database tables & sample data
│
├── controllers/                 # Business logic
│   ├── authController.js       # Login, register, profile
│   └── leaveController.js      # Leave CRUD operations
│
├── middleware/                  # Request interceptors
│   └── auth.js                 # JWT verification, role checks
│
├── routes/                      # API endpoints
│   ├── authRoutes.js           # /api/auth/* routes
│   └── leaveRoutes.js          # /api/leaves/* routes
│
├── public/                      # Frontend files
│   ├── login.html              # Login page
│   ├── dashboard.html          # Employee dashboard
│   ├── manager.html            # Manager dashboard
│   ├── css/
│   │   └── style.css           # All styles
│   └── js/
│       ├── api.js              # API helper functions
│       ├── auth.js             # Authentication logic
│       ├── dashboard.js        # Employee page logic
│       └── manager.js          # Manager page logic
│
├── server.js                    # Main application file
├── package.json                 # Dependencies & scripts
├── .env                        # Environment variables
└── README.md                   # Documentation
```

## Understanding the Flow

### 1. Login Flow
```
User enters credentials → authController.login() → 
Verify password → Generate JWT token → 
Store token in localStorage → Redirect to dashboard
```

### 2. Leave Request Flow
```
Employee fills form → leaveController.submitLeave() → 
Check leave balance → Check date overlap → 
Create request with 'pending' status → 
Save to database → Notify employee
```

### 3. Approval Flow
```
Manager views pending requests → leaveController.updateLeaveStatus() → 
Verify manager authorization → Update request status → 
Update leave balance if approved → Notify employee
```

## API Testing with Postman

You can test APIs using Postman:

### 1. Login
```
POST http://localhost:3000/api/auth/login
Body (JSON):
{
  "email": "employee1@company.com",
  "password": "employee123"
}
```

### 2. Get Leave Balances (with token)
```
GET http://localhost:3000/api/leaves/balances
Headers:
Authorization: Bearer <your_jwt_token>
```

### 3. Submit Leave Request
```
POST http://localhost:3000/api/leaves/request
Headers:
Authorization: Bearer <your_jwt_token>
Body (JSON):
{
  "leave_type_id": 1,
  "start_date": "2026-02-15",
  "end_date": "2026-02-20",
  "reason": "Family vacation"
}
```

## Database Tables Explained

### users
Stores employee and manager information
- `id`: Unique identifier
- `email`: Login email
- `password`: Hashed password
- `name`: Full name
- `role`: 'employee' or 'manager'
- `manager_id`: References manager's user id

### leave_types
Predefined leave categories
- Vacation (20 days/year)
- Sick Leave (10 days/year)
- Personal Leave (5 days/year)
- Emergency Leave (3 days/year)

### leave_balances
Tracks available leave days per employee
- `user_id`: Employee reference
- `leave_type_id`: Type of leave
- `total_days`: Total allocated
- `used_days`: Days already taken
- `remaining_days`: Days available

### leave_requests
Stores all leave applications
- `user_id`: Employee who requested
- `leave_type_id`: Type of leave
- `start_date`: Leave start
- `end_date`: Leave end
- `total_days`: Calculated duration
- `reason`: Employee's reason
- `status`: pending/approved/rejected
- `manager_comment`: Manager's notes
- `approved_by`: Manager who processed

## Security Features

1. **Password Hashing**: Uses bcryptjs with 10 salt rounds
2. **JWT Authentication**: Tokens expire after 24 hours
3. **Role-Based Access**: Employees and managers have different permissions
4. **Input Validation**: Server-side validation for all inputs
5. **SQL Injection Prevention**: Uses parameterized queries

## Next Steps

After setup, you can:

1. **Add more employees**: Register through the system or insert into database
2. **Customize leave types**: Modify `leave_types` table
3. **Adjust leave balances**: Update values in `leave_balances` table
4. **Customize UI**: Edit CSS in `public/css/style.css`
5. **Add features**: Extend controllers and routes

## Need Help?

- Check the main README.md for detailed documentation
- Review code comments in controller files
- Test APIs using browser developer tools (F12)
- Check server console logs for errors

---

**You're all set! Start by logging in as an employee and requesting leave, then approve it as a manager.**
