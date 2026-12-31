import { Router } from 'express';
import * as attendanceController from '../controllers/attendance.controller';
import {
  authenticate,
  authorize,
  requirePasswordChanged
} from '../middlewares/auth.middleware';
import { validateRequest } from '../middlewares/validate.middleware';
import { attendanceHistoryQuerySchema } from '../validators/attendance.validator';

const router = Router();

// All attendance self-service endpoints are restricted to active employees who changed their temporary password
router.use(authenticate, requirePasswordChanged, authorize('employee'));

router.post('/check-in', attendanceController.checkIn);
router.post('/check-out', attendanceController.checkOut);
router.get('/today', attendanceController.getToday);
router.get(
  '/history',
  validateRequest(attendanceHistoryQuerySchema),
  attendanceController.getHistory
);

export default router;
