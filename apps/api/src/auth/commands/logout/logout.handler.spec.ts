import { Test } from '@nestjs/testing';
import { UserRepository } from '../../../usuario/user.repository';
import { LogoutCommand } from './logout.command';
import { LogoutHandler } from './logout.handler';

describe('LogoutHandler', () => {
  let handler: LogoutHandler;
  const userRepository = {
    findById: jest.fn(),
    findByEmail: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
  };

  beforeEach(async () => {
    jest.resetAllMocks();

    const moduleRef = await Test.createTestingModule({
      providers: [LogoutHandler, { provide: UserRepository, useValue: userRepository }],
    }).compile();

    handler = moduleRef.get(LogoutHandler);
  });

  it('encerra a sessão sem erro e sem tocar no repositório', async () => {
    await expect(handler.execute(new LogoutCommand())).resolves.toBeUndefined();

    for (const method of Object.values(userRepository)) {
      expect(method).not.toHaveBeenCalled();
    }
  });
});
