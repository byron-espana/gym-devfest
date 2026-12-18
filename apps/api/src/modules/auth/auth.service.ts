import {
  HttpException,
  HttpStatus,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../../database/prisma.service.js';
import type { LoginInput } from './auth.schemas.js';
import type { JwtPayload } from './auth.types.js';
import type { Role } from '../../generated/prisma/enums.js';

interface LoginRow {
  id: string;
  businessId: string;
  role: Role;
  passwordHash: string;
}
import { LoginAttempts } from './login-attempts.js';
import { hashPassword, verifyPassword } from './password.js';

/** Hash de relleno: si el correo no existe igual se calcula un hash, para no revelar qué correos existen por el tiempo de respuesta. */
const DUMMY_HASH = await hashPassword('dummy-password-for-timing');

const profileSelect = {
  id: true,
  name: true,
  email: true,
  role: true,
  business: { select: { id: true, name: true, memberLabel: true, timeZone: true } },
} as const;

@Injectable()
export class AuthService {
  private readonly attempts = new LoginAttempts();

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
  ) {}

  async login({ email, password }: LoginInput) {
    if (this.attempts.isBlocked(email)) {
      throw new HttpException(
        'Demasiados intentos fallidos. Espera unos minutos y vuelve a intentar.',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    // La tabla users tiene RLS: el login es la única búsqueda entre negocios y pasa por una función de la base.
    const [user] = await this.prisma.$queryRaw<LoginRow[]>`
      SELECT id, business_id AS "businessId", role, password_hash AS "passwordHash"
      FROM auth_find_user_by_email(${email})`;
    const valid = await verifyPassword(password, user?.passwordHash ?? DUMMY_HASH);
    if (!user || !valid) {
      this.attempts.recordFailure(email);
      throw new UnauthorizedException('Correo o contraseña incorrectos.');
    }
    this.attempts.reset(email);

    const payload: JwtPayload = { sub: user.id, businessId: user.businessId, role: user.role };
    return {
      accessToken: await this.jwt.signAsync(payload),
      user: await this.profile(user.id, user.businessId),
    };
  }

  async profile(userId: string, businessId: string) {
    const user = await this.prisma
      .forTenant(businessId)
      .user.findUnique({ where: { id: userId }, select: profileSelect });
    if (!user) {
      throw new NotFoundException('El usuario ya no existe.');
    }
    return user;
  }
}
