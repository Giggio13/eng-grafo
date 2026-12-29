'use client';

import { loginRequestSchema } from '@projeto-web/shared';
import { Alert, Button, FormField } from '@projeto-web/ui';
import { useRouter } from 'next/navigation';
import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { isApiError, login } from '../../lib/api';
import { validate, type FieldErrors } from '../../lib/forms/validation';
import { useHydrated } from '../../lib/hooks/use-hydrated';
import styles from './AuthForm.module.css';

type LoginField = 'email' | 'password';

type LoginValues = Record<LoginField, string>;

/** Ordem visual dos campos, para o foco no primeiro inválido. */
const FIELDS: readonly LoginField[] = ['email', 'password'];

const INITIAL_VALUES: LoginValues = { email: '', password: '' };

const INVALID_CREDENTIALS_MESSAGE = 'E-mail ou senha incorretos.';

const GENERIC_LOGIN_ERROR_MESSAGE = 'Não foi possível entrar agora. Tente novamente em instantes.';

/** Mensagem do Alert para cada erro da api (design/telas/02-login.md). */
function loginErrorMessage(error: unknown): string {
  return isApiError(error) && error.status === 401
    ? INVALID_CREDENTIALS_MESSAGE
    : GENERIC_LOGIN_ERROR_MESSAGE;
}

export function LoginForm() {
  const hydrated = useHydrated();
  const router = useRouter();
  const [values, setValues] = useState<LoginValues>(INITIAL_VALUES);
  const [errors, setErrors] = useState<FieldErrors<LoginField>>({});
  // Antes do primeiro envio, nenhum campo mostra erro.
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  // O Enter num campo ainda dispara `submit` com o botão desabilitado.
  const submittingRef = useRef(false);
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const inputRefs = { email: emailRef, password: passwordRef };

  function revalidateField(field: LoginField, nextValues: LoginValues) {
    const result = validate(loginRequestSchema, nextValues);
    const message = result.success ? undefined : result.errors[field];
    setErrors((current) => ({ ...current, [field]: message }));
  }

  function handleChange(field: LoginField) {
    return (event: ChangeEvent<HTMLInputElement>) => {
      const nextValues = { ...values, [field]: event.target.value };
      setValues(nextValues);
      setApiError(null);
      if (submitted) {
        revalidateField(field, nextValues);
      }
    };
  }

  function handleBlur(field: LoginField) {
    return () => {
      if (submitted) {
        revalidateField(field, values);
      }
    };
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submittingRef.current) {
      return;
    }
    setSubmitted(true);
    setApiError(null);

    const result = validate(loginRequestSchema, values);
    if (!result.success) {
      setErrors(result.errors);
      const firstInvalid = FIELDS.find((field) => result.errors[field]);
      if (firstInvalid) {
        inputRefs[firstInvalid].current?.focus();
      }
      return;
    }

    setErrors({});
    submittingRef.current = true;
    setLoading(true);
    try {
      await login(result.data);
    } catch (error) {
      submittingRef.current = false;
      setLoading(false);
      setApiError(loginErrorMessage(error));
      return;
    }

    // O botão segue carregando até a navegação; o refresh relê o cookie novo.
    router.replace('/dashboard');
    router.refresh();
  }

  return (
    <form method="post" noValidate onSubmit={handleSubmit}>
      {apiError && (
        <Alert variant="error" className={styles.alert}>
          {apiError}
        </Alert>
      )}
      <div className={styles.fields}>
        <FormField
          ref={emailRef}
          id="email"
          name="email"
          label="E-mail"
          type="email"
          autoComplete="email"
          inputMode="email"
          placeholder="voce@exemplo.com"
          value={values.email}
          error={errors.email}
          onChange={handleChange('email')}
          onBlur={handleBlur('email')}
        />
        <FormField
          ref={passwordRef}
          id="password"
          name="password"
          label="Senha"
          type="password"
          autoComplete="current-password"
          value={values.password}
          error={errors.password}
          onChange={handleChange('password')}
          onBlur={handleBlur('password')}
        />
      </div>
      <Button
        type="submit"
        disabled={!hydrated}
        variant="primary"
        size="lg"
        block
        loading={loading}
        loadingLabel="Entrando…"
        className={styles.submit}
      >
        Entrar
      </Button>
    </form>
  );
}
