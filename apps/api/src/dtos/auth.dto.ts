import { z } from 'zod';

const passwordRegex = /^(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9\s]).{8,}$/;

export const registerDtoSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(100),
  email: z.string().trim().email('A valid email address is required'),
  password: z
    .string()
    .regex(
      passwordRegex,
      'Password must be at least 8 characters and include an uppercase letter, a number, and a special character',
    ),
});

export const loginDtoSchema = z.object({
  email: z.string().trim().email('A valid email address is required'),
  password: z.string().min(1, 'Password is required'),
});

export const publicUserDtoSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  email: z.string().email(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export const authErrorResponseDtoSchema = z.object({
  success: z.literal(false),
  message: z.string(),
  errors: z
    .array(z.object({ field: z.string(), message: z.string() }))
    .optional(),
});

export const registerResponseDtoSchema = z.object({
  success: z.literal(true),
  message: z.string(),
  data: z.object({ user: publicUserDtoSchema }),
});

export const loginResponseDtoSchema = z.object({
  success: z.literal(true),
  message: z.string(),
  data: z.object({ user: publicUserDtoSchema, token: z.string() }),
});

export type RegisterDto = z.infer<typeof registerDtoSchema>;
export type LoginDto = z.infer<typeof loginDtoSchema>;
export type PublicUserDto = z.infer<typeof publicUserDtoSchema>;
export type AuthErrorResponseDto = z.infer<typeof authErrorResponseDtoSchema>;
export type RegisterResponseDto = z.infer<typeof registerResponseDtoSchema>;
export type LoginResponseDto = z.infer<typeof loginResponseDtoSchema>;
