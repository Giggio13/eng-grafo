import type { Metadata } from 'next';
import { AuthCard } from '../../../../components/auth/AuthCard';
import { AuthFooter } from '../../../../components/auth/AuthFooter';
import { LoginForm } from '../../../../components/auth/LoginForm';

export const metadata: Metadata = {
  title: 'Entrar · Projeto Web',
};

export default function LoginPage() {
  return (
    <AuthCard title="Entrar" description="Acesse sua conta para continuar.">
      <LoginForm />
      <AuthFooter text="Não tem uma conta?" linkLabel="Criar conta" href="/registro" />
    </AuthCard>
  );
}
