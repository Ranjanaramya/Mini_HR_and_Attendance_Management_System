import mongoose, { Document, Model, Schema } from 'mongoose';

export type UserRole = 'admin' | 'employee';

export interface IUser extends Document {
  _id: mongoose.Types.ObjectId;
  employeeId: string;
  fullName: string;
  email: string;
  phoneNumber: string;
  department: string;
  designation: string;
  role: UserRole;
  passwordHash: string;
  mustChangePassword: boolean;
  isActive: boolean;
  tokenVersion: number;
  deactivatedAt: Date | null;
  createdBy: mongoose.Types.ObjectId | null;
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<IUser>(
  {
    employeeId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      uppercase: true
    },
    fullName: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 120
    },
    email: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true
    },
    phoneNumber: {
      type: String,
      required: true,
      trim: true,
      maxlength: 30
    },
    department: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80
    },
    designation: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80
    },
    role: {
      type: String,
      enum: ['admin', 'employee'],
      required: true,
      default: 'employee'
    },
    passwordHash: {
      type: String,
      required: true,
      select: false
    },
    mustChangePassword: {
      type: Boolean,
      required: true,
      default: true
    },
    isActive: {
      type: Boolean,
      required: true,
      default: true
    },
    tokenVersion: {
      type: Number,
      required: true,
      default: 0
    },
    deactivatedAt: {
      type: Date,
      default: null
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      default: null
    }
  },
  {
    timestamps: true
  }
);

userSchema.index({ role: 1, isActive: 1 });
userSchema.index({ fullName: 1 });
userSchema.index({ department: 1 });

export const User: Model<IUser> = mongoose.models.User || mongoose.model<IUser>('User', userSchema);
