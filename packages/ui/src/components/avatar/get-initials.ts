/**
 * Iniciais do usuário a partir do e-mail (componentes.md, "Regra das iniciais").
 */
export function getInitials(email: string): string {
  const atIndex = email.indexOf('@');
  const localPart = atIndex === -1 ? email : email.slice(0, atIndex);
  const parts = localPart.split(/[._+-]/).filter((part) => part.length > 0);

  let initials = '';
  if (parts.length >= 2) {
    initials = firstChars(parts[0], 1) + firstChars(parts[1], 1);
  } else if (parts.length === 1) {
    initials = firstChars(parts[0], 2);
  }

  const cleaned = initials.replace(/[^\p{L}\p{N}]/gu, '').toUpperCase();
  return cleaned || '?';
}

/** Primeiros caracteres por ponto de código (não quebra caracteres fora do BMP). */
function firstChars(text: string | undefined, count: number): string {
  return Array.from(text ?? '')
    .slice(0, count)
    .join('');
}
