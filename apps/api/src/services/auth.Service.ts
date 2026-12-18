import { findByEmail, create } from '../models/user';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcrypt';

const generateToken = (userId: string) => {
  return jwt.sign({ sub: String(userId) }, process.env.JWT_SECRET, {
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
    throw new Error('User already exists');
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
    throw new Error('User not found');
  }
  const isPasswordValid = await bcrypt.compare(
    data.password,
    user.passwordHash,
  );
  if (!isPasswordValid) {
    throw new Error('Invalid password');
  }
  return { user, token: generateToken(user.id) };
};
