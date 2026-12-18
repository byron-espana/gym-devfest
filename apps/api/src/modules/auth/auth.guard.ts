import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../../database/prisma.service.js';
import type { Request } from 'express';
import type { Role } from '../../generated/prisma/enums.js';
import { IS_PUBLIC_KEY, ROLES_KEY } from './auth.decorators.js';
import type { AuthUser, JwtPayload } from './auth.types.js';

/** Guard global: toda ruta exige sesión salvo las marcadas con @Public(). */
@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly jwt: JwtService,
    private readonly reflector: Reflector,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const targets = [context.getHandler(), context.getClass()];
    if (this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, targets)) {
      return true;
    }

    const request = context.switchToHttp().getRequest<Request & { user?: AuthUser }>();
    const [type, token] = request.headers.authorization?.split(' ') ?? [];
    if (type !== 'Bearer' || !token) {
      throw new UnauthorizedException('Falta el token de sesión.');
    }

    let payload: JwtPayload;
    try {
      payload = await this.jwt.verifyAsync<JwtPayload>(token);
    } catch {
      throw new UnauthorizedException('La sesión no es válida o ya venció.');
    }

    // El token no basta: si al usuario lo eliminaron o le cambiaron el rol, manda la base.
    // Es una consulta por llave primaria en cada request.
    const user = await this.prisma.forTenant(payload.businessId).user.findUnique({
      where: { id: payload.sub },
      select: { id: true, businessId: true, role: true },
    });
    if (!user || user.businessId !== payload.businessId) {
      throw new UnauthorizedException('La sesión no es válida o ya venció.');
    }
    request.user = { userId: user.id, businessId: user.businessId, role: user.role };

    const roles = this.reflector.getAllAndOverride<Role[] | undefined>(ROLES_KEY, targets);
    if (roles && !roles.includes(user.role)) {
      throw new ForbiddenException('Tu rol no tiene permiso para esta acción.');
    }
    return true;
  }
}
