import { Command } from '@nestjs/cqrs';

/** Encerra a sessão atual. A sessão é um JWT sem estado: o cookie é limpo no controller. */
export class LogoutCommand extends Command<void> {}
