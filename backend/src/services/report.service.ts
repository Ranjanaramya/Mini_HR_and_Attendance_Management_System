import { AppError } from '../middlewares/error.middleware';
import { AttendanceSession } from '../models/AttendanceSession';
import { IUser, User } from '../models/User';
import { buildCsv } from '../utils/csv';
import {
  computeDurationBreakdown,
  formatTimeDisplay,
  formatWorkDate,
  getCurrentMonthString,
  getLastNDates,
  getMonthDateRange
} from '../utils/date';
import { toAttendanceSessionDTO, toUserDTO } from '../utils/dto';
import { groupSessionsByDay } from './attendance.service';

export async function getAdminDashboardOverview() {
  const now = new Date();
  const todayDate = formatWorkDate(now);
  const currentMonth = getCurrentMonthString(now);
  const { startDate, endDate } = getMonthDateRange(currentMonth);
  const last7Dates = getLastNDates(7, now);

  const [
    totalEmployees,
    activeEmployees,
    inactiveEmployees,
    openSessions,
    todaySessions,
    monthClosedSessions,
    last7Sessions
  ] = await Promise.all([
    User.countDocuments({ role: 'employee' }),
    User.countDocuments({ role: 'employee', isActive: true }),
    User.countDocuments({ role: 'employee', isActive: false }),
    AttendanceSession.find({ status: 'open' }).lean(),
    AttendanceSession.find({ workDate: todayDate })
      .sort({ updatedAt: -1 })
      .limit(20)
      .populate<{ userId: IUser }>('userId', 'employeeId fullName department designation email'),
    AttendanceSession.find({
      workDate: { $gte: startDate, $lte: endDate },
      status: 'closed'
    })
      .select('durationSeconds workDate userId')
      .lean(),
    AttendanceSession.find({
      workDate: { $gte: last7Dates[0], $lte: last7Dates[last7Dates.length - 1] }
    })
      .select('workDate durationSeconds status userId')
      .lean()
  ]);

  const monthTotalSeconds = monthClosedSessions.reduce(
    (sum, s) => sum + (s.durationSeconds || 0),
    0
  );
  const monthlyHoursSummary = computeDurationBreakdown(monthTotalSeconds);

  const todayUniqueEmployees = new Set(
    todaySessions.map((s) => (s.userId ? s.userId._id.toString() : ''))
  );
  todayUniqueEmployees.delete('');

  const trendMap = new Map<string, { seconds: number; employees: Set<string>; sessions: number }>();
  for (const d of last7Dates) {
    trendMap.set(d, { seconds: 0, employees: new Set(), sessions: 0 });
  }

  for (const s of last7Sessions) {
    const bucket = trendMap.get(s.workDate);
    if (bucket) {
      bucket.sessions += 1;
      bucket.employees.add(s.userId.toString());
      if (s.status === 'closed' && s.durationSeconds) {
        bucket.seconds += s.durationSeconds;
      }
    }
  }

  const last7DaysTrend = last7Dates.map((date) => {
    const bucket = trendMap.get(date)!;
    return {
      date,
      totalHours: Number((bucket.seconds / 3600).toFixed(2)),
      employeesPresent: bucket.employees.size,
      sessions: bucket.sessions
    };
  });

  const todayActivity = todaySessions
    .filter((s) => Boolean(s.userId))
    .map((s) => ({
      ...toAttendanceSessionDTO(s),
      employee: {
        id: s.userId._id.toString(),
        employeeId: s.userId.employeeId,
        fullName: s.userId.fullName,
        department: s.userId.department,
        designation: s.userId.designation
      }
    }));

  return {
    serverTime: now.toISOString(),
    todayDate,
    currentMonth,
    metrics: {
      totalEmployees,
      activeEmployees,
      inactiveEmployees,
      checkedInNow: openSessions.length,
      presentToday: todayUniqueEmployees.size,
      monthlyTotalHours: monthlyHoursSummary.totalHours,
      monthlyTotalFormatted: monthlyHoursSummary.formatted
    },
    last7DaysTrend,
    todayActivity
  };
}

export async function getMonthlyAttendanceReport(employeeId: string, monthStr: string) {
  const employee = await User.findOne({ _id: employeeId, role: 'employee' });
  if (!employee) {
    throw new AppError(404, 'Selected employee record not found.', 'EMPLOYEE_NOT_FOUND');
  }

  const { month, startDate, endDate, daysInMonth } = getMonthDateRange(monthStr);

  const sessions = await AttendanceSession.find({
    userId: employee._id,
    workDate: { $gte: startDate, $lte: endDate }
  }).sort({ workDate: 1, sessionNumber: 1 });

  const days = groupSessionsByDay(sessions, 'asc');
  const totalSeconds = days.reduce((sum, day) => sum + day.totalSeconds, 0);
  const monthlySummary = computeDurationBreakdown(totalSeconds);
  const daysWorked = days.length;
  const openSessionsCount = sessions.filter((s) => s.status === 'open').length;
  const averageHoursPerDay =
    daysWorked > 0 ? Number((monthlySummary.totalHours / daysWorked).toFixed(2)) : 0;

  return {
    employee: toUserDTO(employee),
    month,
    startDate,
    endDate,
    daysInMonth,
    summary: {
      daysWorked,
      totalSessions: sessions.length,
      openSessionsCount,
      averageHoursPerDay,
      ...monthlySummary
    },
    days
  };
}

export async function exportMonthlyAttendanceReportCsv(employeeId: string, monthStr: string) {
  const report = await getMonthlyAttendanceReport(employeeId, monthStr);

  const headers = [
    'Employee ID',
    'Full Name',
    'Department',
    'Designation',
    'Date',
    'Session #',
    'Check-In Time',
    'Check-Out Time',
    'Status',
    'Session Hours',
    'Session Duration',
    'Daily Total Hours'
  ];

  const rows: Array<Array<string | number | null>> = [];

  for (const day of report.days) {
    for (const session of day.sessions) {
      rows.push([
        report.employee.employeeId,
        report.employee.fullName,
        report.employee.department,
        report.employee.designation,
        day.workDate,
        session.sessionNumber,
        formatTimeDisplay(new Date(session.checkInTime)),
        session.checkOutTime ? formatTimeDisplay(new Date(session.checkOutTime)) : 'Active',
        session.status === 'open' ? 'Checked In' : 'Completed',
        session.durationHours !== null ? session.durationHours.toFixed(2) : '0.00',
        session.durationFormatted || 'In progress',
        day.totalHours.toFixed(2)
      ]);
    }
  }

  rows.push([]);
  rows.push([
    'MONTHLY SUMMARY',
    report.employee.fullName,
    `Month: ${report.month}`,
    `Days Worked: ${report.summary.daysWorked}`,
    `Total Sessions: ${report.summary.totalSessions}`,
    '',
    '',
    '',
    '',
    report.summary.totalHours.toFixed(2),
    report.summary.formatted,
    report.summary.totalHours.toFixed(2)
  ]);

  const csv = buildCsv(headers, rows);
  const safeEmpCode = report.employee.employeeId.replace(/[^A-Za-z0-9_-]/g, '');
  const filename = `attendance-${safeEmpCode}-${report.month}.csv`;

  return { filename, csv };
}
