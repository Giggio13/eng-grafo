'use client';

import { registerRequestSchema, type RegisterRequest } from '@projeto-web/shared';
import { Alert, Button, FormField } from '@projeto-web/ui';
import { useRouter } from 'next/navigation';
import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { isApiError, register } from '../../lib/api';
import { validate, type FieldErrors } from '../../lib/forms/validation';
import { useHydrated } from '../../lib/hooks/use-hydrated';
import styles from './AuthForm.module.css';

type RegisterField = 'email' | 'password' | 'passwordConfirmation';

type RegisterValues = Record<RegisterField, string>;

/** Ordem visual dos campos, para o foco no primeiro inválido. */
const FIELDS: readonly RegisterField[] = ['email', 'password', 'passwordConfirmation'];

const INITIAL_VALUES: RegisterValues = { email: '', password: '', passwordConfirmation: '' };

const EMAIL_TAKEN_MESSAGE = 'Este e-mail já está cadastrado.';

const INVALID_DATA_MESSAGE = 'Verifique os dados informados e tente novamente.';

const GENERIC_REGISTER_ERROR_MESSAGE =
  'Não foi possível criar a conta agora. Tente novamente em instantes.';

type RegisterValidation =
  | { success: true; data: RegisterRequest }
  | { success: false; errors: FieldErrors<RegisterField> };

/** A confirmação é só do cliente: a api recebe apenas e-mail e senha. */
function passwordConfirmationError(values: RegisterValues): string | undefined {
  if (values.passwordConfirmation === '') {
    return 'Confirme a senha.';
  }
  return values.passwordConfirmation === values.password ? undefined : 'As senhas não coincidem.';
}

function validateRegister(values: RegisterValues): RegisterValidation {
  const result = validate(registerRequestSchema, {
    email: values.email,
    password: values.password,
  });
  const confirmationError = passwordConfirmationError(values);

  if (result.success && !confirmationError) {
    return { success: true, data: result.data };
  }
  const errors: FieldErrors<RegisterField> = result.success ? {} : { ...result.errors };
  if (confirmationError) {
    errors.passwordConfirmation = confirmationError;
  }
  return { success: false, errors };
}

export function RegisterForm() {
  const hydrated = useHydrated();
  const router = useRouter();
  const [values, setValues] = useState<RegisterValues>(INITIAL_VALUES);
  const [errors, setErrors] = useState<FieldErrors<RegisterField>>({});
  // Antes do primeiro envio, nenhum campo mostra erro.
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  // 409 da api: erro do campo E-mail até o e-mail ser editado.
  const [emailTaken, setEmailTaken] = useState(false);
  // O Enter num campo ainda dispara `submit` com o botão desabilitado.
  const submittingRef = useRef(false);
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const passwordConfirmationRef = useRef<HTMLInputElement>(null);
  const inputRefs = {
    email: emailRef,
    password: passwordRef,
    passwordConfirmation: passwordConfirmationRef,
  };

  function revalidateFields(fields: readonly RegisterField[], nextValues: RegisterValues) {
    const result = validateRegister(nextValues);
    setErrors((current) => {
      const next = { ...current };
      for (const field of fields) {
        next[field] = result.success ? undefined : result.errors[field];
      }
      return next;
    });
  }

  function handleChange(field: RegisterField) {
    return (event: ChangeEvent<HTMLInputElement>) => {
      const nextValues = { ...values, [field]: event.target.value };
      setValues(nextValues);
      setApiError(null);
      if (field === 'email') {
        setEmailTaken(false);
      }
      if (submitted) {
        // Mudar a senha também revalida a confirmação.
        revalidateFields(
          field === 'password' ? ['password', 'passwordConfirmation'] : [field],
          nextValues,
        );
      }
    };
  }

  function handleBlur(field: RegisterField) {
    return () => {
      if (submitted) {
        revalidateFields([field], values);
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
    setEmailTaken(false);

    const result = validateRegister(values);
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
      await register(result.data);
    } catch (error) {
      submittingRef.current = false;
      setLoading(false);
      if (isApiError(error) && error.status === 409) {
        setEmailTaken(true);
        emailRef.current?.focus();
      } else if (isApiError(error) && error.status === 400) {
        setApiError(INVALID_DATA_MESSAGE);
      } else {
        setApiError(GENERIC_REGISTER_ERROR_MESSAGE);
      }
      return;
    }

    // A api já abriu a sessão; o botão segue carregando até a navegação.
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
          error={errors.email ?? (emailTaken ? EMAIL_TAKEN_MESSAGE : undefined)}
          onChange={handleChange('email')}
          onBlur={handleBlur('email')}
        />
        <FormField
          ref={passwordRef}
          id="password"
          name="password"
          label="Senha"
          type="password"
          autoComplete="new-password"
          help="Use pelo menos 8 caracteres."
          value={values.password}
          error={errors.password}
          onChange={handleChange('password')}
          onBlur={handleBlur('password')}
        />
        <FormField
          ref={passwordConfirmationRef}
          id="passwordConfirmation"
          name="passwordConfirmation"
          label="Confirmar senha"
          type="password"
          autoComplete="new-password"
          value={values.passwordConfirmation}
          error={errors.passwordConfirmation}
          onChange={handleChange('passwordConfirmation')}
          onBlur={handleBlur('passwordConfirmation')}
        />
      </div>
      <Button
        type="submit"
        disabled={!hydrated}
        variant="primary"
        size="lg"
        block
        loading={loading}
        loadingLabel="Criando conta…"
        className={styles.submit}
      >
        Criar conta
      </Button>
    </form>
  );
}
