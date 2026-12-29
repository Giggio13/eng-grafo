import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import RegisterPage from '../../app/(publico)/(autenticacao)/registro/page';
import { ApiError } from '../../lib/api';
import { RegisterForm } from './RegisterForm';

const { registerMock, replaceMock, refreshMock } = vi.hoisted(() => ({
  registerMock: vi.fn(),
  replaceMock: vi.fn(),
  refreshMock: vi.fn(),
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: replaceMock, refresh: refreshMock }),
}));

vi.mock('../../lib/api', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../lib/api')>()),
  register: registerMock,
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

function getFields() {
  return {
    email: screen.getByLabelText('E-mail') as HTMLInputElement,
    password: screen.getByLabelText('Senha') as HTMLInputElement,
    passwordConfirmation: screen.getByLabelText('Confirmar senha') as HTMLInputElement,
  };
}

function fill(email: string, password: string, passwordConfirmation = password) {
  const fields = getFields();
  fireEvent.change(fields.email, { target: { value: email } });
  fireEvent.change(fields.password, { target: { value: password } });
  fireEvent.change(fields.passwordConfirmation, { target: { value: passwordConfirmation } });
  return fields;
}

function submit() {
  fireEvent.click(screen.getByRole('button', { name: 'Criar conta' }));
}

describe('RegisterForm', () => {
  it('começa com a ajuda da senha, sem erros, sem Alert e sem foco', () => {
    const { container } = render(<RegisterForm />);

    const { email, password, passwordConfirmation } = getFields();
    expect(screen.queryByRole('alert')).toBeNull();
    expect(container.querySelector('#password-help')?.textContent).toBe(
      'Use pelo menos 8 caracteres.',
    );
    expect(password.getAttribute('aria-describedby')).toBe('password-help');
    expect(document.activeElement).toBe(document.body);
    expect(email.getAttribute('autocomplete')).toBe('email');
    expect(email.getAttribute('inputmode')).toBe('email');
    expect(email.getAttribute('placeholder')).toBe('voce@exemplo.com');
    expect(password.getAttribute('autocomplete')).toBe('new-password');
    expect(passwordConfirmation.id).toBe('passwordConfirmation');
    expect(passwordConfirmation.getAttribute('type')).toBe('password');
    expect(passwordConfirmation.getAttribute('autocomplete')).toBe('new-password');
  });

  it('envio vazio mostra as três mensagens e foca o e-mail sem chamar a api', () => {
    render(<RegisterForm />);

    submit();

    expect(screen.getByText('Informe o e-mail.')).toBeDefined();
    expect(screen.getByText('Informe a senha.')).toBeDefined();
    expect(screen.getByText('Confirme a senha.')).toBeDefined();
    expect(document.activeElement).toBe(getFields().email);
    expect(registerMock).not.toHaveBeenCalled();
  });

  it('senha curta substitui a ajuda pelo erro e foca a senha', () => {
    const { container } = render(<RegisterForm />);

    const { password } = fill('ana@exemplo.com', '1234567');
    submit();

    expect(screen.getByText('A senha deve ter pelo menos 8 caracteres.')).toBeDefined();
    expect(password.getAttribute('aria-describedby')).toBe('password-error');
    expect(password.getAttribute('aria-invalid')).toBe('true');
    expect(container.querySelector('#password-help')).toBeNull();
    expect(document.activeElement).toBe(password);
    expect(registerMock).not.toHaveBeenCalled();
  });

  it('confirmação vazia e diferente da senha', () => {
    render(<RegisterForm />);

    const { passwordConfirmation } = fill('ana@exemplo.com', 'segredo123', '');
    submit();
    expect(screen.getByText('Confirme a senha.')).toBeDefined();
    expect(document.activeElement).toBe(passwordConfirmation);

    fireEvent.change(passwordConfirmation, { target: { value: 'segredo124' } });
    expect(screen.getByText('As senhas não coincidem.')).toBeDefined();
    expect(passwordConfirmation.getAttribute('aria-invalid')).toBe('true');
    expect(registerMock).not.toHaveBeenCalled();
  });

  it('mudar a senha depois do envio revalida também a confirmação', () => {
    render(<RegisterForm />);

    const { password } = fill('ana@exemplo.com', 'segredo123', 'segredo124');
    submit();
    expect(screen.getByText('As senhas não coincidem.')).toBeDefined();

    fireEvent.change(password, { target: { value: 'segredo124' } });
    expect(screen.queryByText('As senhas não coincidem.')).toBeNull();

    fireEvent.change(password, { target: { value: 'segredo125' } });
    expect(screen.getByText('As senhas não coincidem.')).toBeDefined();
  });

  it('envia só e-mail (aparado) e senha, sem passwordConfirmation', async () => {
    registerMock.mockResolvedValue({ user: { id: 'u1', email: 'ana@exemplo.com' } });
    render(<RegisterForm />);

    fill('  ana@exemplo.com ', 'segredo123');
    submit();

    await waitFor(() => expect(registerMock).toHaveBeenCalledTimes(1));
    expect(registerMock).toHaveBeenCalledWith({ email: 'ana@exemplo.com', password: 'segredo123' });
  });

  it('carregando mostra "Criando conta…" com aria-busy e ignora um novo envio', () => {
    registerMock.mockReturnValue(new Promise(() => {}));
    render(<RegisterForm />);

    const { email } = fill('ana@exemplo.com', 'segredo123');
    submit();

    expect(screen.getByRole('button', { name: 'Criando conta…' }).getAttribute('aria-busy')).toBe(
      'true',
    );
    fireEvent.submit(email.closest('form')!);
    expect(registerMock).toHaveBeenCalledTimes(1);
  });

  it('409 vira erro no E-mail com foco, mantém as senhas e some ao editar o e-mail', async () => {
    registerMock.mockRejectedValue(new ApiError(409, 'Este e-mail já está cadastrado.'));
    render(<RegisterForm />);

    const { email, password, passwordConfirmation } = fill('ana@exemplo.com', 'segredo123');
    submit();

    expect(await screen.findByText('Este e-mail já está cadastrado.')).toBeDefined();
    expect(screen.queryByRole('alert')).toBeNull();
    expect(email.getAttribute('aria-invalid')).toBe('true');
    expect(email.getAttribute('aria-describedby')).toBe('email-error');
    expect(document.activeElement).toBe(email);
    expect(password.value).toBe('segredo123');
    expect(passwordConfirmation.value).toBe('segredo123');

    fireEvent.blur(email);
    expect(screen.getByText('Este e-mail já está cadastrado.')).toBeDefined();

    fireEvent.change(email, { target: { value: 'bia@exemplo.com' } });
    expect(screen.queryByText('Este e-mail já está cadastrado.')).toBeNull();
    expect(email.hasAttribute('aria-invalid')).toBe(false);
  });

  it('400 mostra o Alert de dados inválidos', async () => {
    registerMock.mockRejectedValue(new ApiError(400, 'Dados inválidos.'));
    render(<RegisterForm />);

    fill('ana@exemplo.com', 'segredo123');
    submit();

    expect((await screen.findByRole('alert')).textContent).toBe(
      'Verifique os dados informados e tente novamente.',
    );
    expect(screen.getByRole('button', { name: 'Criar conta' }).hasAttribute('aria-busy')).toBe(
      false,
    );
  });

  it('outros erros mostram o Alert genérico, que some ao editar um campo', async () => {
    registerMock.mockRejectedValue(new ApiError(500, 'Erro interno.'));
    render(<RegisterForm />);

    const { passwordConfirmation } = fill('ana@exemplo.com', 'segredo123');
    submit();

    expect((await screen.findByRole('alert')).textContent).toBe(
      'Não foi possível criar a conta agora. Tente novamente em instantes.',
    );

    fireEvent.change(passwordConfirmation, { target: { value: 'segredo12' } });
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('sucesso vai para /dashboard com replace e refresh', async () => {
    registerMock.mockResolvedValue({ user: { id: 'u1', email: 'ana@exemplo.com' } });
    render(<RegisterForm />);

    fill('ana@exemplo.com', 'segredo123');
    submit();

    await waitFor(() => expect(replaceMock).toHaveBeenCalledWith('/dashboard'));
    expect(refreshMock).toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Criando conta…' })).toBeDefined();
  });
});

describe('RegisterPage', () => {
  it('tem o h1, a descrição e o link "Entrar" para /login', () => {
    render(<RegisterPage />);

    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Criar conta');
    expect(screen.getByText('Preencha os dados abaixo para começar.')).toBeDefined();
    expect(screen.getByText('Já tem uma conta?', { exact: false })).toBeDefined();
    expect(screen.getByRole('link', { name: 'Entrar' }).getAttribute('href')).toBe('/login');
  });
});
