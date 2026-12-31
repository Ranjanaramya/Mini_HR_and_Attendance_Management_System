import { Router } from 'express';
import * as employeeController from '../controllers/employee.controller';
import {
  authenticate,
  authorize,
  requirePasswordChanged
} from '../middlewares/auth.middleware';
import { validateRequest } from '../middlewares/validate.middleware';
import {
  createEmployeeSchema,
  employeeIdParamSchema,
  listEmployeesQuerySchema,
  updateEmployeeSchema
} from '../validators/employee.validator';

const router = Router();

// All employee management routes are restricted to authenticated admins
router.use(authenticate, requirePasswordChanged, authorize('admin'));

router.get('/', validateRequest(listEmployeesQuerySchema), employeeController.getEmployees);
router.post('/', validateRequest(createEmployeeSchema), employeeController.addEmployee);
router.get('/:id', validateRequest(employeeIdParamSchema), employeeController.getEmployeeProfile);
router.patch('/:id', validateRequest(updateEmployeeSchema), employeeController.editEmployee);
router.patch(
  '/:id/deactivate',
  validateRequest(employeeIdParamSchema),
  employeeController.deactivateEmployeeRecord
);
router.patch(
  '/:id/reactivate',
  validateRequest(employeeIdParamSchema),
  employeeController.reactivateEmployeeRecord
);
router.post(
  '/:id/reset-password',
  validateRequest(employeeIdParamSchema),
  employeeController.resetPassword
);

export default router;
