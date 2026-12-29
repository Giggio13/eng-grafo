import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../../lib/api';
import { SessionProvider, useSession } from '../../lib/api/session-context';
import { PasswordForm } from './PasswordForm';

const { changePasswordMock, replaceMock, refreshMock } = vi.hoisted(() => ({
  changePasswordMock: vi.fn(),
  replaceMock: vi.fn(),
  refreshMock: vi.fn(),
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: replaceMock, refresh: refreshMock }),
}));

vi.mock('../../lib/api', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../lib/api')>()),
  changePassword: changePasswordMock,
}));

const EMAIL = 'maria.silva@exemplo.com';

type Field = 'currentPassword' | 'newPassword' | 'newPasswordConfirmation';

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
      <PasswordForm />
    </SessionProvider>,
  );
}

function getInput(field: Field) {
  return document.getElementById(field) as HTMLInputElement;
}

function type(field: Field, value: string) {
  fireEvent.change(getInput(field), { target: { value } });
}

function fill(current: string, next: string, confirmation = next) {
  type('currentPassword', current);
  type('newPassword', next);
  type('newPasswordConfirmation', confirmation);
}

function submit() {
  fireEvent.click(screen.getByRole('button', { name: 'Salvar senha' }));
}

describe('PasswordForm', () => {
  it('começa com os três campos vazios, a ajuda visível, sem Alert e sem foco', () => {
    renderForm();

    const form = getInput('currentPassword').closest('form')!;
    const section = screen.getByRole('region', { name: 'Senha' });
    const button = screen.getByRole('button', { name: 'Salvar senha' });

    expect(screen.getByLabelText('Senha atual')).toBe(getInput('currentPassword'));
    expect(screen.getByLabelText('Nova senha')).toBe(getInput('newPassword'));
    expect(screen.getByLabelText('Confirmar nova senha')).toBe(
      getInput('newPasswordConfirmation'),
    );
    for (const [field, autoComplete] of [
      ['currentPassword', 'current-password'],
      ['newPassword', 'new-password'],
      ['newPasswordConfirmation', 'new-password'],
    ] as const) {
      const input = getInput(field);
      expect(input.value).toBe('');
      expect(input.getAttribute('type')).toBe('password');
      expect(input.getAttribute('autocomplete')).toBe(autoComplete);
      expect(input.hasAttribute('aria-invalid')).toBe(false);
    }
    expect(screen.getByText('Use pelo menos 8 caracteres.').id).toBe('newPassword-help');
    expect(getInput('newPassword').getAttribute('aria-describedby')).toBe('newPassword-help');
    expect(form.id).toBe('password-form');
    expect(form.noValidate).toBe(true);
    expect(form.getAttribute('aria-labelledby')).toBe('password-card-title');
    expect(section.getAttribute('aria-labelledby')).toBe('password-card-title');
    expect(screen.getByRole('heading', { level: 2, name: 'Senha' }).id).toBe(
      'password-card-title',
    );
    expect(
      screen.getByText('Para trocar a senha, informe a senha atual e escolha uma nova.'),
    ).toBeDefined();
    expect(button.getAttribute('type')).toBe('submit');
    expect(button.getAttribute('form')).toBe('password-form');
    expect(form.contains(button)).toBe(false);
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.queryByRole('status')).toBeNull();
    expect(document.activeElement).toBe(document.body);
  });

  it('vazio mostra os três erros e foca a senha atual, sem chamar a api', () => {
    renderForm();

    submit();

    expect(screen.getByText('Informe a senha atual.')).toBeDefined();
    expect(screen.getByText('Informe a nova senha.')).toBeDefined();
    expect(screen.getByText('Confirme a nova senha.')).toBeDefined();
    expect(screen.queryByText('Use pelo menos 8 caracteres.')).toBeNull();
    for (const field of ['currentPassword', 'newPassword', 'newPasswordConfirmation'] as const) {
      expect(getInput(field).getAttribute('aria-invalid')).toBe('true');
      expect(getInput(field).getAttribute('aria-describedby')).toBe(`${field}-error`);
    }
    expect(document.activeElement).toBe(getInput('currentPassword'));
    expect(changePasswordMock).not.toHaveBeenCalled();
  });

  it.each<[string, string, string, string, Field, string]>([
    [
      'menos de 8 caracteres',
      'senha-atual',
      'curta',
      'curta',
      'newPassword',
      'A senha deve ter pelo menos 8 caracteres.',
    ],
    [
      'igual à atual',
      'mesma-senha',
      'mesma-senha',
      'mesma-senha',
      'newPassword',
      'A nova senha deve ser diferente da atual.',
    ],
    [
      'confirmação vazia',
      'senha-atual',
      'nova-senha-1',
      '',
      'newPasswordConfirmation',
      'Confirme a nova senha.',
    ],
    [
      'confirmação diferente',
      'senha-atual',
      'nova-senha-1',
      'nova-senha-2',
      'newPasswordConfirmation',
      'As senhas não coincidem.',
    ],
  ])(
    '%s mostra o erro, marca e foca o campo sem chamar a api',
    (_label, current, next, confirmation, field, message) => {
      renderForm();

      fill(current, next, confirmation);
      submit();

      expect(screen.getByText(message)).toBeDefined();
      expect(getInput(field).getAttribute('aria-invalid')).toBe('true');
      expect(document.activeElement).toBe(getInput(field));
      expect(getInput('currentPassword').hasAttribute('aria-invalid')).toBe(false);
      expect(changePasswordMock).not.toHaveBeenCalled();
    },
  );

  it('não apara as senhas', async () => {
    changePasswordMock.mockResolvedValue(undefined);
    renderForm();

    fill('senha-atual', '  nova  ', '  nova  ');
    submit();

    await screen.findByRole('status');

    // "  nova  " tem 8 caracteres e chega à api como foi digitada.
    expect(changePasswordMock).toHaveBeenCalledWith({
      currentPassword: 'senha-atual',
      newPassword: '  nova  ',
    });
  });

  it('antes do primeiro envio não valida; depois, revalida ao digitar e ao sair', () => {
    renderForm();

    type('newPassword', 'curta');
    fireEvent.blur(getInput('newPassword'));
    expect(screen.queryByText('A senha deve ter pelo menos 8 caracteres.')).toBeNull();

    submit();
    expect(screen.getByText('A senha deve ter pelo menos 8 caracteres.')).toBeDefined();

    type('newPassword', 'nova-senha-1');
    expect(screen.queryByText('A senha deve ter pelo menos 8 caracteres.')).toBeNull();
    expect(screen.getByText('Use pelo menos 8 caracteres.')).toBeDefined();

    type('currentPassword', 'senha-atual');
    expect(screen.queryByText('Informe a senha atual.')).toBeNull();

    type('currentPassword', '');
    fireEvent.blur(getInput('currentPassword'));
    expect(screen.getByText('Informe a senha atual.')).toBeDefined();
  });

  it('mudar a nova senha revalida a confirmação', () => {
    renderForm();

    fill('senha-atual', 'nova-senha-1', 'nova-senha-2');
    submit();
    expect(screen.getByText('As senhas não coincidem.')).toBeDefined();

    type('newPassword', 'nova-senha-2');
    expect(screen.queryByText('As senhas não coincidem.')).toBeNull();
    expect(getInput('newPasswordConfirmation').hasAttribute('aria-invalid')).toBe(false);

    type('newPassword', 'nova-senha-3');
    expect(screen.getByText('As senhas não coincidem.')).toBeDefined();
  });

  it('mudar a senha atual revalida o "diferente da atual" da nova senha', () => {
    renderForm();

    fill('mesma-senha', 'mesma-senha');
    submit();
    expect(screen.getByText('A nova senha deve ser diferente da atual.')).toBeDefined();

    type('currentPassword', 'senha-atual');
    expect(screen.queryByText('A nova senha deve ser diferente da atual.')).toBeNull();
  });

  it('envia só a senha atual e a nova e, no sucesso, limpa os campos e mostra o Alert', async () => {
    changePasswordMock.mockResolvedValue(undefined);
    renderForm();

    fill('senha-atual', 'nova-senha-1');
    submit();

    expect(await screen.findByRole('status')).toBeDefined();
    expect(changePasswordMock).toHaveBeenCalledTimes(1);
    expect(changePasswordMock).toHaveBeenCalledWith({
      currentPassword: 'senha-atual',
      newPassword: 'nova-senha-1',
    });
    expect(screen.getByRole('status').textContent).toBe('Senha alterada com sucesso.');
    for (const field of ['currentPassword', 'newPassword', 'newPasswordConfirmation'] as const) {
      expect(getInput(field).value).toBe('');
      expect(getInput(field).hasAttribute('aria-invalid')).toBe(false);
    }
    expect(screen.getByRole('button', { name: 'Salvar senha' })).toBeDefined();
    expect(screen.getByTestId('session-email').textContent).toBe(EMAIL);
    expect(replaceMock).not.toHaveBeenCalled();
  });

  it('o Alert de sucesso some ao editar qualquer campo, sem mostrar erro antes do novo envio', async () => {
    changePasswordMock.mockResolvedValue(undefined);
    renderForm();

    fill('senha-atual', 'nova-senha-1');
    submit();
    await screen.findByRole('status');

    type('newPasswordConfirmation', 'x');
    expect(screen.queryByRole('status')).toBeNull();
    expect(getInput('newPasswordConfirmation').hasAttribute('aria-invalid')).toBe(false);
  });

  it('403 mostra o erro em "Senha atual" com foco, mantém os valores e o erro some ao editar', async () => {
    changePasswordMock.mockRejectedValue(new ApiError(403, 'Senha atual incorreta.'));
    renderForm();

    fill('senha-errada', 'nova-senha-1');
    submit();

    expect(await screen.findByText('A senha atual está incorreta.')).toBeDefined();
    const input = getInput('currentPassword');
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(input.getAttribute('aria-describedby')).toBe('currentPassword-error');
    expect(document.activeElement).toBe(input);
    expect(input.value).toBe('senha-errada');
    expect(getInput('newPassword').value).toBe('nova-senha-1');
    expect(screen.queryByRole('alert')).toBeNull();
    expect(replaceMock).not.toHaveBeenCalled();

    type('currentPassword', 'senha-atual');
    expect(screen.queryByText('A senha atual está incorreta.')).toBeNull();
    expect(input.hasAttribute('aria-invalid')).toBe(false);
  });

  it.each([
    ['400', new ApiError(400, 'Dados inválidos.'), 'Verifique os dados informados e tente novamente.'],
    [
      'falha de rede',
      new ApiError(0, 'Falha de rede.'),
      'Não foi possível trocar a senha agora. Tente novamente em instantes.',
    ],
    [
      '500',
      new ApiError(500, 'Erro interno.'),
      'Não foi possível trocar a senha agora. Tente novamente em instantes.',
    ],
  ])('%s mostra o Alert de erro, mantém os valores e o Alert some ao editar', async (_l, error, message) => {
    changePasswordMock.mockRejectedValue(error);
    renderForm();

    fill('senha-atual', 'nova-senha-1');
    submit();

    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toBe(message);
    expect(getInput('currentPassword').value).toBe('senha-atual');
    expect(getInput('newPassword').value).toBe('nova-senha-1');
    expect(getInput('newPasswordConfirmation').value).toBe('nova-senha-1');
    expect(screen.getByRole('button', { name: 'Salvar senha' })).toBeDefined();

    type('newPassword', 'nova-senha-1x');
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('o Alert de erro some no próximo envio', async () => {
    changePasswordMock.mockRejectedValueOnce(new ApiError(0, 'Falha de rede.'));
    changePasswordMock.mockReturnValueOnce(new Promise(() => {}));
    renderForm();

    fill('senha-atual', 'nova-senha-1');
    submit();
    await screen.findByRole('alert');

    submit();
    expect(screen.queryByRole('alert')).toBeNull();
    await waitFor(() => expect(changePasswordMock).toHaveBeenCalledTimes(2));
  });

  it('401 leva a /login, zera a sessão e não mostra Alert', async () => {
    changePasswordMock.mockRejectedValue(new ApiError(401, 'Sessão expirada.'));
    renderForm();

    fill('senha-atual', 'nova-senha-1');
    submit();

    await waitFor(() => expect(replaceMock).toHaveBeenCalledWith('/login'));
    expect(refreshMock).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('session-email').textContent).toBe('');
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.queryByRole('status')).toBeNull();
    expect(screen.queryByText('A senha atual está incorreta.')).toBeNull();
  });

  it('carregando mostra "Salvando…" com aria-busy e ignora um novo envio', () => {
    changePasswordMock.mockReturnValue(new Promise(() => {}));
    renderForm();

    fill('senha-atual', 'nova-senha-1');
    submit();

    const button = screen.getByRole('button', { name: 'Salvando…' });
    expect(button.getAttribute('aria-busy')).toBe('true');

    fireEvent.submit(getInput('currentPassword').closest('form')!);
    expect(changePasswordMock).toHaveBeenCalledTimes(1);
  });
});
