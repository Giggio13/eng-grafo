import { classNames } from '../../utils/class-names';
import { getInitials } from './get-initials';
import styles from './Avatar.module.css';

export type AvatarSize = 'sm' | 'md';

export interface AvatarProps {
  /** E-mail do usuário, de onde saem as iniciais. */
  email: string;
  size?: AvatarSize;
  className?: string;
}

/** Sempre decorativo: o e-mail aparece ao lado ou o elemento pai tem `aria-label`. */
export function Avatar({ email, size = 'md', className }: AvatarProps) {
  return (
    <span aria-hidden="true" className={classNames(styles.avatar, styles[size], className)}>
      {getInitials(email)}
    </span>
  );
}
