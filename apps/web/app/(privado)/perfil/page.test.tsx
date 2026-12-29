import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SessionProvider } from '../../../lib/api/session-context';
import ProfilePage, { metadata } from './page';

const { updateEmailMock, changePasswordMock, replaceMock, refreshMock } = vi.hoisted(() => ({
  updateEmailMock: vi.fn(),
  changePasswordMock: vi.fn(),
  replaceMock: vi.fn(),
  refreshMock: vi.fn(),
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: replaceMock, refresh: refreshMock }),
}));

vi.mock('../../../lib/api', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../../lib/api')>()),
  updateEmail: updateEmailMock,
  changePassword: changePasswordMock,
}));

const EMAIL = 'maria.silva@exemplo.com';

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

function renderPage() {
  render(
    <SessionProvider initialUser={{ id: 'u1', email: EMAIL }}>
      <ProfilePage />
    </SessionProvider>,
  );
}

function emailSection() {
  return screen.getByRole('region', { name: 'E-mail' });
}

function passwordSection() {
  return screen.getByRole('region', { name: 'Senha' });
}

function type(id: string, value: string) {
  fireEvent.change(document.getElementById(id)!, { target: { value } });
}

function fillPassword() {
  type('currentPassword', 'senha-atual');
  type('newPassword', 'nova-senha-1');
  type('newPasswordConfirmation', 'nova-senha-1');
}

describe('ProfilePage', () => {
  it('define o título do documento', () => {
    expect(metadata.title).toBe('Perfil · Projeto Web');
  });

  it('tem o h1 "Perfil", a descrição e as duas seções com h2, nessa ordem', () => {
    renderPage();

    expect(screen.getAllByRole('heading', { level: 1 }).map((h) => h.textContent)).toEqual([
      'Perfil',
    ]);
    expect(screen.getByText('Gerencie o e-mail e a senha da sua conta.')).toBeDefined();
    expect(screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)).toEqual([
      'E-mail',
      'Senha',
    ]);
    expect(within(emailSection()).getByRole('heading', { level: 2 }).textContent).toBe('E-mail');
    expect(within(passwordSection()).getByRole('heading', { level: 2 }).textContent).toBe('Senha');
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.queryByRole('status')).toBeNull();
    expect(updateEmailMock).not.toHaveBeenCalled();
    expect(changePasswordMock).not.toHaveBeenCalled();
  });

  it('segue a ordem de foco do design, sem tabindex positivo', () => {
    renderPage();

    const focusable = Array.from(document.querySelectorAll<HTMLElement>('input, button'));
    expect(focusable.map((element) => element.id || element.textContent)).toEqual([
      'email',
      'Salvar e-mail',
      'currentPassword',
      'newPassword',
      'newPasswordConfirmation',
      'Salvar senha',
    ]);
    const positiveTabIndex = '[tabindex]:not([tabindex="0"]):not([tabindex="-1"])';
    expect(document.querySelector(positiveTabIndex)).toBeNull();
    expect(document.activeElement).toBe(document.body);
  });

  it('o Alert do e-mail continua visível ao enviar o formulário de senha', async () => {
    updateEmailMock.mockResolvedValue({
      user: {
        id: 'u1',
        email: 'nova@exemplo.com',
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-10-27T00:00:00.000Z',
      },
    });
    changePasswordMock.mockResolvedValue(undefined);
    renderPage();

    type('email', 'nova@exemplo.com');
    fireEvent.click(screen.getByRole('button', { name: 'Salvar e-mail' }));
    await within(emailSection()).findByRole('status');

    fillPassword();
    fireEvent.click(screen.getByRole('button', { name: 'Salvar senha' }));
    await within(passwordSection()).findByRole('status');

    expect(within(emailSection()).getByRole('status').textContent).toBe(
      'E-mail atualizado com sucesso.',
    );
    expect(within(passwordSection()).getByRole('status').textContent).toBe(
      'Senha alterada com sucesso.',
    );
  });

  it('os erros de validação de um formulário não aparecem no outro', () => {
    renderPage();

    fireEvent.click(screen.getByRole('button', { name: 'Salvar senha' }));

    expect(within(passwordSection()).getByText('Informe a senha atual.')).toBeDefined();
    expect(document.getElementById('email')!.hasAttribute('aria-invalid')).toBe(false);
  });

  it('enquanto um formulário carrega, o outro continua utilizável', async () => {
    updateEmailMock.mockReturnValue(new Promise(() => {}));
    changePasswordMock.mockResolvedValue(undefined);
    renderPage();

    type('email', 'nova@exemplo.com');
    fireEvent.click(screen.getByRole('button', { name: 'Salvar e-mail' }));
    expect(within(emailSection()).getByRole('button', { name: 'Salvando…' })).toBeDefined();

    const passwordButton = within(passwordSection()).getByRole('button', { name: 'Salvar senha' });
    expect(passwordButton.hasAttribute('disabled')).toBe(false);
    expect(passwordButton.hasAttribute('aria-busy')).toBe(false);

    fillPassword();
    fireEvent.click(passwordButton);
    await within(passwordSection()).findByRole('status');

    expect(changePasswordMock).toHaveBeenCalledTimes(1);
    expect(within(emailSection()).getByRole('button', { name: 'Salvando…' })).toBeDefined();
  });
});
