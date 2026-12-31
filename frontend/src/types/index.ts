export type UserRole = 'admin' | 'employee';

export interface User {
  id: string;
  employeeId: string;
  fullName: string;
  email: string;
  phoneNumber: string;
  department: string;
  designation: string;
  role: UserRole;
  mustChangePassword: boolean;
  isActive: boolean;
  deactivatedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface EmployeeListItem extends User {
  attendanceStatus: 'checked_in' | 'checked_out';
  activeCheckInTime: string | null;
}

export interface EmployeeListResponse {
  employees: EmployeeListItem[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  summary: {
    totalEmployees: number;
    activeEmployees: number;
    inactiveEmployees: number;
    checkedInNow: number;
  };
  departments: string[];
}

export interface EmployeeProfileResponse {
  employee: User;
  currentMonthSummary: {
    month: string;
    daysWorked: number;
    totalSessions: number;
    totalSeconds: number;
    totalMinutes: number;
    totalHours: number;
    formatted: string;
    attendanceStatus: 'checked_in' | 'checked_out';
    activeCheckInTime: string | null;
  };
}

export interface AttendanceSession {
  id: string;
  userId: string;
  workDate: string;
  sessionNumber: number;
  checkInTime: string;
  checkOutTime: string | null;
  durationSeconds: number | null;
  durationHours: number | null;
  durationFormatted: string | null;
  status: 'open' | 'closed';
}

export interface DurationBreakdown {
  totalSeconds: number;
  totalMinutes: number;
  totalHours: number;
  formatted: string;
}

export interface TodayAttendanceResponse {
  workDate: string;
  serverTime: string;
  status: 'checked_in' | 'checked_out';
  activeSession: AttendanceSession | null;
  activeElapsedSeconds: number;
  sessions: AttendanceSession[];
  completedSummary: DurationBreakdown;
  todaySummary: DurationBreakdown;
}

export interface DailyAttendanceGroup {
  workDate: string;
  sessionCount: number;
  hasOpenSession: boolean;
  totalSeconds: number;
  totalMinutes: number;
  totalHours: number;
  totalFormatted: string;
  sessions: AttendanceSession[];
}

export interface AttendanceHistoryResponse {
  month: string;
  startDate: string;
  endDate: string;
  summary: DurationBreakdown & {
    daysWorked: number;
    totalSessions: number;
    averageHoursPerDay: number;
  };
  days: DailyAttendanceGroup[];
  last7Days: Array<{
    date: string;
    hours: number;
    sessions: number;
  }>;
}

export interface AdminOverviewResponse {
  serverTime: string;
  todayDate: string;
  currentMonth: string;
  metrics: {
    totalEmployees: number;
    activeEmployees: number;
    inactiveEmployees: number;
    checkedInNow: number;
    presentToday: number;
    monthlyTotalHours: number;
    monthlyTotalFormatted: string;
  };
  last7DaysTrend: Array<{
    date: string;
    totalHours: number;
    employeesPresent: number;
    sessions: number;
  }>;
  todayActivity: Array<
    AttendanceSession & {
      employee: {
        id: string;
        employeeId: string;
        fullName: string;
        department: string;
        designation: string;
      };
    }
  >;
}

export interface MonthlyReportResponse {
  employee: User;
  month: string;
  startDate: string;
  endDate: string;
  daysInMonth: number;
  summary: DurationBreakdown & {
    daysWorked: number;
    totalSessions: number;
    openSessionsCount: number;
    averageHoursPerDay: number;
  };
  days: DailyAttendanceGroup[];
}

export interface ApiEnvelope<T> {
  success: boolean;
  message: string;
  data: T;
  code?: string;
  errors?: Array<{ field: string; message: string }>;
}
