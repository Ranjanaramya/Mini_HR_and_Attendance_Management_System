import mongoose from 'mongoose';
import { AppError } from '../middlewares/error.middleware';
import { AttendanceSession, IAttendanceSession } from '../models/AttendanceSession';
import {
  computeDurationBreakdown,
  formatWorkDate,
  getCurrentMonthString,
  getLastNDates,
  getMonthDateRange
} from '../utils/date';
import { AttendanceSessionDTO, toAttendanceSessionDTO } from '../utils/dto';

export interface DailyAttendanceGroup {
  workDate: string;
  sessionCount: number;
  hasOpenSession: boolean;
  totalSeconds: number;
  totalMinutes: number;
  totalHours: number;
  totalFormatted: string;
  sessions: AttendanceSessionDTO[];
}

export function groupSessionsByDay(
  sessions: IAttendanceSession[],
  sortOrder: 'asc' | 'desc' = 'desc'
): DailyAttendanceGroup[] {
  const grouped = new Map<string, IAttendanceSession[]>();

  for (const session of sessions) {
    const existing = grouped.get(session.workDate);
    if (existing) {
      existing.push(session);
    } else {
      grouped.set(session.workDate, [session]);
    }
  }

  const dates = Array.from(grouped.keys()).sort((a, b) =>
    sortOrder === 'asc' ? a.localeCompare(b) : b.localeCompare(a)
  );

  return dates.map((workDate) => {
    const daySessions = (grouped.get(workDate) || []).sort(
      (a, b) => a.sessionNumber - b.sessionNumber
    );
    const closedSeconds = daySessions.reduce(
      (sum, s) => sum + (s.status === 'closed' && s.durationSeconds ? s.durationSeconds : 0),
      0
    );
    const breakdown = computeDurationBreakdown(closedSeconds);
    const hasOpenSession = daySessions.some((s) => s.status === 'open');

    return {
      workDate,
      sessionCount: daySessions.length,
      hasOpenSession,
      totalSeconds: breakdown.totalSeconds,
      totalMinutes: breakdown.totalMinutes,
      totalHours: breakdown.totalHours,
      totalFormatted: breakdown.formatted,
      sessions: daySessions.map(toAttendanceSessionDTO)
    };
  });
}

export async function checkInEmployee(userId: string) {
  const now = new Date(); // Authoritative server timestamp
  const objectUserId = new mongoose.Types.ObjectId(userId);

  const existingOpen = await AttendanceSession.findOne({
    userId: objectUserId,
    status: 'open'
  });

  if (existingOpen) {
    throw new AppError(
      409,
      'You are already checked in. Please check out before starting another session.',
      'ALREADY_CHECKED_IN'
    );
  }

  const workDate = formatWorkDate(now);
  const existingTodayCount = await AttendanceSession.countDocuments({
    userId: objectUserId,
    workDate
  });

  const session = await AttendanceSession.create({
    userId: objectUserId,
    workDate,
    sessionNumber: existingTodayCount + 1,
    checkInTime: now,
    checkOutTime: null,
    durationSeconds: null,
    status: 'open'
  });

  return {
    session: toAttendanceSessionDTO(session),
    serverTime: now.toISOString()
  };
}

export async function checkOutEmployee(userId: string) {
  const now = new Date(); // Authoritative server timestamp
  const objectUserId = new mongoose.Types.ObjectId(userId);

  const activeSession = await AttendanceSession.findOne({
    userId: objectUserId,
    status: 'open'
  });

  if (!activeSession) {
    throw new AppError(
      400,
      'You do not have an active check-in session. Please check in first.',
      'NO_ACTIVE_CHECKIN'
    );
  }

  const durationSeconds = Math.max(
    0,
    Math.round((now.getTime() - activeSession.checkInTime.getTime()) / 1000)
  );

  activeSession.checkOutTime = now;
  activeSession.durationSeconds = durationSeconds;
  activeSession.status = 'closed';
  await activeSession.save();

  return {
    session: toAttendanceSessionDTO(activeSession),
    serverTime: now.toISOString()
  };
}

export async function getTodayAttendance(userId: string) {
  const now = new Date();
  const workDate = formatWorkDate(now);
  const objectUserId = new mongoose.Types.ObjectId(userId);

  const [todaySessions, activeSession] = await Promise.all([
    AttendanceSession.find({ userId: objectUserId, workDate }).sort({ sessionNumber: 1 }),
    AttendanceSession.findOne({ userId: objectUserId, status: 'open' })
  ]);

  const completedSeconds = todaySessions.reduce(
    (sum, s) => sum + (s.status === 'closed' && s.durationSeconds ? s.durationSeconds : 0),
    0
  );

  const activeElapsedSeconds = activeSession
    ? Math.max(0, Math.round((now.getTime() - activeSession.checkInTime.getTime()) / 1000))
    : 0;

  // Include active session elapsed time if it belongs to today
  const todayTotalWithActive =
    activeSession && activeSession.workDate === workDate
      ? completedSeconds + activeElapsedSeconds
      : completedSeconds;

  return {
    workDate,
    serverTime: now.toISOString(),
    status: activeSession ? ('checked_in' as const) : ('checked_out' as const),
    activeSession: activeSession ? toAttendanceSessionDTO(activeSession) : null,
    activeElapsedSeconds,
    sessions: todaySessions.map(toAttendanceSessionDTO),
    completedSummary: computeDurationBreakdown(completedSeconds),
    todaySummary: computeDurationBreakdown(todayTotalWithActive)
  };
}

export async function getEmployeeAttendanceHistory(userId: string, monthInput?: string) {
  const now = new Date();
  const month = monthInput || getCurrentMonthString(now);
  const { startDate, endDate } = getMonthDateRange(month);
  const objectUserId = new mongoose.Types.ObjectId(userId);

  const last7Dates = getLastNDates(7, now);

  const [monthSessions, recentSessions] = await Promise.all([
    AttendanceSession.find({
      userId: objectUserId,
      workDate: { $gte: startDate, $lte: endDate }
    }).sort({ workDate: -1, sessionNumber: 1 }),
    AttendanceSession.find({
      userId: objectUserId,
      workDate: { $gte: last7Dates[0], $lte: last7Dates[last7Dates.length - 1] }
    }).lean()
  ]);

  const days = groupSessionsByDay(monthSessions, 'desc');
  const totalSeconds = days.reduce((sum, day) => sum + day.totalSeconds, 0);
  const monthlySummary = computeDurationBreakdown(totalSeconds);
  const daysWorked = days.length;
  const averageHoursPerDay =
    daysWorked > 0 ? Number((monthlySummary.totalHours / daysWorked).toFixed(2)) : 0;

  const recentByDate = new Map<string, { seconds: number; sessions: number }>();
  for (const d of last7Dates) {
    recentByDate.set(d, { seconds: 0, sessions: 0 });
  }
  for (const s of recentSessions) {
    const bucket = recentByDate.get(s.workDate);
    if (bucket) {
      bucket.sessions += 1;
      if (s.status === 'closed' && s.durationSeconds) {
        bucket.seconds += s.durationSeconds;
      }
    }
  }

  const last7Days = last7Dates.map((date) => {
    const bucket = recentByDate.get(date) || { seconds: 0, sessions: 0 };
    return {
      date,
      hours: Number((bucket.seconds / 3600).toFixed(2)),
      sessions: bucket.sessions
    };
  });

  return {
    month,
    startDate,
    endDate,
    summary: {
      daysWorked,
      totalSessions: monthSessions.length,
      averageHoursPerDay,
      ...monthlySummary
    },
    days,
    last7Days
  };
}
