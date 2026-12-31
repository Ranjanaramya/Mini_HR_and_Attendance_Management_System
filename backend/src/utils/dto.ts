import { IAttendanceSession } from '../models/AttendanceSession';
import { IUser } from '../models/User';
import { computeDurationBreakdown } from './date';

export interface UserDTO {
  id: string;
  employeeId: string;
  fullName: string;
  email: string;
  phoneNumber: string;
  department: string;
  designation: string;
  role: 'admin' | 'employee';
  mustChangePassword: boolean;
  isActive: boolean;
  deactivatedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AttendanceSessionDTO {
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

export function toUserDTO(user: IUser): UserDTO {
  return {
    id: user._id.toString(),
    employeeId: user.employeeId,
    fullName: user.fullName,
    email: user.email,
    phoneNumber: user.phoneNumber,
    department: user.department,
    designation: user.designation,
    role: user.role,
    mustChangePassword: user.mustChangePassword,
    isActive: user.isActive,
    deactivatedAt: user.deactivatedAt ? user.deactivatedAt.toISOString() : null,
    createdAt: user.createdAt.toISOString(),
    updatedAt: user.updatedAt.toISOString()
  };
}

export function toAttendanceSessionDTO(
  session: Pick<
    IAttendanceSession,
    '_id' | 'workDate' | 'sessionNumber' | 'checkInTime' | 'checkOutTime' | 'durationSeconds' | 'status'
  > & { userId: { _id?: { toString(): string }; toString(): string } }
): AttendanceSessionDTO {
  const duration =
    session.durationSeconds !== null ? computeDurationBreakdown(session.durationSeconds) : null;
  const resolvedUserId =
    session.userId && typeof session.userId === 'object' && '_id' in session.userId && session.userId._id
      ? session.userId._id.toString()
      : session.userId.toString();

  return {
    id: session._id.toString(),
    userId: resolvedUserId,
    workDate: session.workDate,
    sessionNumber: session.sessionNumber,
    checkInTime: session.checkInTime.toISOString(),
    checkOutTime: session.checkOutTime ? session.checkOutTime.toISOString() : null,
    durationSeconds: session.durationSeconds,
    durationHours: duration ? duration.totalHours : null,
    durationFormatted: duration ? duration.formatted : null,
    status: session.status
  };
}
