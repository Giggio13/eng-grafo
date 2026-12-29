import { Spinner } from '@projeto-web/ui';
import styles from './loading.module.css';

/** Carregando página: dentro do `<main>` do layout, com a top bar já visível. */
export default function PrivateLoading() {
  return (
    <div className={styles.loading}>
      <Spinner size="md" />
    </div>
  );
}
