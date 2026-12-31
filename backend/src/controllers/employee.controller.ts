import { NextFunction, Request, Response } from 'express';
import {
  createEmployee,
  deactivateEmployee,
  getEmployeeById,
  listEmployees,
  reactivateEmployee,
  resetEmployeePassword,
  updateEmployee
} from '../services/employee.service';

export async function getEmployees(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const query = req.query as {
      search?: string;
      status?: 'all' | 'active' | 'inactive';
      department?: string;
      page?: number;
      limit?: number;
    };
    const data = await listEmployees(query);
    res.status(200).json({
      success: true,
      message: 'Employees fetched successfully.',
      data
    });
  } catch (error) {
    next(error);
  }
}

export async function addEmployee(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const data = await createEmployee(req.body, req.user!._id.toString());
    res.status(201).json({
      success: true,
      message: 'Employee account created with a temporary password.',
      data
    });
  } catch (error) {
    next(error);
  }
}

export async function getEmployeeProfile(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const data = await getEmployeeById(req.params.id);
    res.status(200).json({
      success: true,
      message: 'Employee profile fetched successfully.',
      data
    });
  } catch (error) {
    next(error);
  }
}

export async function editEmployee(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const employee = await updateEmployee(req.params.id, req.body);
    res.status(200).json({
      success: true,
      message: 'Employee details updated successfully.',
      data: { employee }
    });
  } catch (error) {
    next(error);
  }
}

export async function deactivateEmployeeRecord(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const employee = await deactivateEmployee(req.params.id);
    res.status(200).json({
      success: true,
      message: 'Employee account deactivated successfully.',
      data: { employee }
    });
  } catch (error) {
    next(error);
  }
}

export async function reactivateEmployeeRecord(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const employee = await reactivateEmployee(req.params.id);
    res.status(200).json({
      success: true,
      message: 'Employee account reactivated successfully.',
      data: { employee }
    });
  } catch (error) {
    next(error);
  }
}

export async function resetPassword(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const data = await resetEmployeePassword(req.params.id);
    res.status(200).json({
      success: true,
      message: 'A new temporary password has been generated for this employee.',
      data
    });
  } catch (error) {
    next(error);
  }
}
