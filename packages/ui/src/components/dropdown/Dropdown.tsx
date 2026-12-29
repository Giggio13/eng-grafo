'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
} from 'react';
import { classNames } from '../../utils/class-names';
import { buttonClassName } from '../button/Button';
import { Spinner } from '../spinner/Spinner';
import styles from './Dropdown.module.css';

interface DropdownContextValue {
  /** Fecha o menu; com `focusTrigger`, devolve o foco ao gatilho. */
  close: (options?: { focusTrigger?: boolean }) => void;
}

const DropdownContext = createContext<DropdownContextValue | null>(null);

function useDropdownContext(component: string): DropdownContextValue {
  const context = useContext(DropdownContext);
  if (!context) {
    throw new Error(`${component} precisa estar dentro de um Dropdown.`);
  }
  return context;
}

export interface DropdownProps {
  /** Conteúdo do gatilho (na top bar: Avatar `sm`). */
  trigger: ReactNode;
  /** Nome do gatilho quando ele não tem texto visível. */
  'aria-label'?: string;
  /** Itens, separadores e cabeçalho do menu. */
  children: ReactNode;
  /** Ação em andamento (ex.: "Saindo"): gatilho desabilitado, menu fechado e Spinner no lugar do "▾". */
  busy?: boolean;
  className?: string;
}

type FocusTarget = 'first' | 'last';

/** Itens focáveis do painel, na ordem do DOM (cabeçalho e separadores ficam de fora). */
function getMenuItems(panel: HTMLElement | null): HTMLElement[] {
  return panel ? Array.from(panel.querySelectorAll<HTMLElement>('[role="menuitem"]')) : [];
}

export function Dropdown({
  trigger,
  'aria-label': ariaLabel,
  children,
  busy = false,
  className,
}: DropdownProps) {
  const [open, setOpen] = useState(false);
  const [pendingFocus, setPendingFocus] = useState<FocusTarget | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const baseId = useId();
  const triggerId = `${baseId}-trigger`;
  const menuId = `${baseId}-menu`;

  const close = useCallback((options?: { focusTrigger?: boolean }) => {
    setOpen(false);
    setPendingFocus(null);
    if (options?.focusTrigger) {
      triggerRef.current?.focus();
    }
  }, []);

  // Ocupado, o gatilho fica desabilitado: o menu não pode continuar aberto.
  useEffect(() => {
    if (busy) {
      close();
    }
  }, [busy, close]);

  // Na renderização em que `busy` liga, o painel já some (o efeito acima zera `open` em seguida).
  const expanded = open && !busy;

  const openAndFocus = (target: FocusTarget) => {
    setOpen(true);
    setPendingFocus(target);
  };

  // O painel só fica visível depois da renderização; o foco no item vem em seguida.
  useEffect(() => {
    if (!open || pendingFocus === null) {
      return;
    }
    const items = getMenuItems(panelRef.current);
    const item = pendingFocus === 'first' ? items[0] : items[items.length - 1];
    item?.focus();
    setPendingFocus(null);
  }, [open, pendingFocus]);

  // Clique fora do componente fecha sem mover o foco.
  useEffect(() => {
    if (!open) {
      return;
    }
    const handlePointerDown = (event: Event) => {
      if (event.target instanceof Node && !rootRef.current?.contains(event.target)) {
        close();
      }
    };
    document.addEventListener('pointerdown', handlePointerDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
    };
  }, [open, close]);

  const toggle = () => {
    if (open) {
      close();
    } else {
      openAndFocus('first');
    }
  };

  const handleTriggerKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    switch (event.key) {
      case 'Enter':
      case ' ':
        // Tratado aqui (e não pelo clique nativo) para abrir e focar o primeiro item.
        event.preventDefault();
        toggle();
        break;
      case 'ArrowDown':
        event.preventDefault();
        openAndFocus('first');
        break;
      case 'ArrowUp':
        event.preventDefault();
        openAndFocus('last');
        break;
    }
  };

  const handlePanelKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const items = getMenuItems(panelRef.current);
    const current = items.indexOf(event.target as HTMLElement);

    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        items[(current + 1) % items.length]?.focus();
        break;
      case 'ArrowUp':
        event.preventDefault();
        items[current <= 0 ? items.length - 1 : current - 1]?.focus();
        break;
      case 'Home':
        event.preventDefault();
        items[0]?.focus();
        break;
      case 'End':
        event.preventDefault();
        items[items.length - 1]?.focus();
        break;
      case 'Escape':
        event.preventDefault();
        close({ focusTrigger: true });
        break;
      case 'Tab':
        // A partir do gatilho, o Tab nativo segue a ordem de foco da página.
        close({ focusTrigger: true });
        break;
      case ' ':
        // Espaço também executa links (o Enter já dispara o clique nativo).
        if (current !== -1) {
          event.preventDefault();
          items[current]?.click();
        }
        break;
    }
  };

  const context = useMemo<DropdownContextValue>(() => ({ close }), [close]);

  return (
    <DropdownContext.Provider value={context}>
      <div ref={rootRef} className={classNames(styles.dropdown, className)}>
        <button
          ref={triggerRef}
          id={triggerId}
          type="button"
          aria-haspopup="menu"
          aria-expanded={expanded}
          aria-controls={menuId}
          aria-label={ariaLabel}
          aria-busy={busy || undefined}
          disabled={busy}
          className={buttonClassName({ variant: 'ghost', size: 'md', className: styles.trigger })}
          onClick={toggle}
          onKeyDown={handleTriggerKeyDown}
        >
          {trigger}
          {busy ? (
            <Spinner size="sm" decorative />
          ) : (
            <span aria-hidden="true" className={styles.indicator}>
              ▾
            </span>
          )}
        </button>
        <div
          ref={panelRef}
          id={menuId}
          role="menu"
          aria-labelledby={triggerId}
          hidden={!expanded}
          className={styles.panel}
          onKeyDown={handlePanelKeyDown}
        >
          {children}
        </div>
      </div>
    </DropdownContext.Provider>
  );
}

export interface DropdownItemProps {
  /** Com `href`, o item é um link (`<a>`); sem, é uma ação (`<button>`). */
  href?: string;
  /** `danger` para ações destrutivas (ex.: "Sair"). */
  variant?: 'default' | 'danger';
  /** Item da rota atual: `aria-current="page"` e fundo suave primário. */
  current?: boolean;
  /**
   * Executado ao escolher o item, antes de o menu fechar. Recebe o evento de clique,
   * para a tela poder cancelar a navegação nativa do link (`preventDefault`) e usar o roteador.
   */
  onSelect?: (event: MouseEvent<HTMLElement>) => void;
  children: ReactNode;
  className?: string;
}

export function DropdownItem({
  href,
  variant = 'default',
  current = false,
  onSelect,
  children,
  className,
}: DropdownItemProps) {
  const { close } = useDropdownContext('DropdownItem');
  const itemClassName = classNames(
    styles.item,
    current && styles.current,
    variant === 'danger' && styles.danger,
    className,
  );
  const ariaCurrent = current ? 'page' : undefined;

  const select = (event: MouseEvent<HTMLElement>) => {
    onSelect?.(event);
    close({ focusTrigger: href === undefined });
  };

  if (href !== undefined) {
    return (
      <a
        href={href}
        role="menuitem"
        tabIndex={-1}
        aria-current={ariaCurrent}
        className={itemClassName} onClick={select}>
        {children}
      </a>
    );
  }

  return (
    <button
      type="button"
      role="menuitem"
      tabIndex={-1}
      aria-current={ariaCurrent}
      className={itemClassName}
      onClick={select}
    >
      {children}
    </button>
  );
}

export interface DropdownSeparatorProps {
  className?: string;
}

export function DropdownSeparator({ className }: DropdownSeparatorProps) {
  return <div role="separator" className={classNames(styles.separator, className)} />;
}

export interface DropdownHeaderProps {
  /** Conteúdo livre e não interativo (no menu do usuário: Avatar `md` e e-mail). */
  children: ReactNode;
  className?: string;
}

export function DropdownHeader({ children, className }: DropdownHeaderProps) {
  return (
    <div role="presentation" className={classNames(styles.header, className)}>
      {children}
    </div>
  );
}
