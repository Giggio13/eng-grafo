import type { Metadata } from 'next';
import { AuthCard } from '../../../../components/auth/AuthCard';
import { AuthFooter } from '../../../../components/auth/AuthFooter';
import { RegisterForm } from '../../../../components/auth/RegisterForm';

export const metadata: Metadata = {
  title: 'Criar conta · Projeto Web',
};

export default function RegisterPage() {
  return (
    <AuthCard title="Criar conta" description="Preencha os dados abaixo para começar.">
      <RegisterForm />
      <AuthFooter text="Já tem uma conta?" linkLabel="Entrar" href="/login" />
    </AuthCard>
  );
}
