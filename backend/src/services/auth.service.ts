import { AppError } from '../middlewares/error.middleware';
import { User } from '../models/User';
import { toUserDTO, UserDTO } from '../utils/dto';
import { signAccessToken } from '../utils/jwt';
import { comparePassword, hashPassword } from '../utils/password';

export interface AuthResult {
  token: string;
  user: UserDTO;
}

export async function loginUser(email: string, password: string): Promise<AuthResult> {
  const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+passwordHash');

  if (!user) {
    throw new AppError(401, 'Invalid email or password.', 'INVALID_CREDENTIALS');
  }

  const isMatch = await comparePassword(password, user.passwordHash);
  if (!isMatch) {
    throw new AppError(401, 'Invalid email or password.', 'INVALID_CREDENTIALS');
  }

  if (!user.isActive) {
    throw new AppError(
      403,
      'Your account has been deactivated. Please contact your administrator.',
      'ACCOUNT_DEACTIVATED'
    );
  }

  const token = signAccessToken({
    sub: user._id.toString(),
    role: user.role,
    tokenVersion: user.tokenVersion
  });

  return {
    token,
    user: toUserDTO(user)
  };
}

export async function changeUserPassword(
  userId: string,
  currentPassword: string,
  newPassword: string
): Promise<AuthResult> {
  const user = await User.findById(userId).select('+passwordHash');

  if (!user) {
    throw new AppError(404, 'User account not found.', 'USER_NOT_FOUND');
  }

  if (!user.isActive) {
    throw new AppError(403, 'Deactivated accounts cannot update passwords.', 'ACCOUNT_DEACTIVATED');
  }

  const isCurrentValid = await comparePassword(currentPassword, user.passwordHash);
  if (!isCurrentValid) {
    throw new AppError(400, 'Current password is incorrect.', 'INVALID_CURRENT_PASSWORD');
  }

  const isSameAsCurrent = await comparePassword(newPassword, user.passwordHash);
  if (isSameAsCurrent) {
    throw new AppError(
      400,
      'New password must be different from your current password.',
      'SAME_PASSWORD'
    );
  }

  user.passwordHash = await hashPassword(newPassword);
  user.mustChangePassword = false;
  user.tokenVersion += 1;
  await user.save();

  const token = signAccessToken({
    sub: user._id.toString(),
    role: user.role,
    tokenVersion: user.tokenVersion
  });

  return {
    token,
    user: toUserDTO(user)
  };
}

export async function logoutUser(userId: string): Promise<void> {
  await User.findByIdAndUpdate(userId, { $inc: { tokenVersion: 1 } });
}
