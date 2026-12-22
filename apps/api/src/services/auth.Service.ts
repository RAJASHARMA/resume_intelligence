import { findByEmail, create } from '../models/user';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcrypt';

const authError = (
  message: string,
  statusCode: number,
): Error & { statusCode: number } => {
  return Object.assign(new Error(message), { statusCode });
};

const generateToken = (userId: string) => {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET is not configured');
  }
  return jwt.sign({ sub: String(userId) }, secret, {
    expiresIn: '1h',
  });
};

export const registerUser = async (data: {
  name: string;
  email: string;
  password: string;
}) => {
  const existingUser = await findByEmail(data.email);
  if (existingUser) {
    throw authError('Email already registered', 409);
  }

  const passwordHash = await bcrypt.hash(data.password, 12);
  return create({
    name: data.name,
    email: data.email,
    passwordHash: passwordHash,
  });
};

export const loginUser = async (data: { email: string; password: string }) => {
  const user = await findByEmail(data.email);
  if (!user) {
    throw authError('Invalid email or password', 401);
  }
  const isPasswordValid = await bcrypt.compare(
    data.password,
    user.passwordHash,
  );
  if (!isPasswordValid) {
    throw authError('Invalid email or password', 401);
  }
  return { user, token: generateToken(user.id) };
};
