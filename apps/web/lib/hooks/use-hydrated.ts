'use client';

import { useSyncExternalStore } from 'react';

const subscribe = () => () => {};

/**
 * `false` no HTML do servidor e até o React assumir a página; `true` depois da
 * hidratação. Os formulários usam isso para não aceitar envio antes de o
 * `onSubmit` existir: sem ele, o navegador faria o envio nativo, recarregando a
 * página sem chamar a api.
 */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
}
