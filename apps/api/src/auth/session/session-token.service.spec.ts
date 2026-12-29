import { JwtService } from '@nestjs/jwt';
import { SessionTokenService } from './session-token.service';

const SECRET = 'segredo-de-teste-com-pelo-menos-32-caracteres';

describe('SessionTokenService', () => {
  const jwtService = new JwtService({ secret: SECRET, signOptions: { expiresIn: '7d' } });
  const service = new SessionTokenService(jwtService);

  it('verifica o token que ele mesmo assinou e devolve o id do usuário', async () => {
    const token = await service.sign({ id: 'user-1' });

    await expect(service.verify(token)).resolves.toEqual({ userId: 'user-1' });
  });

  it('devolve null para token assinado com outro segredo', async () => {
    const other = new JwtService({ secret: 'outro-segredo-com-pelo-menos-32-caracteres' });
    const token = await other.signAsync({ sub: 'user-1' });

    await expect(service.verify(token)).resolves.toBeNull();
  });

  it('devolve null para token expirado', async () => {
    const token = await jwtService.signAsync({ sub: 'user-1' }, { expiresIn: -60 });

    await expect(service.verify(token)).resolves.toBeNull();
  });

  it('devolve null para lixo', async () => {
    await expect(service.verify('nao-e-um-jwt')).resolves.toBeNull();
    await expect(service.verify('')).resolves.toBeNull();
  });

  it('devolve null para token sem sub', async () => {
    const token = await jwtService.signAsync({ foo: 'bar' });

    await expect(service.verify(token)).resolves.toBeNull();
  });
});
