import { env } from '../config/env';
import { AttendanceSession } from '../models/AttendanceSession';
import { User } from '../models/User';
import { formatWorkDate } from './date';
import { hashPassword } from './password';

function buildDateAtColomboTime(daysAgo: number, hour: number, minute: number): Date {
  // Build a timestamp relative to today in UTC+05:30 (Asia/Colombo)
  const now = new Date();
  const target = new Date(now.getTime() - daysAgo * 24 * 60 * 60 * 1000);
  const workDate = formatWorkDate(target);
  const hh = String(hour).padStart(2, '0');
  const mm = String(minute).padStart(2, '0');
  return new Date(`${workDate}T${hh}:${mm}:00+05:30`);
}

export async function seedDatabase(): Promise<void> {
  // 1. Ensure Admin Account exists
  let admin = await User.findOne({ email: env.SEED_ADMIN_EMAIL.toLowerCase() });
  if (!admin) {
    const adminPasswordHash = await hashPassword(env.SEED_ADMIN_PASSWORD);
    admin = await User.create({
      employeeId: 'ADM-001',
      fullName: env.SEED_ADMIN_NAME,
      email: env.SEED_ADMIN_EMAIL.toLowerCase(),
      phoneNumber: '+94 11 234 5678',
      department: 'Human Resources',
      designation: 'HR Administrator',
      role: 'admin',
      passwordHash: adminPasswordHash,
      mustChangePassword: false,
      isActive: true
    });
    console.log(`[Seed] Created Admin: ${admin.email}`);
  }

  // 2. Ensure Sample Employees exist
  const sampleEmployees = [
    {
      employeeId: 'EMP-001',
      fullName: 'Nimal Perera',
      email: 'nimal.perera@workpulse.com',
      phoneNumber: '+94 77 452 1980',
      department: 'Engineering',
      designation: 'Software Engineer',
      password: 'Employee@1234',
      mustChangePassword: false
    },
    {
      employeeId: 'EMP-002',
      fullName: 'Kavindi Silva',
      email: 'kavindi.silva@workpulse.com',
      phoneNumber: '+94 76 883 4120',
      department: 'Operations',
      designation: 'Dispatch Coordinator',
      password: 'TempPass@123',
      mustChangePassword: true
    },
    {
      employeeId: 'EMP-003',
      fullName: 'Kasun Fernando',
      email: 'kasun.fernando@workpulse.com',
      phoneNumber: '+94 71 390 2254',
      department: 'Customer Support',
      designation: 'Support Specialist',
      password: 'Employee@1234',
      mustChangePassword: false
    },
    {
      employeeId: 'EMP-004',
      fullName: 'Dilini Jayasinghe',
      email: 'dilini.jayasinghe@workpulse.com',
      phoneNumber: '+94 75 612 8841',
      department: 'Finance',
      designation: 'Accounts Executive',
      password: 'Employee@1234',
      mustChangePassword: false
    }
  ];

  const createdUsers: Record<string, typeof admin> = {};

  for (const item of sampleEmployees) {
    let emp = await User.findOne({ email: item.email });
    if (!emp) {
      emp = await User.create({
        employeeId: item.employeeId,
        fullName: item.fullName,
        email: item.email,
        phoneNumber: item.phoneNumber,
        department: item.department,
        designation: item.designation,
        role: 'employee',
        passwordHash: await hashPassword(item.password),
        mustChangePassword: item.mustChangePassword,
        isActive: true,
        createdBy: admin._id
      });
      console.log(`[Seed] Created Employee: ${emp.employeeId} (${emp.email})`);
    }
    createdUsers[item.employeeId] = emp;
  }

  // 3. Seed realistic multi-session attendance history if collection is empty
  const existingSessions = await AttendanceSession.countDocuments();
  if (existingSessions === 0) {
    const nimal = createdUsers['EMP-001'];
    const kasun = createdUsers['EMP-003'];
    const dilini = createdUsers['EMP-004'];

    const sessionsToInsert: Array<{
      userId: typeof admin._id;
      workDate: string;
      sessionNumber: number;
      checkInTime: Date;
      checkOutTime: Date | null;
      durationSeconds: number | null;
      status: 'open' | 'closed';
    }> = [];

    const addClosedSession = (
      userId: typeof admin._id,
      daysAgo: number,
      sessionNumber: number,
      startH: number,
      startM: number,
      endH: number,
      endM: number
    ) => {
      const checkInTime = buildDateAtColomboTime(daysAgo, startH, startM);
      const checkOutTime = buildDateAtColomboTime(daysAgo, endH, endM);
      const durationSeconds = Math.max(
        0,
        Math.round((checkOutTime.getTime() - checkInTime.getTime()) / 1000)
      );
      sessionsToInsert.push({
        userId,
        workDate: formatWorkDate(checkInTime),
        sessionNumber,
        checkInTime,
        checkOutTime,
        durationSeconds,
        status: 'closed'
      });
    };

    // Nimal: multi-session workdays across past 6 days (morning + evening)
    if (nimal) {
      for (const d of [6, 5, 4, 3, 2, 1]) {
        addClosedSession(nimal._id, d, 1, 8, 30 + (d % 3) * 5, 12, 30);
        addClosedSession(nimal._id, d, 2, 13, 30, 17, 45 - (d % 2) * 15);
      }
      // Completed morning session today so Nimal can test checking in for an evening session immediately
      const now = new Date();
      const fourHoursAgo = new Date(now.getTime() - 4 * 60 * 60 * 1000);
      const thirtyMinsAgo = new Date(now.getTime() - 30 * 60 * 1000);
      if (formatWorkDate(fourHoursAgo) === formatWorkDate(now)) {
        sessionsToInsert.push({
          userId: nimal._id,
          workDate: formatWorkDate(now),
          sessionNumber: 1,
          checkInTime: fourHoursAgo,
          checkOutTime: thirtyMinsAgo,
          durationSeconds: Math.round((thirtyMinsAgo.getTime() - fourHoursAgo.getTime()) / 1000),
          status: 'closed'
        });
      }
    }

    // Kasun: past 5 days + currently checked in today
    if (kasun) {
      for (const d of [5, 4, 3, 2, 1]) {
        addClosedSession(kasun._id, d, 1, 9, 0, 13, 0);
        addClosedSession(kasun._id, d, 2, 14, 0, 18, 0);
      }
      const now = new Date();
      const twoHoursAgo = new Date(now.getTime() - 2 * 60 * 60 * 1000);
      sessionsToInsert.push({
        userId: kasun._id,
        workDate: formatWorkDate(now),
        sessionNumber: 1,
        checkInTime: formatWorkDate(twoHoursAgo) === formatWorkDate(now) ? twoHoursAgo : now,
        checkOutTime: null,
        durationSeconds: null,
        status: 'open'
      });
    }

    // Dilini: past 4 days
    if (dilini) {
      for (const d of [4, 3, 2, 1]) {
        addClosedSession(dilini._id, d, 1, 8, 45, 12, 45);
        addClosedSession(dilini._id, d, 2, 13, 45, 17, 15);
      }
    }

    await AttendanceSession.insertMany(sessionsToInsert);
    console.log(`[Seed] Inserted ${sessionsToInsert.length} sample attendance sessions`);
  }
}
