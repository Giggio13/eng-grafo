import { Logger } from '@nestjs/common';
import { PasswordChangedEvent } from './password-changed.event';
import { PasswordChangedHandler } from './password-changed.handler';

describe('PasswordChangedHandler', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('loga só o id do usuário', () => {
    const log = jest.spyOn(Logger.prototype, 'log').mockImplementation(() => undefined);

    new PasswordChangedHandler().handle(new PasswordChangedEvent('user-1'));

    expect(log).toHaveBeenCalledTimes(1);
    const [message] = log.mock.calls[0];
    expect(message).toBe('Senha alterada: user-1');
  });
});
