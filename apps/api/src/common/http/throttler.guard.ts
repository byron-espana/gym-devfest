import { createHash } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';
import type { Request } from 'express';
import { trustedClientIp } from './client-ip.js';

/**
 * Límite general de peticiones. Las peticiones con sesión se cuentan por sesión.
 * Las demás, por la IP del navegador que reenvía Next.js (ver client-ip.ts);
 * si no viene, por la IP de la conexión.
 */
@Injectable()
export class SessionThrottlerGuard extends ThrottlerGuard {
  protected override async getTracker(request: Request): Promise<string> {
    const authorization = request.headers.authorization;
    if (authorization) {
      return `session:${createHash('sha256').update(authorization).digest('hex').slice(0, 32)}`;
    }
    return `ip:${trustedClientIp(request) ?? request.ip}`;
  }
}
