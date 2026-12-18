import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { Prisma, PrismaClient } from '../generated/prisma/client.js';

export type TenantTransaction = Prisma.TransactionClient;

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleDestroy {
  constructor(config: ConfigService) {
    super({
      adapter: new PrismaPg({
        connectionString: config.getOrThrow<string>('DATABASE_URL'),
      }),
    });
  }

  /**
   * Cliente que solo ve los datos de un negocio.
   * Cada consulta corre en una transacción que fija `app.business_id`;
   * las políticas de Row Level Security de Postgres filtran con ese valor.
   * Es la red de seguridad: los services igual filtran por businessId.
   */
  forTenant(businessId: string) {
    return this.$extends({
      query: {
        $allModels: {
          $allOperations: async ({ args, query }) => {
            const [, result] = await this.$transaction([
              this.$executeRaw`SELECT set_config('app.business_id', ${businessId}, TRUE)`,
              query(args),
            ]);
            return result;
          },
        },
      },
    });
  }

  /**
   * Varias consultas de un negocio en una sola transacción y una sola conexión:
   * fija app.business_id una vez y la página y el total quedan consistentes.
   */
  withTenant<T>(businessId: string, work: (tx: TenantTransaction) => Promise<T>): Promise<T> {
    return this.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT set_config('app.business_id', ${businessId}, TRUE)`;
      return work(tx);
    });
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }
}
