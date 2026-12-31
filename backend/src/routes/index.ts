import { Router } from 'express';
import mongoose from 'mongoose';
import attendanceRoutes from './attendance.routes';
import authRoutes from './auth.routes';
import employeeRoutes from './employee.routes';
import reportRoutes from './report.routes';

const router = Router();

router.get('/health', (_req, res) => {
  res.status(200).json({
    success: true,
    message: 'LessTaxi Mini HR & Attendance API is running.',
    data: {
      status: 'ok',
      database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
      serverTime: new Date().toISOString()
    }
  });
});

router.use('/auth', authRoutes);
router.use('/employees', employeeRoutes);
router.use('/attendance', attendanceRoutes);
router.use('/reports', reportRoutes);

export default router;
