import { NextFunction, Request, Response } from 'express';
import {
  exportMonthlyAttendanceReportCsv,
  getAdminDashboardOverview,
  getMonthlyAttendanceReport
} from '../services/report.service';

export async function getOverview(_req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const data = await getAdminDashboardOverview();
    res.status(200).json({
      success: true,
      message: 'Admin dashboard overview fetched successfully.',
      data
    });
  } catch (error) {
    next(error);
  }
}

export async function getMonthlyReport(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { employeeId, month } = req.query as { employeeId: string; month: string };
    const data = await getMonthlyAttendanceReport(employeeId, month);
    res.status(200).json({
      success: true,
      message: 'Monthly attendance report generated successfully.',
      data
    });
  } catch (error) {
    next(error);
  }
}

export async function exportMonthlyReportCsv(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { employeeId, month } = req.query as { employeeId: string; month: string };
    const { filename, csv } = await exportMonthlyAttendanceReportCsv(employeeId, month);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.status(200).send(csv);
  } catch (error) {
    next(error);
  }
}
