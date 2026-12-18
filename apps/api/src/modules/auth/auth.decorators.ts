import { createParamDecorator, ExecutionContext, SetMetadata } from '@nestjs/common';
import type { Role } from '../../generated/prisma/enums.js';
import type { AuthUser } from './auth.types.js';

export const IS_PUBLIC_KEY = 'isPublic';
export const ROLES_KEY = 'roles';

/** La ruta no necesita sesión. Úsalo solo para login, health, el sitio público y webhooks. */
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);

/** Solo estos roles pueden llamar la ruta. */
export const Roles = (...roles: Role[]) => SetMetadata(ROLES_KEY, roles);

/** El usuario autenticado del request. */
export const CurrentUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext): AuthUser =>
    context.switchToHttp().getRequest<{ user: AuthUser }>().user,
);
