import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import '@projeto-web/ui/styles.css';

export const metadata: Metadata = {
  title: 'Projeto Web',
  description: 'Boilerplate web com autenticação.',
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
