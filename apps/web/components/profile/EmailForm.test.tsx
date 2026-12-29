import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../../lib/api';
import { SessionProvider, useSession } from '../../lib/api/session-context';
import { EmailForm } from './EmailForm';

const { updateEmailMock, replaceMock, refreshMock } = vi.hoisted(() => ({
  updateEmailMock: vi.fn(),
  replaceMock: vi.fn(),
  refreshMock: vi.fn(),
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: replaceMock, refresh: refreshMock }),
}));

vi.mock('../../lib/api', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../lib/api')>()),
  updateEmail: updateEmailMock,
}));

const EMAIL = 'maria.silva@exemplo.com';

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

/** Mostra o e-mail da sessão, como a top bar. */
function SessionEmail() {
  const { user } = useSession();
  // span (e não <output>, que tem o papel "status" e se confundiria com o Alert de sucesso)
  return <span data-testid="session-email">{user?.email ?? ''}</span>;
}

function renderForm() {
  render(
    <SessionProvider initialUser={{ id: 'u1', email: EMAIL }}>
      <SessionEmail />
      <EmailForm />
    </SessionProvider>,
  );
}

function getInput() {
  // `getByLabelText` também casaria com a <section> e o <form>, rotulados pelo título do Card.
  return screen.getByRole('textbox', { name: 'E-mail' }) as HTMLInputElement;
}

function getSessionEmail() {
  return screen.getByTestId('session-email').textContent;
}

function type(value: string) {
  fireEvent.change(getInput(), { target: { value } });
}

function submit() {
  fireEvent.click(screen.getByRole('button', { name: 'Salvar e-mail' }));
}

function profile(email: string) {
  return {
    user: {
      id: 'u1',
      email,
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-10-27T00:00:00.000Z',
    },
  };
}

describe('EmailForm', () => {
  it('começa com o e-mail da sessão, os atributos do design, sem Alert e sem foco', () => {
    renderForm();

    const input = getInput();
    const form = input.closest('form')!;
    const section = screen.getByRole('region', { name: 'E-mail' });
    const button = screen.getByRole('button', { name: 'Salvar e-mail' });

    expect(input.value).toBe(EMAIL);
    expect(input.id).toBe('email');
    expect(input.getAttribute('type')).toBe('email');
    expect(input.getAttribute('autocomplete')).toBe('email');
    expect(input.getAttribute('inputmode')).toBe('email');
    expect(input.getAttribute('placeholder')).toBe('voce@exemplo.com');
    expect(input.hasAttribute('aria-invalid')).toBe(false);
    expect(form.id).toBe('email-form');
    expect(form.noValidate).toBe(true);
    expect(form.getAttribute('aria-labelledby')).toBe('email-card-title');
    expect(section.getAttribute('aria-labelledby')).toBe('email-card-title');
    expect(screen.getByRole('heading', { level: 2, name: 'E-mail' }).id).toBe('email-card-title');
    expect(screen.getByText('É com este e-mail que você entra na sua conta.')).toBeDefined();
    expect(button.getAttribute('type')).toBe('submit');
    expect(button.getAttribute('form')).toBe('email-form');
    expect(form.contains(button)).toBe(false);
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.queryByRole('status')).toBeNull();
    expect(document.activeElement).toBe(document.body);
  });

  it.each([
    ['vazio', '', 'Informe o e-mail.'],
    ['só espaços', '   ', 'Informe o e-mail.'],
    ['inválido', 'maria@', 'Informe um e-mail válido.'],
    [
      'igual ao atual com outra caixa',
      '  Maria.Silva@Exemplo.com ',
      'Informe um e-mail diferente do atual.',
    ],
  ])('%s mostra o erro, marca e foca o campo sem chamar a api', (_label, value, message) => {
    renderForm();

    type(value);
    submit();

    const input = getInput();
    expect(screen.getByText(message)).toBeDefined();
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(input.getAttribute('aria-describedby')).toBe('email-error');
    expect(document.activeElement).toBe(input);
    expect(updateEmailMock).not.toHaveBeenCalled();
  });

  it('enviar sem mudar o e-mail pede um diferente do atual', () => {
    renderForm();

    submit();

    expect(screen.getByText('Informe um e-mail diferente do atual.')).toBeDefined();
    expect(updateEmailMock).not.toHaveBeenCalled();
  });

  it('antes do primeiro envio não valida; depois, revalida ao digitar e ao sair', () => {
    renderForm();

    type('maria');
    fireEvent.blur(getInput());
    expect(screen.queryByText('Informe um e-mail válido.')).toBeNull();

    submit();
    expect(screen.getByText('Informe um e-mail válido.')).toBeDefined();

    type('nova@exemplo.com');
    expect(screen.queryByText('Informe um e-mail válido.')).toBeNull();
    expect(getInput().hasAttribute('aria-invalid')).toBe(false);

    type('');
    fireEvent.blur(getInput());
    expect(screen.getByText('Informe o e-mail.')).toBeDefined();
  });

  it('envia o e-mail aparado e, no sucesso, atualiza a sessão, o campo e mostra o Alert', async () => {
    updateEmailMock.mockResolvedValue(profile('nova@exemplo.com'));
    renderForm();

    type('  nova@exemplo.com  ');
    submit();

    expect(await screen.findByRole('status')).toBeDefined();
    expect(updateEmailMock).toHaveBeenCalledTimes(1);
    expect(updateEmailMock).toHaveBeenCalledWith({ email: 'nova@exemplo.com' });
    expect(screen.getByRole('status').textContent).toBe('E-mail atualizado com sucesso.');
    expect(getSessionEmail()).toBe('nova@exemplo.com');
    expect(getInput().value).toBe('nova@exemplo.com');
    expect(screen.queryByRole('alert')).toBeNull();
    expect(replaceMock).not.toHaveBeenCalled();
  });

  it('o Alert de sucesso some ao editar o campo, sem mostrar erro antes do novo envio', async () => {
    updateEmailMock.mockResolvedValue(profile('nova@exemplo.com'));
    renderForm();

    type('nova@exemplo.com');
    submit();
    await screen.findByRole('status');

    type('nova@exemplo.co');
    expect(screen.queryByRole('status')).toBeNull();
    expect(getInput().hasAttribute('aria-invalid')).toBe(false);
  });

  it('depois do sucesso, o "diferente do atual" compara com o e-mail novo', async () => {
    updateEmailMock.mockResolvedValue(profile('nova@exemplo.com'));
    renderForm();

    type('nova@exemplo.com');
    submit();
    await screen.findByRole('status');

    submit();
    expect(screen.queryByRole('status')).toBeNull();
    expect(screen.getByText('Informe um e-mail diferente do atual.')).toBeDefined();
    expect(updateEmailMock).toHaveBeenCalledTimes(1);
  });

  it('409 mostra o erro no campo com foco, mantém o valor e o erro some ao editar', async () => {
    updateEmailMock.mockRejectedValue(new ApiError(409, 'Conflito.'));
    renderForm();

    type('ocupado@exemplo.com');
    submit();

    expect(await screen.findByText('Este e-mail já está cadastrado.')).toBeDefined();
    const input = getInput();
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(document.activeElement).toBe(input);
    expect(input.value).toBe('ocupado@exemplo.com');
    expect(screen.queryByRole('alert')).toBeNull();
    expect(getSessionEmail()).toBe(EMAIL);

    type('outro@exemplo.com');
    expect(screen.queryByText('Este e-mail já está cadastrado.')).toBeNull();
    expect(input.hasAttribute('aria-invalid')).toBe(false);
  });

  it.each([
    ['400', new ApiError(400, 'Dados inválidos.'), 'Verifique os dados informados e tente novamente.'],
    [
      'falha de rede',
      new ApiError(0, 'Falha de rede.'),
      'Não foi possível atualizar o e-mail agora. Tente novamente em instantes.',
    ],
    [
      '500',
      new ApiError(500, 'Erro interno.'),
      'Não foi possível atualizar o e-mail agora. Tente novamente em instantes.',
    ],
  ])('%s mostra o Alert de erro, mantém o valor e o Alert some ao editar', async (_l, error, message) => {
    updateEmailMock.mockRejectedValue(error);
    renderForm();

    type('nova@exemplo.com');
    submit();

    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toBe(message);
    expect(getInput().value).toBe('nova@exemplo.com');
    expect(getInput().hasAttribute('aria-invalid')).toBe(false);
    expect(screen.getByRole('button', { name: 'Salvar e-mail' })).toBeDefined();

    type('nova@exemplo.co');
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('o Alert de erro some no próximo envio', async () => {
    updateEmailMock.mockRejectedValueOnce(new ApiError(0, 'Falha de rede.'));
    updateEmailMock.mockReturnValueOnce(new Promise(() => {}));
    renderForm();

    type('nova@exemplo.com');
    submit();
    await screen.findByRole('alert');

    submit();
    expect(screen.queryByRole('alert')).toBeNull();
    await waitFor(() => expect(updateEmailMock).toHaveBeenCalledTimes(2));
  });

  it('401 leva a /login, zera a sessão e não mostra Alert', async () => {
    updateEmailMock.mockRejectedValue(new ApiError(401, 'Sessão expirada.'));
    renderForm();

    type('nova@exemplo.com');
    submit();

    await waitFor(() => expect(replaceMock).toHaveBeenCalledWith('/login'));
    expect(refreshMock).toHaveBeenCalledTimes(1);
    expect(getSessionEmail()).toBe('');
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('carregando mostra "Salvando…" com aria-busy e ignora um novo envio', () => {
    updateEmailMock.mockReturnValue(new Promise(() => {}));
    renderForm();

    type('nova@exemplo.com');
    submit();

    const button = screen.getByRole('button', { name: 'Salvando…' });
    expect(button.getAttribute('aria-busy')).toBe('true');
    expect(getInput().disabled).toBe(false);

    fireEvent.submit(getInput().closest('form')!);
    expect(updateEmailMock).toHaveBeenCalledTimes(1);
  });
});
