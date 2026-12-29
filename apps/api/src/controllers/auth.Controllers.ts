import type { Request, Response } from 'express';

import type {
  AuthErrorResponseDto,
  LoginDto,
  LoginResponseDto,
  RegisterDto,
  RegisterResponseDto,
} from '../dtos/auth.dto';
import { toPublicUserDto } from '../mappers/user.mapper';
import { registerUser, loginUser } from '../services/auth.Service';

type AuthServiceError = Error & { statusCode: number };
type DatabaseError = Error & { code: string };

const isAuthServiceError = (error: unknown): error is AuthServiceError => {
  return (
    error instanceof Error &&
    'statusCode' in error &&
    typeof error.statusCode === 'number'
  );
};

const hasErrorCode = (error: unknown): error is DatabaseError => {
  return (
    error instanceof Error && 'code' in error && typeof error.code === 'string'
  );
};

export const register = async (
  req: Request<Record<string, string>, unknown, RegisterDto>,
  res: Response<RegisterResponseDto | AuthErrorResponseDto>,
) => {
  try {
    const result = await registerUser(req.body);
    const user = toPublicUserDto(result);

    return res.status(201).json({
      success: true,
      message: 'User registered successfully',
      data: {
        user,
      },
    });
  } catch (error: unknown) {
    if (isAuthServiceError(error)) {
      return res.status(error.statusCode).json({
        success: false,
        message: error.message,
      });
    }

    if (
      hasErrorCode(error) &&
      (error.code === '23505' || error.code === 'P2002')
    ) {
      return res.status(409).json({
        success: false,
        message: 'Email already registered',
      });
    }

    console.error('Registration error:', error);

    return res.status(500).json({
      success: false,
      message: 'Internal server error',
    });
  }
};

export const login = async (
  req: Request<Record<string, string>, unknown, LoginDto>,
  res: Response<LoginResponseDto | AuthErrorResponseDto>,
) => {
  try {
    const result = await loginUser(req.body);
    const user = toPublicUserDto(result.user);

    return res.status(200).json({
      success: true,
      message: 'Login successful',
      data: {
        user,
        token: result.token,
      },
    });
  } catch (error: unknown) {
    if (isAuthServiceError(error)) {
      return res.status(error.statusCode).json({
        success: false,
        message: error.message,
      });
    }

    console.error('Login error:', error);

    return res.status(500).json({
      success: false,
      message: 'Internal server error',
    });
  }
};
