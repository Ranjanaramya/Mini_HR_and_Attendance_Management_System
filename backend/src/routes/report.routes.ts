import { Router } from 'express';
import * as reportController from '../controllers/report.controller';
import {
  authenticate,
  authorize,
  requirePasswordChanged
} from '../middlewares/auth.middleware';
import { validateRequest } from '../middlewares/validate.middleware';
import { monthlyReportQuerySchema } from '../validators/report.validator';

const router = Router();

router.use(authenticate, requirePasswordChanged, authorize('admin'));

router.get('/overview', reportController.getOverview);
router.get(
  '/monthly',
  validateRequest(monthlyReportQuerySchema),
  reportController.getMonthlyReport
);
router.get(
  '/monthly/export',
  validateRequest(monthlyReportQuerySchema),
  reportController.exportMonthlyReportCsv
);

export default router;
