# LessTaxi — HR & Attendance Management System

An internal workforce operations web application built for **Less Taxi Private Limited** to manage employee accounts, record server-verified daily attendance across multiple shifts, and generate monthly working hours reports.

---

## Key Features

### 1. Authentication & Role-Based Security
- **Secure Login & Logout**: Email/password authentication using **bcrypt** (12 salt rounds) and **JWT**.
- **Server-Side Session Revocation**: Each user carries a `tokenVersion` counter incremented on logout, password change, password reset, and account deactivation, immediately invalidating old JWTs.
- **Forced First-Login Password Change**: Admin-created accounts start with a cryptographically generated temporary password and `mustChangePassword: true`. Backend middleware (`requirePasswordChanged`) blocks attendance/business APIs (`403 PASSWORD_CHANGE_REQUIRED`) until the employee sets a strong personal password.
- **Strict Role-Based Access Control (RBAC)**:
  - **Admin** (`/admin/*`, `/api/employees/*`, `/api/reports/*`): Manage employees and review/export attendance reports.
  - **Employee** (`/employee/*`, `/api/attendance/*`): Check in/out and view only their own attendance (user ID is always derived from the verified JWT, never trusted from request payloads).
- **Security Hardening**: `helmet` HTTP security headers, configurable CORS, login rate limiting (`express-rate-limit`), and strict **Zod** server-side input validation.

### 2. Employee Management (Admin)
- Add new employee accounts with auto-generated (or custom) Employee IDs and one-time **cryptographically random temporary passwords** (shown once to the Admin, stored only as a bcrypt hash).
- Search employees by name, Employee ID, email, or department, and filter by account status or department.
- View detailed Employee Profiles (`employeeId`, `fullName`, `email`, `phoneNumber`, `department`, `designation`, account status, and current-month attendance summary).
- Edit employee records, deactivate accounts (immediately revoking login access and closing any open session), reactivate accounts, and reset temporary passwords.

### 3. Employee Attendance Tracking
- One-click **Check In** and **Check Out** with **server-recorded timestamps** (`new Date()` on the backend).
- **Multiple Daily Sessions**: Supports morning, afternoon, and evening sessions on the same day.
- **Strict Business Rules Enforced on the Backend & Database**:
  - Cannot check in twice without checking out (`409 ALREADY_CHECKED_IN` + MongoDB partial unique index on `{ userId, status: 'open' }`).
  - Cannot check out without an active check-in (`400 NO_ACTIVE_CHECKIN`).
- Live session elapsed timer, Today's Activity view, personal Monthly Attendance History, and a 7-day working hours chart.

### 4. Monthly Attendance Reports & Analytics (Admin)
- **Admin Dashboard**: Summary KPI cards (Total Employees, Currently Checked In, Monthly Hours Logged, Active Ratio), 7-day company-wide working hours chart, and Today's Live Activity feed.
- **Monthly Attendance Report**: Select any employee and month (`YYYY-MM`) to inspect daily sessions, daily working hours totals, monthly total working hours, days worked, and average hours per day.
- **CSV Export**: Download a clean, spreadsheet-ready monthly attendance CSV report with daily sessions and a monthly summary footer.

---

## Technology Stack

| Layer | Technology |
| --- | --- |
| **Frontend** | Next.js 14 (App Router), React 18, TypeScript, Tailwind CSS, Lucide Icons, Recharts |
| **Backend** | Node.js, Express.js, TypeScript, Zod |
| **Database & ODM** | MongoDB Atlas, Mongoose |
| **Authentication & Security** | JWT (`jsonwebtoken`), `bcryptjs`, `helmet`, `cors`, `express-rate-limit` |
| **Testing** | Vitest, Supertest, `mongodb-memory-server` |
| **Deployment** | Vercel (Frontend) + Render (Backend) + MongoDB Atlas (Database) |

---

## Project Structure

```text
.
├── backend/
│   ├── src/
│   │   ├── config/          # Environment validation (Zod) & MongoDB connection
│   │   ├── controllers/     # Express route handlers
│   │   ├── middlewares/     # JWT auth, RBAC, password-change guard, Zod validator, error handler
│   │   ├── models/          # Mongoose schemas (User, AttendanceSession)
│   │   ├── routes/          # Modular REST API routers (/api/auth, /employees, /attendance, /reports)
│   │   ├── scripts/         # Idempotent database seed script
│   │   ├── services/        # Business logic & server-side duration calculations
│   │   ├── utils/           # Password hashing, JWT, timezone date helpers, DTOs, CSV builder
│   │   ├── validators/      # Zod schemas for request validation
│   │   ├── app.ts           # Express application factory
│   │   └── server.ts        # Entry point & graceful shutdown
│   ├── tests/
│   │   └── api.test.ts      # End-to-end API integration tests
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── app/
│   │   │   ├── login/               # Unified Admin/Employee login
│   │   │   ├── change-password/     # Forced first-login & voluntary password change
│   │   │   ├── admin/               # Admin Dashboard, Employees, Employee Profile, Reports
│   │   │   └── employee/            # Employee Check-In/Out, History, Profile
│   │   ├── components/              # AppShell, ProtectedRoute, StatCard, Modal, AttendanceChart
│   │   ├── context/                 # AuthContext (session management)
│   │   ├── lib/                     # Typed API client, CSV downloader, date/time formatters
│   │   └── types/                   # Shared TypeScript interfaces
│   └── .env.example
├── render.yaml                      # Render deployment blueprint for backend
└── README.md
```

---

## Database Design

### `users` Collection (`User` Model)
| Field | Type | Notes |
| --- | --- | --- |
| `employeeId` | String (Unique, Uppercase) | e.g. `ADM-001`, `EMP-001` (auto-generated if omitted) |
| `fullName` | String | Employee full name |
| `email` | String (Unique, Lowercase) | Login email |
| `phoneNumber` | String | Contact number |
| `department` | String | e.g. Engineering, Operations |
| `designation` | String | e.g. Software Engineer |
| `role` | `'admin' \| 'employee'` | Controls RBAC authorization |
| `passwordHash` | String (`select: false`) | bcrypt hash; never returned by API |
| `mustChangePassword` | Boolean | `true` for admin-created/reset accounts |
| `isActive` | Boolean | `false` for deactivated accounts |
| `tokenVersion` | Number | Incremented to immediately revoke existing JWTs |
| `deactivatedAt` | Date \| null | Timestamp when deactivated |
| `createdBy` | ObjectId (ref `User`) | Admin who provisioned the account |

### `attendancesessions` Collection (`AttendanceSession` Model)
| Field | Type | Notes |
| --- | --- | --- |
| `userId` | ObjectId (ref `User`) | Indexed reference to employee |
| `workDate` | String (`YYYY-MM-DD`) | Computed on backend in `APP_TIMEZONE` (`Asia/Colombo`) |
| `sessionNumber` | Number | Sequential per day (`1`, `2`, `3`...) for multiple sessions |
| `checkInTime` | Date | Authoritative server UTC timestamp |
| `checkOutTime` | Date \| null | Authoritative server UTC timestamp |
| `durationSeconds` | Number \| null | Calculated on server upon check-out |
| `status` | `'open' \| 'closed'` | Current session state |

**Concurrency-Safe Index**: A MongoDB partial unique index on `{ userId: 1, status: 1 }` with `partialFilterExpression: { status: 'open' }` guarantees at the database level that an employee can never have two concurrent open check-in sessions, even under rapid double-click requests.

---

## REST API Endpoints

### Health
- `GET /api/health` — API & database connectivity status

### Authentication (`/api/auth`)
- `POST /api/auth/login` — Authenticate admin or employee, returns JWT & user profile
- `GET /api/auth/me` — Retrieve authenticated user profile
- `POST /api/auth/change-password` — Update password (clears `mustChangePassword`, rotates `tokenVersion`, returns fresh JWT)
- `POST /api/auth/logout` — Revoke current session token on the server

### Employee Management (`/api/employees` — Admin Only)
- `GET /api/employees` — List employees with `?search=`, `?status=all|active|inactive`, `?department=`, `?page=`, `?limit=`
- `POST /api/employees` — Create employee account and return one-time generated temporary password
- `GET /api/employees/:id` — View employee profile and current-month attendance summary
- `PATCH /api/employees/:id` — Update employee details
- `PATCH /api/employees/:id/deactivate` — Deactivate account, revoke tokens, and close any open session
- `PATCH /api/employees/:id/reactivate` — Reactivate a deactivated account
- `POST /api/employees/:id/reset-password` — Generate a fresh temporary password and enforce reset on next login

### Attendance (`/api/attendance` — Employee Only)
- `POST /api/attendance/check-in` — Start a new server-timestamped work session
- `POST /api/attendance/check-out` — Close the active work session and compute duration on the server
- `GET /api/attendance/today` — Get today's sessions, active session state, and daily summary
- `GET /api/attendance/history?month=YYYY-MM` — Get personal attendance history grouped by day + monthly totals & 7-day trend

### Admin Reports (`/api/reports` — Admin Only)
- `GET /api/reports/overview` — Admin KPI metrics, 7-day organization hours trend, and Today's Activity feed
- `GET /api/reports/monthly?employeeId=<id>&month=YYYY-MM` — Employee-wise monthly attendance sessions, daily totals, and monthly total hours
- `GET /api/reports/monthly/export?employeeId=<id>&month=YYYY-MM` — Download monthly attendance report as CSV

---

## Environment Variables

> **Note:** Never commit real `.env` or `.env.local` files containing secret values. Use the provided `.env.example` templates.

### Backend (`backend/.env`)
| Variable | Required | Description | Example |
| --- | --- | --- | --- |
| `NODE_ENV` | Yes | Runtime environment | `development` / `production` |
| `PORT` | Yes | Express server port | `5000` |
| `MONGODB_URI` | Yes | MongoDB Atlas connection URI | `mongodb+srv://<user>:<pass>@cluster.mongodb.net/lesstaxi_hr` |
| `USE_IN_MEMORY_DB` | No | Set `true` only for zero-setup local demo without MongoDB | `false` |
| `JWT_SECRET` | Yes | Strong random signing secret (32+ chars) | `<random-secret>` |
| `JWT_EXPIRES_IN` | No | Access token expiry duration | `1d` |
| `BCRYPT_SALT_ROUNDS` | No | Password hashing cost factor | `12` |
| `CORS_ORIGIN` | Yes | Allowed frontend origin(s), comma-separated | `http://localhost:3000` |
| `APP_TIMEZONE` | No | Timezone for `YYYY-MM-DD` daily grouping | `Asia/Colombo` |
| `SEED_ADMIN_EMAIL` | No | Initial admin email for `npm run seed` | `admin@lesstaxi.com` |
| `SEED_ADMIN_PASSWORD` | No | Initial admin password for `npm run seed` | `Admin@1234` |
| `SEED_ADMIN_NAME` | No | Initial admin display name | `LessTaxi Administrator` |

### Frontend (`frontend/.env.local`)
| Variable | Required | Description | Example |
| --- | --- | --- | --- |
| `NEXT_PUBLIC_API_URL` | Yes | Backend REST API base URL (including `/api`) | `http://localhost:5000/api` |

---

## Local Setup & Execution Instructions

### Prerequisites
- **Node.js** v18+ (tested on v24)
- **npm** v9+
- **MongoDB Atlas** cluster URI (or local MongoDB; alternatively set `USE_IN_MEMORY_DB=true` for an instant local demo)

### 1. Clone the Repository
```bash
git clone https://github.com/Ranjanaramya/Mini_HR_and_Attendance_Management_System.git
cd Mini_HR_and_Attendance_Management_System
```

### 2. Configure & Run Backend
```bash
cd backend
cp .env.example .env
# Edit backend/.env with your MONGODB_URI and a strong JWT_SECRET
npm install

# Seed initial admin, sample employees, and sample multi-session attendance data
npm run seed

# Start development server (http://localhost:5000)
npm run dev
```

### 3. Configure & Run Frontend
Open a second terminal:
```bash
cd frontend
cp .env.example .env.local
# Confirm NEXT_PUBLIC_API_URL=http://localhost:5000/api
npm install

# Start Next.js development server (http://localhost:3000)
npm run dev
```

### 4. Run Automated Backend Integration Tests
```bash
cd backend
npm test
```
The test suite uses `mongodb-memory-server`, `vitest`, and `supertest` to verify authentication, forced password change, token revocation, RBAC, double check-in prevention, check-out validation, multi-session hour calculation, employee deactivation, and CSV export.

---

## Default Seed Accounts (Development & Staging)

After running `npm run seed`, the following accounts are provisioned for local development and staging verification:

| Role | Email | Password | Notes |
| --- | --- | --- | --- |
| **Administrator** | `admin@lesstaxi.com` | `Admin@1234` | Full access to Admin Dashboard, Employee Management, and Monthly Reports |
| **Employee (Active)** | `nimal.perera@lesstaxi.com` | `Employee@1234` | Active staff account with seeded multi-session attendance history |
| **Employee (First Login)** | `kavindi.silva@lesstaxi.com` | `TempPass@123` | Provisioned with a temporary password to enforce first-login password setup |

> **Security Note:** These seed accounts are intended for local development and staging environments only. Always rotate default passwords and secrets before production deployment.

---

## Deployment Guide (MongoDB Atlas + Render + Vercel)

1. **MongoDB Atlas**:
   - Create a free M0 cluster, add a database user, allow network access (`0.0.0.0/0` for Render), and copy the SRV connection string.
2. **Backend on Render**:
   - Create a new **Web Service** pointing to your GitHub repo with **Root Directory**: `backend`, **Build Command**: `npm install && npm run build`, **Start Command**: `npm start` (or import the included `render.yaml`).
   - Add environment variables: `NODE_ENV=production`, `MONGODB_URI`, `JWT_SECRET`, `CORS_ORIGIN=https://<your-vercel-domain>.vercel.app`, `APP_TIMEZONE=Asia/Colombo`, `USE_IN_MEMORY_DB=false`.
   - Run `npm run seed` once via the Render shell (or locally pointing `MONGODB_URI` to Atlas) to create the initial admin and test accounts.
3. **Frontend on Vercel**:
   - Import the GitHub repo in Vercel with **Root Directory**: `frontend` and framework preset **Next.js**.
   - Add environment variable: `NEXT_PUBLIC_API_URL=https://<your-render-service>.onrender.com/api`.
   - Deploy and update Render's `CORS_ORIGIN` to match your live Vercel URL.

---

## Core Application Workflows

1. **Authentication & First-Login Security** — Role-aware login with mandatory temporary password replacement on initial employee sign-in.
2. **Admin Operations Dashboard** — Organization-wide KPI summary cards, 7-day working hours trend chart, and Today's Live Activity feed.
3. **Employee Lifecycle Management** — Searchable directory with employee creation, one-time temporary password generation, profile management, deactivation/reactivation, and password resets.
4. **Employee Attendance Portal** — One-click Check In / Check Out with live session timer, multiple daily shifts, today's timeline, and monthly history.
5. **Monthly Attendance Reports & Export** — Employee-wise monthly breakdown with daily session tables, total working hours, and one-click CSV export.
