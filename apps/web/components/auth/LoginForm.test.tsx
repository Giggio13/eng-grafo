import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import LoginPage from '../../app/(publico)/(autenticacao)/login/page';
import { ApiError } from '../../lib/api';
import { LoginForm } from './LoginForm';

const { loginMock, replaceMock, refreshMock } = vi.hoisted(() => ({
  loginMock: vi.fn(),
  replaceMock: vi.fn(),
  refreshMock: vi.fn(),
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: replaceMock, refresh: refreshMock }),
}));

vi.mock('../../lib/api', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../lib/api')>()),
  login: loginMock,
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

function getFields() {
  return {
    email: screen.getByLabelText('E-mail') as HTMLInputElement,
    password: screen.getByLabelText('Senha') as HTMLInputElement,
  };
}

function fill(email: string, password: string) {
  const fields = getFields();
  fireEvent.change(fields.email, { target: { value: email } });
  fireEvent.change(fields.password, { target: { value: password } });
  return fields;
}

function submit() {
  fireEvent.click(screen.getByRole('button', { name: 'Entrar' }));
}

describe('LoginForm', () => {
  it('começa sem erros, sem Alert e sem foco, com os atributos do design', () => {
    render(<LoginForm />);

    const { email, password } = getFields();
    expect(screen.queryByRole('alert')).toBeNull();
    expect(email.hasAttribute('aria-invalid')).toBe(false);
    expect(password.hasAttribute('aria-invalid')).toBe(false);
    expect(document.activeElement).toBe(document.body);
    expect(email.getAttribute('type')).toBe('email');
    expect(email.getAttribute('autocomplete')).toBe('email');
    expect(email.getAttribute('inputmode')).toBe('email');
    expect(email.getAttribute('placeholder')).toBe('voce@exemplo.com');
    expect(password.getAttribute('type')).toBe('password');
    expect(password.getAttribute('autocomplete')).toBe('current-password');
    expect(email.closest('form')?.noValidate).toBe(true);
  });

  it('envio vazio mostra as mensagens, marca os campos e foca o e-mail sem chamar a api', () => {
    render(<LoginForm />);

    submit();

    const { email, password } = getFields();
    expect(screen.getByText('Informe o e-mail.')).toBeDefined();
    expect(screen.getByText('Informe a senha.')).toBeDefined();
    expect(email.getAttribute('aria-invalid')).toBe('true');
    expect(password.getAttribute('aria-invalid')).toBe('true');
    expect(email.getAttribute('aria-describedby')).toBe('email-error');
    expect(document.activeElement).toBe(email);
    expect(loginMock).not.toHaveBeenCalled();
  });

  it('e-mail inválido mostra a mensagem de formato e foca o e-mail', () => {
    render(<LoginForm />);

    const { email } = fill('ana@', 'segredo123');
    submit();

    expect(screen.getByText('Informe um e-mail válido.')).toBeDefined();
    expect(screen.queryByText('Informe a senha.')).toBeNull();
    expect(document.activeElement).toBe(email);
    expect(loginMock).not.toHaveBeenCalled();
  });

  it('só senha vazia foca a senha', () => {
    render(<LoginForm />);

    const { password } = fill('ana@exemplo.com', '');
    submit();

    expect(document.activeElement).toBe(password);
  });

  it('depois do primeiro envio, revalida ao digitar e ao sair do campo', () => {
    render(<LoginForm />);

    submit();
    const { email, password } = getFields();

    fireEvent.change(email, { target: { value: 'ana@exemplo.com' } });
    expect(screen.queryByText('Informe o e-mail.')).toBeNull();
    expect(email.hasAttribute('aria-invalid')).toBe(false);
    expect(screen.getByText('Informe a senha.')).toBeDefined();

    fireEvent.change(email, { target: { value: 'ana' } });
    fireEvent.blur(email);
    expect(screen.getByText('Informe um e-mail válido.')).toBeDefined();

    fireEvent.change(password, { target: { value: 'x' } });
    expect(screen.queryByText('Informe a senha.')).toBeNull();
  });

  it('antes do primeiro envio, não valida ao digitar nem ao sair', () => {
    render(<LoginForm />);

    const { email } = getFields();
    fireEvent.change(email, { target: { value: 'ana' } });
    fireEvent.blur(email);

    expect(screen.queryByText('Informe um e-mail válido.')).toBeNull();
  });

  it('envia o e-mail aparado e a senha como digitada', async () => {
    loginMock.mockResolvedValue({ user: { id: 'u1', email: 'ana@exemplo.com' } });
    render(<LoginForm />);

    fill('  ana@exemplo.com  ', ' segredo ');
    submit();

    await waitFor(() => expect(loginMock).toHaveBeenCalledTimes(1));
    expect(loginMock).toHaveBeenCalledWith({ email: 'ana@exemplo.com', password: ' segredo ' });
  });

  it('carregando mostra "Entrando…" com aria-busy e ignora um novo envio', () => {
    loginMock.mockReturnValue(new Promise(() => {}));
    render(<LoginForm />);

    const { email } = fill('ana@exemplo.com', 'segredo123');
    submit();

    const button = screen.getByRole('button', { name: 'Entrando…' });
    expect(button.getAttribute('aria-busy')).toBe('true');
    expect(email.disabled).toBe(false);

    fireEvent.submit(email.closest('form')!);
    expect(loginMock).toHaveBeenCalledTimes(1);
  });

  it('401 mostra "E-mail ou senha incorretos." e mantém os valores', async () => {
    loginMock.mockRejectedValue(new ApiError(401, 'E-mail ou senha incorretos.'));
    render(<LoginForm />);

    const { email, password } = fill('ana@exemplo.com', 'errada123');
    submit();

    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toBe('E-mail ou senha incorretos.');
    expect(email.value).toBe('ana@exemplo.com');
    expect(password.value).toBe('errada123');
    expect(screen.getByRole('button', { name: 'Entrar' }).hasAttribute('aria-busy')).toBe(false);
    expect(replaceMock).not.toHaveBeenCalled();
  });

  it('falha de rede mostra a mensagem genérica e o Alert some ao editar um campo', async () => {
    loginMock.mockRejectedValue(new ApiError(0, 'Não foi possível falar com o servidor.'));
    render(<LoginForm />);

    const { password } = fill('ana@exemplo.com', 'segredo123');
    submit();

    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toBe('Não foi possível entrar agora. Tente novamente em instantes.');

    fireEvent.change(password, { target: { value: 'segredo1234' } });
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('erro inesperado (não ApiError) também usa a mensagem genérica', async () => {
    loginMock.mockRejectedValue(new Error('boom'));
    render(<LoginForm />);

    fill('ana@exemplo.com', 'segredo123');
    submit();

    expect((await screen.findByRole('alert')).textContent).toBe(
      'Não foi possível entrar agora. Tente novamente em instantes.',
    );
  });

  it('o Alert some no próximo envio', async () => {
    loginMock.mockRejectedValueOnce(new ApiError(401, 'E-mail ou senha incorretos.'));
    loginMock.mockReturnValueOnce(new Promise(() => {}));
    render(<LoginForm />);

    fill('ana@exemplo.com', 'errada123');
    submit();
    await screen.findByRole('alert');

    submit();

    expect(screen.queryByRole('alert')).toBeNull();
    expect(loginMock).toHaveBeenCalledTimes(2);
  });

  it('sucesso vai para /dashboard com replace e refresh, e o botão segue carregando', async () => {
    loginMock.mockResolvedValue({ user: { id: 'u1', email: 'ana@exemplo.com' } });
    render(<LoginForm />);

    fill('ana@exemplo.com', 'segredo123');
    submit();

    await waitFor(() => expect(replaceMock).toHaveBeenCalledWith('/dashboard'));
    expect(refreshMock).toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Entrando…' }).getAttribute('aria-busy')).toBe(
      'true',
    );
  });
});

describe('LoginPage', () => {
  it('tem o h1, a descrição e o link "Criar conta" para /registro', () => {
    render(<LoginPage />);

    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Entrar');
    expect(screen.getByText('Acesse sua conta para continuar.')).toBeDefined();
    expect(screen.getByText('Não tem uma conta?', { exact: false })).toBeDefined();
    const link = screen.getByRole('link', { name: 'Criar conta' });
    expect(link.getAttribute('href')).toBe('/registro');
  });
});
