import { Logger } from '@nestjs/common';
import { UserRegisteredEvent } from './user-registered.event';
import { UserRegisteredHandler } from './user-registered.handler';

describe('UserRegisteredHandler', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('loga o id do usuário e não o e-mail', () => {
    const log = jest.spyOn(Logger.prototype, 'log').mockImplementation(() => undefined);

    new UserRegisteredHandler().handle(new UserRegisteredEvent('user-1', 'ana@exemplo.com'));

    expect(log).toHaveBeenCalledTimes(1);
    const [message] = log.mock.calls[0];
    expect(message).toBe('Usuário registrado: user-1');
    expect(JSON.stringify(log.mock.calls)).not.toContain('ana@exemplo.com');
  });
});
