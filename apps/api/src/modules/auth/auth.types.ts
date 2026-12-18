import type { Role } from '../../generated/prisma/enums.js';

/** Lo que viaja en el token de sesión. El tenant sale de aquí, nunca del body. */
export interface JwtPayload {
  sub: string;
  businessId: string;
  role: Role;
}

/** Usuario autenticado disponible en cada request. */
export interface AuthUser {
  userId: string;
  businessId: string;
  role: Role;
}
