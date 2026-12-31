import mongoose, { Document, Model, Schema } from 'mongoose';

export type AttendanceStatus = 'open' | 'closed';

export interface IAttendanceSession extends Document {
  _id: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  workDate: string; // YYYY-MM-DD in APP_TIMEZONE
  sessionNumber: number; // 1, 2, 3... per day
  checkInTime: Date; // Server-recorded UTC timestamp
  checkOutTime: Date | null; // Server-recorded UTC timestamp
  durationSeconds: number | null; // Calculated on server when checking out
  status: AttendanceStatus;
  createdAt: Date;
  updatedAt: Date;
}

const attendanceSessionSchema = new Schema<IAttendanceSession>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    workDate: {
      type: String,
      required: true,
      match: /^\d{4}-\d{2}-\d{2}$/,
      index: true
    },
    sessionNumber: {
      type: Number,
      required: true,
      min: 1
    },
    checkInTime: {
      type: Date,
      required: true
    },
    checkOutTime: {
      type: Date,
      default: null
    },
    durationSeconds: {
      type: Number,
      default: null,
      min: 0
    },
    status: {
      type: String,
      enum: ['open', 'closed'],
      required: true,
      default: 'open'
    }
  },
  {
    timestamps: true
  }
);

// Enforces atomically at the database level that an employee cannot have two active check-ins
attendanceSessionSchema.index(
  { userId: 1, status: 1 },
  {
    unique: true,
    partialFilterExpression: { status: 'open' }
  }
);

// Fast lookup for employee daily/monthly history and admin monthly reports
attendanceSessionSchema.index({ userId: 1, workDate: 1, sessionNumber: 1 });
attendanceSessionSchema.index({ workDate: 1, status: 1 });

export const AttendanceSession: Model<IAttendanceSession> =
  mongoose.models.AttendanceSession ||
  mongoose.model<IAttendanceSession>('AttendanceSession', attendanceSessionSchema);
