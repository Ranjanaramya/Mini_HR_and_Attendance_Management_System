import mongoose from 'mongoose';
import { AppError } from '../middlewares/error.middleware';
import { AttendanceSession } from '../models/AttendanceSession';
import { User } from '../models/User';
import { computeDurationBreakdown, getCurrentMonthString, getMonthDateRange } from '../utils/date';
import { toUserDTO, UserDTO } from '../utils/dto';
import { generateTemporaryPassword, hashPassword } from '../utils/password';

export interface CreateEmployeeInput {
  employeeId?: string;
  fullName: string;
  email: string;
  phoneNumber: string;
  department: string;
  designation: string;
}

export interface UpdateEmployeeInput {
  employeeId?: string;
  fullName?: string;
  email?: string;
  phoneNumber?: string;
  department?: string;
  designation?: string;
}

export interface ListEmployeesParams {
  search?: string;
  status?: 'all' | 'active' | 'inactive';
  department?: string;
  page?: number;
  limit?: number;
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

async function generateNextEmployeeId(): Promise<string> {
  const existing = await User.find({ employeeId: /^EMP-\d+$/ })
    .select('employeeId')
    .lean();

  let maxNum = 0;
  for (const item of existing) {
    const num = Number(item.employeeId.replace('EMP-', ''));
    if (!Number.isNaN(num) && num > maxNum) {
      maxNum = num;
    }
  }

  return `EMP-${String(maxNum + 1).padStart(3, '0')}`;
}

export async function listEmployees(params: ListEmployeesParams) {
  const page = params.page ?? 1;
  const limit = params.limit ?? 50;
  const skip = (page - 1) * limit;

  const filter: Record<string, unknown> = { role: 'employee' };

  if (params.status === 'active') {
    filter.isActive = true;
  } else if (params.status === 'inactive') {
    filter.isActive = false;
  }

  if (params.department && params.department !== 'all') {
    filter.department = params.department;
  }

  if (params.search && params.search.trim().length > 0) {
    const safeRegex = new RegExp(escapeRegex(params.search.trim()), 'i');
    filter.$or = [
      { fullName: safeRegex },
      { employeeId: safeRegex },
      { email: safeRegex },
      { department: safeRegex },
      { designation: safeRegex }
    ];
  }

  const [employees, totalFiltered, totalEmployees, activeEmployees, inactiveEmployees, openSessions, departments] =
    await Promise.all([
      User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
      User.countDocuments(filter),
      User.countDocuments({ role: 'employee' }),
      User.countDocuments({ role: 'employee', isActive: true }),
      User.countDocuments({ role: 'employee', isActive: false }),
      AttendanceSession.find({ status: 'open' }).select('userId checkInTime').lean(),
      User.distinct('department', { role: 'employee' })
    ]);

  const openSessionMap = new Map<string, Date>();
  for (const s of openSessions) {
    openSessionMap.set(s.userId.toString(), s.checkInTime);
  }

  const items = employees.map((emp) => {
    const dto = toUserDTO(emp);
    const activeCheckIn = openSessionMap.get(dto.id);
    return {
      ...dto,
      attendanceStatus: activeCheckIn ? ('checked_in' as const) : ('checked_out' as const),
      activeCheckInTime: activeCheckIn ? activeCheckIn.toISOString() : null
    };
  });

  return {
    employees: items,
    pagination: {
      page,
      limit,
      total: totalFiltered,
      totalPages: Math.max(1, Math.ceil(totalFiltered / limit))
    },
    summary: {
      totalEmployees,
      activeEmployees,
      inactiveEmployees,
      checkedInNow: openSessions.length
    },
    departments: (departments as string[]).sort((a, b) => a.localeCompare(b))
  };
}

export async function createEmployee(
  input: CreateEmployeeInput,
  createdById: string
): Promise<{ employee: UserDTO; temporaryPassword: string }> {
  const normalizedEmail = input.email.toLowerCase().trim();
  const existingEmail = await User.findOne({ email: normalizedEmail });
  if (existingEmail) {
    throw new AppError(409, 'An account with this email address already exists.', 'DUPLICATE_EMAIL');
  }

  const resolvedEmployeeId = input.employeeId
    ? input.employeeId.toUpperCase().trim()
    : await generateNextEmployeeId();

  const existingEmpId = await User.findOne({ employeeId: resolvedEmployeeId });
  if (existingEmpId) {
    throw new AppError(
      409,
      `Employee ID "${resolvedEmployeeId}" is already in use.`,
      'DUPLICATE_EMPLOYEE_ID'
    );
  }

  const temporaryPassword = generateTemporaryPassword(12);
  const passwordHash = await hashPassword(temporaryPassword);

  const employee = await User.create({
    employeeId: resolvedEmployeeId,
    fullName: input.fullName.trim(),
    email: normalizedEmail,
    phoneNumber: input.phoneNumber.trim(),
    department: input.department.trim(),
    designation: input.designation.trim(),
    role: 'employee',
    passwordHash,
    mustChangePassword: true,
    isActive: true,
    createdBy: new mongoose.Types.ObjectId(createdById)
  });

  return {
    employee: toUserDTO(employee),
    temporaryPassword
  };
}

export async function getEmployeeById(id: string) {
  const employee = await User.findOne({ _id: id, role: 'employee' });
  if (!employee) {
    throw new AppError(404, 'Employee record not found.', 'EMPLOYEE_NOT_FOUND');
  }

  const currentMonth = getCurrentMonthString();
  const { startDate, endDate } = getMonthDateRange(currentMonth);

  const [monthSessions, activeSession] = await Promise.all([
    AttendanceSession.find({
      userId: employee._id,
      workDate: { $gte: startDate, $lte: endDate }
    }).lean(),
    AttendanceSession.findOne({ userId: employee._id, status: 'open' }).lean()
  ]);

  const workedDates = new Set<string>();
  let totalSeconds = 0;

  for (const s of monthSessions) {
    workedDates.add(s.workDate);
    if (s.status === 'closed' && typeof s.durationSeconds === 'number') {
      totalSeconds += s.durationSeconds;
    }
  }

  const monthlySummary = computeDurationBreakdown(totalSeconds);

  return {
    employee: toUserDTO(employee),
    currentMonthSummary: {
      month: currentMonth,
      daysWorked: workedDates.size,
      totalSessions: monthSessions.length,
      ...monthlySummary,
      attendanceStatus: activeSession ? ('checked_in' as const) : ('checked_out' as const),
      activeCheckInTime: activeSession ? activeSession.checkInTime.toISOString() : null
    }
  };
}

export async function updateEmployee(id: string, input: UpdateEmployeeInput): Promise<UserDTO> {
  const employee = await User.findOne({ _id: id, role: 'employee' });
  if (!employee) {
    throw new AppError(404, 'Employee record not found.', 'EMPLOYEE_NOT_FOUND');
  }

  if (input.email && input.email.toLowerCase().trim() !== employee.email) {
    const emailTaken = await User.findOne({
      email: input.email.toLowerCase().trim(),
      _id: { $ne: employee._id }
    });
    if (emailTaken) {
      throw new AppError(409, 'Another account is already using this email address.', 'DUPLICATE_EMAIL');
    }
    employee.email = input.email.toLowerCase().trim();
  }

  if (input.employeeId && input.employeeId.toUpperCase().trim() !== employee.employeeId) {
    const idTaken = await User.findOne({
      employeeId: input.employeeId.toUpperCase().trim(),
      _id: { $ne: employee._id }
    });
    if (idTaken) {
      throw new AppError(
        409,
        `Employee ID "${input.employeeId.toUpperCase()}" is already assigned.`,
        'DUPLICATE_EMPLOYEE_ID'
      );
    }
    employee.employeeId = input.employeeId.toUpperCase().trim();
  }

  if (input.fullName !== undefined) employee.fullName = input.fullName.trim();
  if (input.phoneNumber !== undefined) employee.phoneNumber = input.phoneNumber.trim();
  if (input.department !== undefined) employee.department = input.department.trim();
  if (input.designation !== undefined) employee.designation = input.designation.trim();

  await employee.save();
  return toUserDTO(employee);
}

export async function deactivateEmployee(id: string): Promise<UserDTO> {
  const employee = await User.findOne({ _id: id, role: 'employee' });
  if (!employee) {
    throw new AppError(404, 'Employee record not found.', 'EMPLOYEE_NOT_FOUND');
  }

  if (!employee.isActive) {
    throw new AppError(400, 'Employee account is already deactivated.', 'ALREADY_INACTIVE');
  }

  const now = new Date();
  employee.isActive = false;
  employee.deactivatedAt = now;
  employee.tokenVersion += 1;
  await employee.save();

  // Close any open attendance session cleanly using server time
  const openSession = await AttendanceSession.findOne({ userId: employee._id, status: 'open' });
  if (openSession) {
    openSession.checkOutTime = now;
    openSession.durationSeconds = Math.max(
      0,
      Math.round((now.getTime() - openSession.checkInTime.getTime()) / 1000)
    );
    openSession.status = 'closed';
    await openSession.save();
  }

  return toUserDTO(employee);
}

export async function reactivateEmployee(id: string): Promise<UserDTO> {
  const employee = await User.findOne({ _id: id, role: 'employee' });
  if (!employee) {
    throw new AppError(404, 'Employee record not found.', 'EMPLOYEE_NOT_FOUND');
  }

  if (employee.isActive) {
    throw new AppError(400, 'Employee account is already active.', 'ALREADY_ACTIVE');
  }

  employee.isActive = true;
  employee.deactivatedAt = null;
  await employee.save();

  return toUserDTO(employee);
}

export async function resetEmployeePassword(
  id: string
): Promise<{ employee: UserDTO; temporaryPassword: string }> {
  const employee = await User.findOne({ _id: id, role: 'employee' });
  if (!employee) {
    throw new AppError(404, 'Employee record not found.', 'EMPLOYEE_NOT_FOUND');
  }

  const temporaryPassword = generateTemporaryPassword(12);
  employee.passwordHash = await hashPassword(temporaryPassword);
  employee.mustChangePassword = true;
  employee.tokenVersion += 1;
  await employee.save();

  return {
    employee: toUserDTO(employee),
    temporaryPassword
  };
}
