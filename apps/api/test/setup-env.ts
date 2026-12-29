// Variáveis de ambiente dos testes (carregado pelo `setupFiles` do jest),
// para o `validateEnv` aceitar o `AppModule` sem depender de um `.env` local.
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'segredo-de-teste-com-pelo-menos-32-caracteres';
process.env.DATABASE_URL = 'file:./test.db';
process.env.WEB_ORIGIN = 'http://localhost:3000';
