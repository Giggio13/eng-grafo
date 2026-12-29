import { Injectable, type OnModuleDestroy } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

/**
 * Client do Prisma gerenciado pelo Nest. A conexão é preguiçosa (abre na
 * primeira consulta) e é encerrada quando a aplicação fecha.
 */
@Injectable()
export class PrismaService extends PrismaClient implements OnModuleDestroy {
  async onModuleDestroy(): Promise<void> {
    await this.$disconnect();
  }
}
