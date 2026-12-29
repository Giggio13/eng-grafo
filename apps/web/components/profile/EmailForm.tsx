'use client';

import { updateEmailRequestSchema } from '@projeto-web/shared';
import { Alert, Button, Card, FormField } from '@projeto-web/ui';
import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { isApiError, updateEmail } from '../../lib/api';
import { useSession } from '../../lib/api/session-context';
import { useHandleSessionExpired } from '../../lib/auth/use-session-expired';
import { validate } from '../../lib/forms/validation';
import { useHydrated } from '../../lib/hooks/use-hydrated';
import styles from './ProfileForm.module.css';

const FORM_ID = 'email-form';

const TITLE_ID = 'email-card-title';

const INVALID_EMAIL_MESSAGE = 'Informe um e-mail válido.';

const SAME_EMAIL_MESSAGE = 'Informe um e-mail diferente do atual.';

const EMAIL_TAKEN_MESSAGE = 'Este e-mail já está cadastrado.';

const INVALID_DATA_MESSAGE = 'Verifique os dados informados e tente novamente.';

const GENERIC_EMAIL_ERROR_MESSAGE =
  'Não foi possível atualizar o e-mail agora. Tente novamente em instantes.';

const SUCCESS_MESSAGE = 'E-mail atualizado com sucesso.';

interface FormAlert {
  variant: 'success' | 'error';
  message: string;
}

type EmailValidation = { success: true; email: string } | { success: false; error: string };

/** Schema do shared (aparado, obrigatório, formato) + "diferente do atual", só do cliente. */
function validateEmail(value: string, currentEmail: string): EmailValidation {
  const result = validate(updateEmailRequestSchema, { email: value });
  if (!result.success) {
    return { success: false, error: result.errors.email ?? INVALID_EMAIL_MESSAGE };
  }
  if (result.data.email.toLowerCase() === currentEmail.trim().toLowerCase()) {
    return { success: false, error: SAME_EMAIL_MESSAGE };
  }
  return { success: true, email: result.data.email };
}

/** Card "E-mail" do perfil (design/telas/05-perfil.md, bloco 3). */
export function EmailForm() {
  const hydrated = useHydrated();
  const { user, setUser } = useSession();
  const handleSessionExpired = useHandleSessionExpired();
  const currentEmail = user?.email ?? '';
  const [value, setValue] = useState(currentEmail);
  const [error, setError] = useState<string | undefined>();
  // Antes do primeiro envio, o campo não mostra erro.
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [alert, setAlert] = useState<FormAlert | null>(null);
  // O Enter no campo ainda dispara `submit` com o botão desabilitado.
  const submittingRef = useRef(false);
  const inputRef = useRef<HTMLInputElement>(null);

  function revalidate(nextValue: string) {
    const result = validateEmail(nextValue, currentEmail);
    setError(result.success ? undefined : result.error);
  }

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const nextValue = event.target.value;
    setValue(nextValue);
    setAlert(null);
    // Sem envio anterior, só some o erro de campo da api (409).
    if (submitted) {
      revalidate(nextValue);
    } else {
      setError(undefined);
    }
  }

  function handleBlur() {
    if (submitted) {
      revalidate(value);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submittingRef.current) {
      return;
    }
    setSubmitted(true);
    setAlert(null);

    const result = validateEmail(value, currentEmail);
    if (!result.success) {
      setError(result.error);
      inputRef.current?.focus();
      return;
    }

    setError(undefined);
    submittingRef.current = true;
    setLoading(true);
    try {
      const { user: profile } = await updateEmail({ email: result.email });
      setUser({ id: profile.id, email: profile.email });
      setValue(profile.email);
      // Novo ciclo: editar o campo não mostra erro até o próximo envio.
      setSubmitted(false);
      setAlert({ variant: 'success', message: SUCCESS_MESSAGE });
    } catch (caught) {
      if (handleSessionExpired(caught)) {
        // O botão segue carregando até a navegação para /login.
        return;
      }
      if (isApiError(caught) && caught.status === 409) {
        setError(EMAIL_TAKEN_MESSAGE);
        inputRef.current?.focus();
      } else if (isApiError(caught) && caught.status === 400) {
        setAlert({ variant: 'error', message: INVALID_DATA_MESSAGE });
      } else {
        setAlert({ variant: 'error', message: GENERIC_EMAIL_ERROR_MESSAGE });
      }
    }
    submittingRef.current = false;
    setLoading(false);
  }

  return (
    <Card
      title="E-mail"
      titleId={TITLE_ID}
      description="É com este e-mail que você entra na sua conta."
      footer={
        // O rodapé do Card fica fora do <form>; o atributo `form` liga o botão a ele.
        <Button
          type="submit"
          disabled={!hydrated}
          form={FORM_ID}
          variant="primary"
          size="md"
          loading={loading}
          loadingLabel="Salvando…"
        >
          Salvar e-mail
        </Button>
      }
    >
      <form method="post" id={FORM_ID} noValidate aria-labelledby={TITLE_ID} onSubmit={handleSubmit}>
        {alert && (
          <Alert variant={alert.variant} className={styles.alert}>
            {alert.message}
          </Alert>
        )}
        <FormField
          ref={inputRef}
          id="email"
          name="email"
          label="E-mail"
          type="email"
          autoComplete="email"
          inputMode="email"
          placeholder="voce@exemplo.com"
          value={value}
          error={error}
          onChange={handleChange}
          onBlur={handleBlur}
        />
      </form>
    </Card>
  );
}
