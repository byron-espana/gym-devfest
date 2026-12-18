import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service.js';

interface BusinessRow {
  id: string;
  name: string;
}

/**
 * Lo que el sitio público de un negocio puede ver sin sesión: su nombre y sus planes activos.
 * Nada de socios, pagos ni montos separados de IVA.
 */
@Injectable()
export class PublicSiteService {
  constructor(private readonly prisma: PrismaService) {}

  async plans(slug: string) {
    // businesses tiene RLS: sin sesión, la única forma de encontrar un negocio es esta función de la base.
    const [business] = await this.prisma.$queryRaw<BusinessRow[]>`
      SELECT id, name FROM public_find_business_by_slug(${slug})`;
    if (!business) {
      throw new NotFoundException('No encontramos ese negocio.');
    }

    const plans = await this.prisma.forTenant(business.id).plan.findMany({
      where: { businessId: business.id, active: true },
      select: { id: true, name: true, description: true, priceCents: true, intervalMonths: true },
      orderBy: [{ intervalMonths: 'asc' }, { priceCents: 'asc' }],
    });

    return { business: { name: business.name }, plans };
  }
}
