import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../src/app';
import { AttendanceSession } from '../src/models/AttendanceSession';
import { User } from '../src/models/User';
import { formatWorkDate, getCurrentMonthString } from '../src/utils/date';
import { hashPassword } from '../src/utils/password';

process.env.NODE_ENV = 'test';

let mongoServer: MongoMemoryServer;
const app = createApp();

let adminToken = '';
let employeeId = '';
let employeeEmail = 'saman.kumara@workpulse.com';
let employeeTempPassword = '';
let employeeToken = '';
let employee2Token = '';

describe('WorkPulse HR & Attendance API - Integration Tests', () => {
  beforeAll(async () => {
    mongoServer = await MongoMemoryServer.create();
    await mongoose.connect(mongoServer.getUri('workpulse_hr_test'));

    // Ensure indexes (including partial unique index on open attendance sessions) are built
    await User.syncIndexes();
    await AttendanceSession.syncIndexes();

    await User.create({
      employeeId: 'ADM-001',
      fullName: 'Test Admin',
      email: 'admin@workpulse.com',
      phoneNumber: '+94 11 234 5678',
      department: 'Human Resources',
      designation: 'HR Administrator',
      role: 'admin',
      passwordHash: await hashPassword('Admin@1234'),
      mustChangePassword: false,
      isActive: true
    });
  });

  afterAll(async () => {
    await mongoose.disconnect();
    if (mongoServer) {
      await mongoServer.stop();
    }
  });

  it('GET /api/health returns healthy status', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.database).toBe('connected');
  });

  it('POST /api/auth/login rejects invalid credentials and accepts valid admin credentials', async () => {
    const badRes = await request(app).post('/api/auth/login').send({
      email: 'admin@workpulse.com',
      password: 'WrongPassword1'
    });
    expect(badRes.status).toBe(401);
    expect(badRes.body.success).toBe(false);

    const goodRes = await request(app).post('/api/auth/login').send({
      email: 'admin@workpulse.com',
      password: 'Admin@1234'
    });
    expect(goodRes.status).toBe(200);
    expect(goodRes.body.data.token).toBeTruthy();
    expect(goodRes.body.data.user.role).toBe('admin');
    expect(goodRes.body.data.user.passwordHash).toBeUndefined();
    adminToken = goodRes.body.data.token;
  });

  it('Admin can create an employee and receives a generated temporary password', async () => {
    // Invalid phone numbers are rejected by standard phone validation
    for (const invalidPhone of ['-------', '12345', '0000000000', '+94 77 123', '+0123456789', '(077 1234567']) {
      const invalidRes = await request(app)
        .post('/api/employees')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          fullName: 'Invalid Phone Test',
          email: 'invalid.phone@workpulse.com',
          phoneNumber: invalidPhone,
          department: 'Engineering',
          designation: 'Software Engineer'
        });
      expect(invalidRes.status).toBe(400);
      expect(invalidRes.body.code).toBe('VALIDATION_ERROR');
    }

    const res = await request(app)
      .post('/api/employees')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        fullName: 'Saman Kumara',
        email: employeeEmail,
        phoneNumber: '+94 77 123 4567',
        department: 'Engineering',
        designation: 'Software Engineer'
      });

    expect(res.status).toBe(201);
    expect(res.body.data.employee.employeeId).toBe('EMP-001');
    expect(res.body.data.employee.mustChangePassword).toBe(true);
    expect(res.body.data.temporaryPassword).toBeTruthy();
    expect(res.body.data.temporaryPassword.length).toBeGreaterThanOrEqual(10);

    employeeId = res.body.data.employee.id;
    employeeTempPassword = res.body.data.temporaryPassword;
  });

  it('Employee must change temporary password on first login before accessing attendance', async () => {
    const loginRes = await request(app).post('/api/auth/login').send({
      email: employeeEmail,
      password: employeeTempPassword
    });
    expect(loginRes.status).toBe(200);
    expect(loginRes.body.data.user.mustChangePassword).toBe(true);
    const oldToken = loginRes.body.data.token;

    // Blocked from attendance endpoints until password is changed
    const blockedRes = await request(app)
      .post('/api/attendance/check-in')
      .set('Authorization', `Bearer ${oldToken}`);
    expect(blockedRes.status).toBe(403);
    expect(blockedRes.body.code).toBe('PASSWORD_CHANGE_REQUIRED');

    // Weak password rejected
    const weakRes = await request(app)
      .post('/api/auth/change-password')
      .set('Authorization', `Bearer ${oldToken}`)
      .send({
        currentPassword: employeeTempPassword,
        newPassword: 'short'
      });
    expect(weakRes.status).toBe(400);

    // Valid password change succeeds and issues fresh token
    const changeRes = await request(app)
      .post('/api/auth/change-password')
      .set('Authorization', `Bearer ${oldToken}`)
      .send({
        currentPassword: employeeTempPassword,
        newPassword: 'NewSecure@2027'
      });
    expect(changeRes.status).toBe(200);
    expect(changeRes.body.data.user.mustChangePassword).toBe(false);
    expect(changeRes.body.data.token).toBeTruthy();
    employeeToken = changeRes.body.data.token;

    // Old token is immediately invalidated via tokenVersion bump
    const oldTokenCheck = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${oldToken}`);
    expect(oldTokenCheck.status).toBe(401);
    expect(oldTokenCheck.body.code).toBe('TOKEN_REVOKED');
  });

  it('Enforces role-based authorization strictly', async () => {
    const empToAdminList = await request(app)
      .get('/api/employees')
      .set('Authorization', `Bearer ${employeeToken}`);
    expect(empToAdminList.status).toBe(403);

    const empToReports = await request(app)
      .get('/api/reports/overview')
      .set('Authorization', `Bearer ${employeeToken}`);
    expect(empToReports.status).toBe(403);

    const adminToCheckIn = await request(app)
      .post('/api/attendance/check-in')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(adminToCheckIn.status).toBe(403);
  });

  it('Enforces attendance rules: no checkout without check-in, no double check-in, multiple sessions supported', async () => {
    // 1. Cannot check out without an active check-in
    const earlyCheckout = await request(app)
      .post('/api/attendance/check-out')
      .set('Authorization', `Bearer ${employeeToken}`);
    expect(earlyCheckout.status).toBe(400);
    expect(earlyCheckout.body.code).toBe('NO_ACTIVE_CHECKIN');

    // 2. Session 1 check-in succeeds
    const checkIn1 = await request(app)
      .post('/api/attendance/check-in')
      .set('Authorization', `Bearer ${employeeToken}`);
    expect(checkIn1.status).toBe(201);
    expect(checkIn1.body.data.session.sessionNumber).toBe(1);
    expect(checkIn1.body.data.session.status).toBe('open');

    // 3. Double check-in is rejected
    const doubleCheckIn = await request(app)
      .post('/api/attendance/check-in')
      .set('Authorization', `Bearer ${employeeToken}`);
    expect(doubleCheckIn.status).toBe(409);
    expect(doubleCheckIn.body.code).toBe('ALREADY_CHECKED_IN');

    // 4. Session 1 check-out succeeds with backend-computed duration
    const checkOut1 = await request(app)
      .post('/api/attendance/check-out')
      .set('Authorization', `Bearer ${employeeToken}`);
    expect(checkOut1.status).toBe(200);
    expect(checkOut1.body.data.session.status).toBe('closed');
    expect(checkOut1.body.data.session.durationSeconds).toBeGreaterThanOrEqual(0);

    // 5. Session 2 (e.g. evening session) on the same day succeeds
    const checkIn2 = await request(app)
      .post('/api/attendance/check-in')
      .set('Authorization', `Bearer ${employeeToken}`);
    expect(checkIn2.status).toBe(201);
    expect(checkIn2.body.data.session.sessionNumber).toBe(2);

    const checkOut2 = await request(app)
      .post('/api/attendance/check-out')
      .set('Authorization', `Bearer ${employeeToken}`);
    expect(checkOut2.status).toBe(200);

    // 6. Today's activity returns both sessions
    const todayRes = await request(app)
      .get('/api/attendance/today')
      .set('Authorization', `Bearer ${employeeToken}`);
    expect(todayRes.status).toBe(200);
    expect(todayRes.body.data.sessions).toHaveLength(2);
    expect(todayRes.body.data.status).toBe('checked_out');
  });

  it('Isolates employee attendance so another employee cannot see others records', async () => {
    const createEmp2 = await request(app)
      .post('/api/employees')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        fullName: 'Amaya Perera',
        email: 'amaya.perera@workpulse.com',
        phoneNumber: '+94 71 555 8899',
        department: 'Operations',
        designation: 'Coordinator'
      });
    expect(createEmp2.status).toBe(201);

    const loginEmp2 = await request(app).post('/api/auth/login').send({
      email: 'amaya.perera@workpulse.com',
      password: createEmp2.body.data.temporaryPassword
    });
    const changeEmp2 = await request(app)
      .post('/api/auth/change-password')
      .set('Authorization', `Bearer ${loginEmp2.body.data.token}`)
      .send({
        currentPassword: createEmp2.body.data.temporaryPassword,
        newPassword: 'AmayaPass@2027'
      });
    employee2Token = changeEmp2.body.data.token;

    const todayEmp2 = await request(app)
      .get('/api/attendance/today')
      .set('Authorization', `Bearer ${employee2Token}`);
    expect(todayEmp2.status).toBe(200);
    expect(todayEmp2.body.data.sessions).toHaveLength(0);
  });

  it('Admin can search, view, edit employees and view/export monthly attendance reports', async () => {
    const searchRes = await request(app)
      .get('/api/employees?search=Saman')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(searchRes.status).toBe(200);
    expect(searchRes.body.data.employees).toHaveLength(1);
    expect(searchRes.body.data.employees[0].fullName).toBe('Saman Kumara');

    const editRes = await request(app)
      .patch(`/api/employees/${employeeId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ designation: 'Associate Software Engineer' });
    expect(editRes.status).toBe(200);
    expect(editRes.body.data.employee.designation).toBe('Associate Software Engineer');

    // Insert a deterministic 3h30m closed session for exact hour verification
    const today = formatWorkDate(new Date());
    const start = new Date(Date.now() - 4 * 60 * 60 * 1000);
    const end = new Date(start.getTime() + 3.5 * 60 * 60 * 1000);
    await AttendanceSession.create({
      userId: new mongoose.Types.ObjectId(employeeId),
      workDate: today,
      sessionNumber: 3,
      checkInTime: start,
      checkOutTime: end,
      durationSeconds: 3.5 * 3600,
      status: 'closed'
    });

    const currentMonth = getCurrentMonthString();
    const reportRes = await request(app)
      .get(`/api/reports/monthly?employeeId=${employeeId}&month=${currentMonth}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(reportRes.status).toBe(200);
    expect(reportRes.body.data.summary.totalSessions).toBe(3);
    expect(reportRes.body.data.summary.totalHours).toBeGreaterThanOrEqual(3.5);
    expect(reportRes.body.data.days).toHaveLength(1);
    expect(reportRes.body.data.days[0].sessions).toHaveLength(3);

    const csvRes = await request(app)
      .get(`/api/reports/monthly/export?employeeId=${employeeId}&month=${currentMonth}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(csvRes.status).toBe(200);
    expect(csvRes.headers['content-type']).toContain('text/csv');
    expect(csvRes.text).toContain('Saman Kumara');
    expect(csvRes.text).toContain('MONTHLY SUMMARY');
  });

  it('Deactivating an employee revokes active tokens and blocks login; reactivating restores access', async () => {
    const deactRes = await request(app)
      .patch(`/api/employees/${employeeId}/deactivate`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(deactRes.status).toBe(200);
    expect(deactRes.body.data.employee.isActive).toBe(false);

    const revokedCheck = await request(app)
      .get('/api/attendance/today')
      .set('Authorization', `Bearer ${employeeToken}`);
    expect(revokedCheck.status).toBe(403);
    expect(revokedCheck.body.code).toBe('ACCOUNT_DEACTIVATED');

    const blockedLogin = await request(app).post('/api/auth/login').send({
      email: employeeEmail,
      password: 'NewSecure@2027'
    });
    expect(blockedLogin.status).toBe(403);

    const reactRes = await request(app)
      .patch(`/api/employees/${employeeId}/reactivate`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(reactRes.status).toBe(200);
    expect(reactRes.body.data.employee.isActive).toBe(true);
  });

  it('Logout invalidates the current token immediately', async () => {
    const logoutRes = await request(app)
      .post('/api/auth/logout')
      .set('Authorization', `Bearer ${employee2Token}`);
    expect(logoutRes.status).toBe(200);

    const afterLogout = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${employee2Token}`);
    expect(afterLogout.status).toBe(401);
  });
});
