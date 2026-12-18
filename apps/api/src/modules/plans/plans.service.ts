import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { splitVat } from '@mensualia/shared';
import { PrismaService } from '../../database/prisma.service.js';
import { Prisma } from '../../generated/prisma/client.js';
import type { PlanInput } from './plans.schemas.js';

const planSelect = {
  id: true,
  name: true,
  description: true,
  priceCents: true,
  baseCents: true,
  vatCents: true,
  vatRate: true,
  intervalMonths: true,
  active: true,
  createdAt: true,
} as const;

@Injectable()
export class PlansService {
  constructor(private readonly prisma: PrismaService) {}

  list(businessId: string, { activeOnly = false } = {}) {
    return this.prisma.forTenant(businessId).plan.findMany({
      where: { businessId, ...(activeOnly ? { active: true } : {}) },
      select: planSelect,
      orderBy: [{ active: 'desc' }, { priceCents: 'asc' }],
    });
  }

  async get(businessId: string, id: string) {
    const plan = await this.prisma
      .forTenant(businessId)
      .plan.findFirst({ where: { id, businessId }, select: planSelect });
    if (!plan) {
      throw new NotFoundException('No encontramos ese plan.');
    }
    return plan;
  }

  async create(businessId: string, input: PlanInput) {
    try {
      return await this.prisma.forTenant(businessId).plan.create({
        data: { ...this.toData(input), businessId },
        select: planSelect,
      });
    } catch (error) {
      throw this.translateConflict(error);
    }
  }

  /** Cambiar el precio no afecta a las suscripciones existentes: cada una guarda su propio precio. */
  async update(businessId: string, id: string, input: PlanInput) {
    await this.get(businessId, id);
    try {
      return await this.prisma
        .forTenant(businessId)
        .plan.update({ where: { id }, data: this.toData(input), select: planSelect });
    } catch (error) {
      throw this.translateConflict(error);
    }
  }

  /** Los planes no se borran: se desactivan para que no se ofrezcan más. */
  async setActive(businessId: string, id: string, active: boolean) {
    await this.get(businessId, id);
    return this.prisma
      .forTenant(businessId)
      .plan.update({ where: { id }, data: { active }, select: planSelect });
  }

  private toData(input: PlanInput) {
    const { base, vat, rate } = splitVat(input.priceCents);
    return {
      name: input.name,
      description: input.description,
      priceCents: input.priceCents,
      baseCents: base,
      vatCents: vat,
      vatRate: rate,
      intervalMonths: input.intervalMonths,
    };
  }

  private translateConflict(error: unknown) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      return new ConflictException('Ya existe un plan con ese nombre.');
    }
    return error;
  }
}
