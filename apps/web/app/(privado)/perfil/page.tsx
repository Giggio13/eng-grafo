import type { Metadata } from 'next';
import { PageHeader } from '../../../components/private/PageHeader';
import { EmailForm } from '../../../components/profile/EmailForm';
import { PasswordForm } from '../../../components/profile/PasswordForm';
import styles from './page.module.css';

export const metadata: Metadata = {
  title: 'Perfil · Projeto Web',
};

/** Tela 05 (design/telas/05-perfil.md): o layout privado já confirmou a sessão. */
export default function ProfilePage() {
  return (
    <>
      <PageHeader title="Perfil" description="Gerencie o e-mail e a senha da sua conta." />
      <div className={styles.cards}>
        <EmailForm />
        <PasswordForm />
      </div>
    </>
  );
}
