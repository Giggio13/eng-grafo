import { Card } from '@projeto-web/ui';
import type { ReactNode } from 'react';
import container from './Container.module.css';
import styles from './LandingFeatures.module.css';

/** Ícones de traço (24×24), decorativos: o título do card já diz o que é. */
const icon = (paths: ReactNode) => (
  <svg
    viewBox="0 0 24 24"
    width="22"
    height="22"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    focusable="false"
  >
    {paths}
  </svg>
);

const features = [
  {
    id: 'recurso-autenticacao',
    icon: icon(
      <>
        <rect x="4" y="11" width="16" height="10" rx="2" />
        <path d="M8 11V7a4 4 0 0 1 8 0v4" />
      </>,
    ),
    title: 'Autenticação',
    description: 'Registro, login e logout com sessão segura em cookie.',
  },
  {
    id: 'recurso-area-privada',
    icon: icon(<path d="M12 3l8 3v6c0 4.5-3.4 8.3-8 9-4.6-.7-8-4.5-8-9V6l8-3z" />),
    title: 'Área privada',
    description: 'Rotas protegidas com barra superior, menu do usuário e página de perfil.',
  },
  {
    id: 'recurso-painel',
    icon: icon(
      <>
        <path d="M4 20V10" />
        <path d="M10 20V4" />
        <path d="M16 20v-7" />
        <path d="M22 20H2" />
      </>,
    ),
    title: 'Painel de exemplo',
    description: 'Dashboard com métricas, gráfico, tabela e atividades usando dados fictícios.',
  },
];

export function LandingFeatures() {
  return (
    <section aria-labelledby="recursos-titulo" className={styles.features}>
      <div className={container.container}>
        <h2 id="recursos-titulo" className={`heading-2 ${styles.title}`}>
          O que já vem pronto
        </h2>
        <p className={`caption ${styles.description}`}>
          Uma base enxuta para você não começar do zero.
        </p>
        <div className={styles.grid}>
          {features.map((feature) => (
            <Card key={feature.title} variant="default" className={styles.card} id={feature.id}>
              <span className={styles.icon}>{feature.icon}</span>
              <h3 className={`heading-3 ${styles.cardTitle}`}>{feature.title}</h3>
              <p className={styles.cardDescription}>{feature.description}</p>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}
