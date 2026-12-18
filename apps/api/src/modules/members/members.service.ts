import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service.js';
import { Prisma } from '../../generated/prisma/client.js';
import { normalizeEcuadorPhone } from './domain/phone.js';
import type { ListMembersQuery, MemberInput } from './members.schemas.js';

/** "099 123" → "99123": quita el 0 inicial para encontrarlo dentro de +59399123... */
function phoneSearchTerm(search: string) {
  const digits = normalizeEcuadorPhone(search).replace(/^\+593|^0/, '');
  return digits.replace(/\D/g, '') || search;
}

const memberSelect = {
  id: true,
  firstName: true,
  lastName: true,
  documentType: true,
  documentId: true,
  phone: true,
  email: true,
  createdAt: true,
} as const;

@Injectable()
export class MembersService {
  constructor(private readonly prisma: PrismaService) {}

  async list(businessId: string, { search, page, pageSize }: ListMembersQuery) {
    const where: Prisma.MemberWhereInput = { businessId };
    if (search) {
      const contains = { contains: search, mode: 'insensitive' as const };
      where.OR = [
        { firstName: contains },
        { lastName: contains },
        { documentId: contains },
        { email: contains },
        // El WhatsApp se guarda como +593...: se busca también como lo escribe recepción (09...).
        { phone: { contains: phoneSearchTerm(search) } },
      ];
    }

    // Página y total en la misma transacción: una conexión y un resultado consistente.
    return this.prisma.withTenant(businessId, async (tx) => {
      const items = await tx.member.findMany({
        where,
        select: memberSelect,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        skip: (page - 1) * pageSize,
        take: pageSize,
      });
      const total = await tx.member.count({ where });
      return { items, total, page, pageSize };
    });
  }

  async get(businessId: string, id: string) {
    const member = await this.prisma
      .forTenant(businessId)
      .member.findFirst({ where: { id, businessId }, select: memberSelect });
    if (!member) {
      throw new NotFoundException('No encontramos ese socio.');
    }
    return member;
  }

  async create(businessId: string, input: MemberInput) {
    try {
      return await this.prisma
        .forTenant(businessId)
        .member.create({ data: { ...input, businessId }, select: memberSelect });
    } catch (error) {
      throw this.translateConflict(error);
    }
  }

  async update(businessId: string, id: string, input: MemberInput) {
    await this.get(businessId, id);
    try {
      return await this.prisma
        .forTenant(businessId)
        .member.update({ where: { id }, data: input, select: memberSelect });
    } catch (error) {
      throw this.translateConflict(error);
    }
  }

  private translateConflict(error: unknown) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      const detail = JSON.stringify(error.meta ?? {});
      return new ConflictException(
        detail.includes('phone')
          ? 'Ya existe un socio con ese WhatsApp.'
          : 'Ya existe un socio con ese documento.',
      );
    }
    return error;
  }
}
