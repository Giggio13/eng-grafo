'use client';

import { changePasswordRequestSchema, type ChangePasswordRequest } from '@projeto-web/shared';
import { Alert, Button, Card, FormField } from '@projeto-web/ui';
import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { changePassword, isApiError } from '../../lib/api';
import { useHandleSessionExpired } from '../../lib/auth/use-session-expired';
import { validate, type FieldErrors } from '../../lib/forms/validation';
import { useHydrated } from '../../lib/hooks/use-hydrated';
import styles from './ProfileForm.module.css';

const FORM_ID = 'password-form';

const TITLE_ID = 'password-card-title';

type PasswordField = 'currentPassword' | 'newPassword' | 'newPasswordConfirmation';

type PasswordValues = Record<PasswordField, string>;

/** Ordem visual dos campos, para o foco no primeiro inválido. */
const FIELDS: readonly PasswordField[] = [
  'currentPassword',
  'newPassword',
  'newPasswordConfirmation',
];

const INITIAL_VALUES: PasswordValues = {
  currentPassword: '',
  newPassword: '',
  newPasswordConfirmation: '',
};

const WRONG_PASSWORD_MESSAGE = 'A senha atual está incorreta.';

const INVALID_DATA_MESSAGE = 'Verifique os dados informados e tente novamente.';

const GENERIC_PASSWORD_ERROR_MESSAGE =
  'Não foi possível trocar a senha agora. Tente novamente em instantes.';

const SUCCESS_MESSAGE = 'Senha alterada com sucesso.';

interface FormAlert {
  variant: 'success' | 'error';
  message: string;
}

type PasswordValidation =
  | { success: true; data: ChangePasswordRequest }
  | { success: false; errors: FieldErrors<PasswordField> };

/** A confirmação é só do cliente: a api recebe apenas a senha atual e a nova. */
function confirmationError(values: PasswordValues): string | undefined {
  if (values.newPasswordConfirmation === '') {
    return 'Confirme a nova senha.';
  }
  return values.newPasswordConfirmation === values.newPassword
    ? undefined
    : 'As senhas não coincidem.';
}

function validatePassword(values: PasswordValues): PasswordValidation {
  const result = validate(changePasswordRequestSchema, {
    currentPassword: values.currentPassword,
    newPassword: values.newPassword,
  });
  const confirmation = confirmationError(values);

  if (result.success && !confirmation) {
    return { success: true, data: result.data };
  }
  const errors: FieldErrors<PasswordField> = result.success ? {} : { ...result.errors };
  if (confirmation) {
    errors.newPasswordConfirmation = confirmation;
  }
  return { success: false, errors };
}

/** Campos revalidados ao editar cada campo, depois do primeiro envio. */
const REVALIDATED_ON_CHANGE: Record<PasswordField, readonly PasswordField[]> = {
  // "Nova ≠ atual" fica no campo da nova senha.
  currentPassword: ['currentPassword', 'newPassword'],
  newPassword: ['newPassword', 'newPasswordConfirmation'],
  newPasswordConfirmation: ['newPasswordConfirmation'],
};

/** Card "Senha" do perfil (design/telas/05-perfil.md, bloco 4). */
export function PasswordForm() {
  const hydrated = useHydrated();
  const handleSessionExpired = useHandleSessionExpired();
  const [values, setValues] = useState<PasswordValues>(INITIAL_VALUES);
  const [errors, setErrors] = useState<FieldErrors<PasswordField>>({});
  // Antes do primeiro envio, nenhum campo mostra erro.
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [alert, setAlert] = useState<FormAlert | null>(null);
  // 403 da api: erro do campo "Senha atual" até ele ser editado.
  const [wrongPassword, setWrongPassword] = useState(false);
  // O Enter num campo ainda dispara `submit` com o botão desabilitado.
  const submittingRef = useRef(false);
  const currentPasswordRef = useRef<HTMLInputElement>(null);
  const newPasswordRef = useRef<HTMLInputElement>(null);
  const newPasswordConfirmationRef = useRef<HTMLInputElement>(null);
  const inputRefs = {
    currentPassword: currentPasswordRef,
    newPassword: newPasswordRef,
    newPasswordConfirmation: newPasswordConfirmationRef,
  };

  function revalidateFields(fields: readonly PasswordField[], nextValues: PasswordValues) {
    const result = validatePassword(nextValues);
    setErrors((current) => {
      const next = { ...current };
      for (const field of fields) {
        next[field] = result.success ? undefined : result.errors[field];
      }
      return next;
    });
  }

  function handleChange(field: PasswordField) {
    return (event: ChangeEvent<HTMLInputElement>) => {
      const nextValues = { ...values, [field]: event.target.value };
      setValues(nextValues);
      setAlert(null);
      if (field === 'currentPassword') {
        setWrongPassword(false);
      }
      if (submitted) {
        revalidateFields(REVALIDATED_ON_CHANGE[field], nextValues);
      }
    };
  }

  function handleBlur(field: PasswordField) {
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
    setAlert(null);
    setWrongPassword(false);

    const result = validatePassword(values);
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
      await changePassword(result.data);
      // Novo ciclo: campos limpos e sem erro até o próximo envio.
      setValues(INITIAL_VALUES);
      setSubmitted(false);
      setAlert({ variant: 'success', message: SUCCESS_MESSAGE });
    } catch (caught) {
      if (handleSessionExpired(caught)) {
        // O botão segue carregando até a navegação para /login.
        return;
      }
      if (isApiError(caught) && caught.status === 403) {
        setWrongPassword(true);
        currentPasswordRef.current?.focus();
      } else if (isApiError(caught) && caught.status === 400) {
        setAlert({ variant: 'error', message: INVALID_DATA_MESSAGE });
      } else {
        setAlert({ variant: 'error', message: GENERIC_PASSWORD_ERROR_MESSAGE });
      }
    }
    submittingRef.current = false;
    setLoading(false);
  }

  return (
    <Card
      title="Senha"
      titleId={TITLE_ID}
      description="Para trocar a senha, informe a senha atual e escolha uma nova."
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
          Salvar senha
        </Button>
      }
    >
      <form method="post" id={FORM_ID} noValidate aria-labelledby={TITLE_ID} onSubmit={handleSubmit}>
        {alert && (
          <Alert variant={alert.variant} className={styles.alert}>
            {alert.message}
          </Alert>
        )}
        <div className={styles.fields}>
          <FormField
            ref={currentPasswordRef}
            id="currentPassword"
            name="currentPassword"
            label="Senha atual"
            type="password"
            autoComplete="current-password"
            value={values.currentPassword}
            error={errors.currentPassword ?? (wrongPassword ? WRONG_PASSWORD_MESSAGE : undefined)}
            onChange={handleChange('currentPassword')}
            onBlur={handleBlur('currentPassword')}
          />
          <FormField
            ref={newPasswordRef}
            id="newPassword"
            name="newPassword"
            label="Nova senha"
            type="password"
            autoComplete="new-password"
            help="Use pelo menos 8 caracteres."
            value={values.newPassword}
            error={errors.newPassword}
            onChange={handleChange('newPassword')}
            onBlur={handleBlur('newPassword')}
          />
          <FormField
            ref={newPasswordConfirmationRef}
            id="newPasswordConfirmation"
            name="newPasswordConfirmation"
            label="Confirmar nova senha"
            type="password"
            autoComplete="new-password"
            value={values.newPasswordConfirmation}
            error={errors.newPasswordConfirmation}
            onChange={handleChange('newPasswordConfirmation')}
            onBlur={handleBlur('newPasswordConfirmation')}
          />
        </div>
      </form>
    </Card>
  );
}
