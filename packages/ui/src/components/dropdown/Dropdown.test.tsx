import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Dropdown, DropdownHeader, DropdownItem, DropdownSeparator } from './Dropdown';

afterEach(() => {
  cleanup();
});

function renderMenu(onLogout = vi.fn()) {
  render(
    <div>
      <button type="button">Antes</button>
      <Dropdown trigger="Conta" aria-label="Menu do usuário">
        <DropdownHeader>ana@exemplo.com</DropdownHeader>
        <DropdownSeparator />
        <DropdownItem href="/dashboard">Dashboard</DropdownItem>
        <DropdownItem href="/perfil">Perfil</DropdownItem>
        <DropdownSeparator />
        <DropdownItem variant="danger" onSelect={onLogout}>
          Sair
        </DropdownItem>
      </Dropdown>
      <button type="button">Fora</button>
    </div>,
  );

  const trigger = screen.getByRole('button', { name: 'Menu do usuário' });
  const menu = document.getElementById(trigger.getAttribute('aria-controls') ?? '') as HTMLElement;
  const items = () => Array.from(menu.querySelectorAll<HTMLElement>('[role="menuitem"]'));
  return { trigger, menu, items, onLogout };
}

describe('Dropdown', () => {
  it('gatilho e painel têm os atributos ARIA da referência', () => {
    const { trigger, menu, items } = renderMenu();

    expect(trigger.getAttribute('aria-haspopup')).toBe('menu');
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(trigger.querySelector('[aria-hidden="true"]')?.textContent).toBe('▾');
    expect(menu.getAttribute('role')).toBe('menu');
    expect(menu.getAttribute('aria-labelledby')).toBe(trigger.id);
    expect(menu.hidden).toBe(true);

    expect(items()).toHaveLength(3);
    for (const item of items()) {
      expect(item.getAttribute('tabindex')).toBe('-1');
    }
    expect(items()[0]?.tagName).toBe('A');
    expect(items()[0]?.getAttribute('href')).toBe('/dashboard');
    expect(items()[2]?.tagName).toBe('BUTTON');
    expect(items()[2]?.classList.contains('danger')).toBe(true);
    expect(menu.querySelectorAll('[role="separator"]')).toHaveLength(2);
    expect(menu.querySelector('[role="presentation"]')?.textContent).toBe('ana@exemplo.com');
  });

  it('clique abre e foca o primeiro item; clique com o menu aberto fecha', () => {
    const { trigger, menu, items } = renderMenu();

    fireEvent.click(trigger);
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    expect(menu.hidden).toBe(false);
    expect(document.activeElement).toBe(items()[0]);

    fireEvent.click(trigger);
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(menu.hidden).toBe(true);
  });

  it.each(['Enter', ' ', 'ArrowDown'])('%j no gatilho abre e foca o primeiro item', (key) => {
    const { trigger, items } = renderMenu();

    fireEvent.keyDown(trigger, { key });
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    expect(document.activeElement).toBe(items()[0]);
  });

  it('ArrowUp no gatilho abre e foca o último item', () => {
    const { trigger, items } = renderMenu();

    fireEvent.keyDown(trigger, { key: 'ArrowUp' });
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    expect(document.activeElement).toBe(items()[2]);
  });

  it('setas navegam com volta, Home e End vão às pontas e pulam cabeçalho e separadores', () => {
    const { trigger, items } = renderMenu();
    const [dashboard, perfil, sair] = items();

    fireEvent.keyDown(trigger, { key: 'ArrowDown' });
    expect(document.activeElement).toBe(dashboard);

    fireEvent.keyDown(document.activeElement as HTMLElement, { key: 'ArrowDown' });
    expect(document.activeElement).toBe(perfil);
    fireEvent.keyDown(document.activeElement as HTMLElement, { key: 'ArrowDown' });
    expect(document.activeElement).toBe(sair);
    fireEvent.keyDown(document.activeElement as HTMLElement, { key: 'ArrowDown' });
    expect(document.activeElement).toBe(dashboard);
    fireEvent.keyDown(document.activeElement as HTMLElement, { key: 'ArrowUp' });
    expect(document.activeElement).toBe(sair);

    fireEvent.keyDown(document.activeElement as HTMLElement, { key: 'Home' });
    expect(document.activeElement).toBe(dashboard);
    fireEvent.keyDown(document.activeElement as HTMLElement, { key: 'End' });
    expect(document.activeElement).toBe(sair);
  });

  it('Esc fecha e devolve o foco ao gatilho', () => {
    const { trigger, menu } = renderMenu();

    fireEvent.keyDown(trigger, { key: 'ArrowDown' });
    fireEvent.keyDown(document.activeElement as HTMLElement, { key: 'Escape' });

    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(menu.hidden).toBe(true);
    expect(document.activeElement).toBe(trigger);
  });

  it('Tab fecha o menu sem impedir a navegação nativa', () => {
    const { trigger, menu } = renderMenu();

    fireEvent.keyDown(trigger, { key: 'ArrowDown' });
    const notCanceled = fireEvent.keyDown(document.activeElement as HTMLElement, { key: 'Tab' });

    expect(notCanceled).toBe(true);
    expect(menu.hidden).toBe(true);
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
  });

  it('clique fora do painel fecha sem mover o foco', () => {
    const { trigger, menu, items } = renderMenu();

    fireEvent.click(trigger);
    const focused = items()[0];
    expect(document.activeElement).toBe(focused);

    // Clique dentro do painel não fecha.
    fireEvent.pointerDown(menu);
    expect(menu.hidden).toBe(false);

    fireEvent.pointerDown(screen.getByRole('button', { name: 'Fora' }));
    expect(menu.hidden).toBe(true);
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).not.toBe(trigger);
  });

  it('item de ação executa onSelect, fecha e devolve o foco ao gatilho', () => {
    const { trigger, menu, items, onLogout } = renderMenu();

    fireEvent.click(trigger);
    fireEvent.click(items()[2] as HTMLElement);

    expect(onLogout).toHaveBeenCalledTimes(1);
    expect(menu.hidden).toBe(true);
    expect(document.activeElement).toBe(trigger);
  });

  it('Espaço no item executa a ação e fecha', () => {
    const { trigger, menu, items, onLogout } = renderMenu();

    fireEvent.keyDown(trigger, { key: 'ArrowUp' });
    act(() => {
      fireEvent.keyDown(items()[2] as HTMLElement, { key: ' ' });
    });

    expect(onLogout).toHaveBeenCalledTimes(1);
    expect(menu.hidden).toBe(true);
  });

  it('item fora de um Dropdown lança erro', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);

    expect(() => render(<DropdownItem>Solto</DropdownItem>)).toThrow('DropdownItem precisa estar dentro de um Dropdown.');
    error.mockRestore();
  });
});

describe('Dropdown ocupado (busy)', () => {
  function renderBusyMenu(busy: boolean) {
    return (
      <Dropdown trigger="Conta" aria-label="Menu do usuário" busy={busy}>
        <DropdownItem href="/perfil">Perfil</DropdownItem>
        <DropdownItem variant="danger">Sair</DropdownItem>
      </Dropdown>
    );
  }

  it('sem busy, o gatilho fica habilitado e mostra o "▾"', () => {
    render(renderBusyMenu(false));
    const trigger = screen.getByRole('button', { name: 'Menu do usuário' });

    expect(trigger.hasAttribute('disabled')).toBe(false);
    expect(trigger.hasAttribute('aria-busy')).toBe(false);
    expect(trigger.textContent).toContain('▾');
  });

  it('com busy, desabilita o gatilho, marca aria-busy, fecha o menu e troca o "▾" pelo Spinner', () => {
    const { rerender } = render(renderBusyMenu(false));
    const trigger = screen.getByRole('button', { name: 'Menu do usuário' });
    const menu = document.getElementById(trigger.getAttribute('aria-controls') ?? '') as HTMLElement;

    fireEvent.click(trigger);
    expect(menu.hidden).toBe(false);

    rerender(renderBusyMenu(true));

    expect(trigger.hasAttribute('disabled')).toBe(true);
    expect(trigger.getAttribute('aria-busy')).toBe('true');
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(menu.hidden).toBe(true);
    expect(trigger.textContent).not.toContain('▾');
    // Spinner decorativo: fora da árvore de acessibilidade e sem role="status" próprio.
    expect(trigger.querySelector('[role="status"]')).toBeNull();
    expect(trigger.querySelectorAll('[aria-hidden="true"]')).toHaveLength(1);

    fireEvent.click(trigger);
    expect(menu.hidden).toBe(true);
  });

  it('ao sair de busy, o gatilho volta ao normal com o menu fechado', () => {
    const { rerender } = render(renderBusyMenu(false));
    const trigger = screen.getByRole('button', { name: 'Menu do usuário' });
    const menu = document.getElementById(trigger.getAttribute('aria-controls') ?? '') as HTMLElement;

    fireEvent.click(trigger);
    rerender(renderBusyMenu(true));
    rerender(renderBusyMenu(false));

    expect(trigger.hasAttribute('disabled')).toBe(false);
    expect(trigger.hasAttribute('aria-busy')).toBe(false);
    expect(trigger.textContent).toContain('▾');
    expect(menu.hidden).toBe(true);

    fireEvent.click(trigger);
    expect(menu.hidden).toBe(false);
  });
});

describe('DropdownItem', () => {
  it('current marca aria-current="page" e aplica o estilo do item atual', () => {
    render(
      <Dropdown trigger="Conta" aria-label="Menu do usuário">
        <DropdownItem href="/dashboard">Dashboard</DropdownItem>
        <DropdownItem href="/perfil" current>
          Perfil
        </DropdownItem>
      </Dropdown>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Menu do usuário' }));

    const dashboard = screen.getByRole('menuitem', { name: 'Dashboard' });
    const perfil = screen.getByRole('menuitem', { name: 'Perfil' });

    expect(perfil.getAttribute('aria-current')).toBe('page');
    expect(perfil.classList.contains('current')).toBe(true);
    expect(dashboard.hasAttribute('aria-current')).toBe(false);
    expect(dashboard.classList.contains('current')).toBe(false);
  });

  it('onSelect recebe o evento de clique e pode cancelar a navegação do link', () => {
    const onSelect = vi.fn((event: { preventDefault: () => void }) => {
      event.preventDefault();
    });
    render(
      <Dropdown trigger="Conta" aria-label="Menu do usuário">
        <DropdownItem href="/perfil" onSelect={onSelect}>
          Perfil
        </DropdownItem>
      </Dropdown>,
    );
    const trigger = screen.getByRole('button', { name: 'Menu do usuário' });
    fireEvent.click(trigger);

    const notCanceled = fireEvent.click(screen.getByRole('menuitem', { name: 'Perfil' }));

    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(onSelect.mock.calls[0]?.[0]).toHaveProperty('type', 'click');
    expect(notCanceled).toBe(false);
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
  });
});
