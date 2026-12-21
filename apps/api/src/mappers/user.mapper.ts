import type { User } from '@prisma/client';

import type { PublicUserDto } from '../dtos/auth.dto';

export const toPublicUserDto = (user: User): PublicUserDto => ({
  id: user.id,
  name: user.name,
  email: user.email,
  createdAt: user.createdAt.toISOString(),
  updatedAt: user.updatedAt.toISOString(),
});
