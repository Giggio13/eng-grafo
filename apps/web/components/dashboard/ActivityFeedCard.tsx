import { Avatar, Card } from '@projeto-web/ui';
import type { ReactNode } from 'react';
import { formatDateTime } from '../../lib/format';
import styles from './ActivityFeedCard.module.css';

export interface ActivityFeedItem {
  id: string;
  email: string;
  /** Texto que segue o e-mail, ex.: "criou uma conta.". */
  action: string;
  /** `AAAA-MM-DDTHH:mm`. */
  occurredAt: string;
}

export interface ActivityFeedCardProps {
  activities: readonly ActivityFeedItem[];
  title?: ReactNode;
  description?: ReactNode;
  /** Id do `<h2>`, que também nomeia a lista; deve ser único na página. */
  titleId?: string;
  emptyMessage?: ReactNode;
}

/** Card "Atividades recentes" (design/telas/06-dashboard.md, bloco 5). */
export function ActivityFeedCard({
  activities,
  title = 'Atividades recentes',
  description = 'Ações mais recentes dos usuários.',
  titleId = 'activity-card-title',
  emptyMessage = 'Nenhuma atividade recente.',
}: ActivityFeedCardProps) {
  return (
    <Card title={title} titleId={titleId} description={description}>
      {activities.length === 0 ? (
        <p className={`caption ${styles.empty}`}>{emptyMessage}</p>
      ) : (
        <ul aria-labelledby={titleId} className={styles.list}>
          {activities.map((activity) => (
            <li key={activity.id} className={styles.item}>
              <Avatar email={activity.email} size="md" />
              <div className={styles.text}>
                <p className={`body-sm ${styles.action}`}>
                  <span className={styles.email}>{activity.email}</span> {activity.action}
                </p>
                <time dateTime={activity.occurredAt} className={`caption ${styles.time}`}>
                  {formatDateTime(activity.occurredAt)}
                </time>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
