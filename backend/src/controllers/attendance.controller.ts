import { NextFunction, Request, Response } from 'express';
import {
  checkInEmployee,
  checkOutEmployee,
  getEmployeeAttendanceHistory,
  getTodayAttendance
} from '../services/attendance.service';

export async function checkIn(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    // Always derived from verified JWT user — employees cannot check in for anyone else
    const data = await checkInEmployee(req.user!._id.toString());
    res.status(201).json({
      success: true,
      message: 'Checked in successfully.',
      data
    });
  } catch (error) {
    next(error);
  }
}

export async function checkOut(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const data = await checkOutEmployee(req.user!._id.toString());
    res.status(200).json({
      success: true,
      message: 'Checked out successfully.',
      data
    });
  } catch (error) {
    next(error);
  }
}

export async function getToday(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const data = await getTodayAttendance(req.user!._id.toString());
    res.status(200).json({
      success: true,
      message: "Today's attendance activity retrieved.",
      data
    });
  } catch (error) {
    next(error);
  }
}

export async function getHistory(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const month = typeof req.query.month === 'string' ? req.query.month : undefined;
    const data = await getEmployeeAttendanceHistory(req.user!._id.toString(), month);
    res.status(200).json({
      success: true,
      message: 'Attendance history retrieved.',
      data
    });
  } catch (error) {
    next(error);
  }
}
