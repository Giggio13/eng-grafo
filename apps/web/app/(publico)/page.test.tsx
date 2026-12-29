import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import LandingPage from './page';

const HERO_TITLE = 'Um ponto de partida para a sua aplicação web';

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2031-06-15T12:00:00Z'));
});

afterEach(() => {
  vi.useRealTimers();
  cleanup();
});

describe('LandingPage', () => {
  it('tem os landmarks da referência, com hero e recursos dentro do <main>', () => {
    render(<LandingPage />);

    const banner = screen.getByRole('banner');
    const main = screen.getByRole('main');
    expect(within(banner).getByRole('navigation', { name: 'Conta' })).toBeDefined();
    expect(screen.getByRole('contentinfo')).toBeDefined();
    expect(within(main).getByRole('region', { name: HERO_TITLE })).toBeDefined();
    expect(within(main).getByRole('region', { name: 'O que já vem pronto' })).toBeDefined();
  });

  it('tem um h1, dois h2 (recursos e chamada final) e três h3', () => {
    render(<LandingPage />);

    expect(screen.getAllByRole('heading', { level: 1 }).map((h) => h.textContent)).toEqual([
      HERO_TITLE,
    ]);
    expect(screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)).toEqual([
      'O que já vem pronto',
      'Pronto para começar?',
    ]);
    expect(screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent)).toEqual([
      'Autenticação',
      'Área privada',
      'Painel de exemplo',
    ]);
  });

  it('mostra os textos do hero, dos recursos e dos cards', () => {
    render(<LandingPage />);

    expect(
      screen.getByText(
        'Autenticação, área privada e um painel de exemplo prontos para você adaptar ao seu próximo projeto.',
      ),
    ).toBeDefined();
    expect(screen.getByText('Uma base enxuta para você não começar do zero.')).toBeDefined();
    expect(screen.getByText('Registro, login e logout com sessão segura em cookie.')).toBeDefined();
    expect(
      screen.getByText('Rotas protegidas com barra superior, menu do usuário e página de perfil.'),
    ).toBeDefined();
    expect(
      screen.getByText(
        'Dashboard com métricas, gráfico, tabela e atividades usando dados fictícios.',
      ),
    ).toBeDefined();
  });

  it('liga o logo do header a / com o nome "Projeto Web"', () => {
    render(<LandingPage />);

    const logo = within(screen.getByRole('banner')).getByRole('link', { name: 'Projeto Web' });
    expect(logo.getAttribute('href')).toBe('/');
  });

  it('tem Entrar e Criar conta no header, nessa ordem', () => {
    render(<LandingPage />);

    const links = within(screen.getByRole('navigation', { name: 'Conta' })).getAllByRole('link');
    expect(links.map((link) => [link.textContent, link.getAttribute('href')])).toEqual([
      ['Entrar', '/login'],
      ['Criar conta', '/registro'],
    ]);
  });

  it('tem Criar conta e Entrar no hero, nessa ordem', () => {
    render(<LandingPage />);

    const hero = screen.getByRole('region', { name: HERO_TITLE });
    const links = within(hero).getAllByRole('link');
    expect(links.map((link) => [link.textContent, link.getAttribute('href')])).toEqual([
      ['Criar conta', '/registro'],
      ['Entrar', '/login'],
    ]);
  });

  it('não tem links nos cards de recursos', () => {
    render(<LandingPage />);

    const features = screen.getByRole('region', { name: 'O que já vem pronto' });
    expect(within(features).queryAllByRole('link')).toHaveLength(0);
  });

  it('mostra o rodapé com o ano corrente', () => {
    render(<LandingPage />);

    expect(
      within(screen.getByRole('contentinfo')).getByText(
        '© 2031 Projeto Web. Todos os direitos reservados.',
      ),
    ).toBeDefined();
  });

  it('o rodapé tem os links da conta e atalhos para cada recurso da página', () => {
    render(<LandingPage />);

    const footer = screen.getByRole('contentinfo');
    const links = (name: string) =>
      within(within(footer).getByRole('navigation', { name: `${name} (rodapé)` }))
        .getAllByRole('link')
        .map((link) => [link.textContent, link.getAttribute('href')]);
    expect(links('Conta')).toEqual([
      ['Criar conta', '/registro'],
      ['Entrar', '/login'],
    ]);
    const recursos = links('Recursos');
    expect(recursos.map(([texto]) => texto)).toEqual([
      'Autenticação',
      'Área privada',
      'Painel de exemplo',
    ]);
    // cada atalho aponta para um card que existe na página
    for (const [, href] of recursos) {
      expect(document.getElementById(String(href).split('#')[1])).not.toBeNull();
    }
  });

  it('a chamada final leva ao cadastro', () => {
    render(<LandingPage />);

    const cta = screen.getByRole('region', { name: 'Pronto para começar?' });
    expect(within(cta).getByRole('link', { name: 'Criar conta' }).getAttribute('href')).toBe(
      '/registro',
    );
  });
});
