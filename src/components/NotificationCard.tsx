import type { MouseEvent } from 'react';
import { Link } from 'react-router-dom';
import type { UserNotification } from '@/hooks/useUserData';

interface NotificationCardProps {
  notification: UserNotification;
  onOpen: (notification: UserNotification) => void;
}

function formatDateTime(value: string) {
  return new Date(value).toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

export function NotificationCard({ notification, onOpen }: NotificationCardProps) {
  const target = notification.donation_id
    ? `/donations/${notification.donation_id}`
    : '/dashboard?tab=requests';

  const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
    if (notification.is_read) return;
    event.preventDefault();
    onOpen(notification);
  };

  return (
    <Link
      to={target}
      onClick={handleClick}
      className={`block rounded-2xl bg-white p-5 text-left shadow-soft ring-1 transition hover:ring-forest-200 ${
        notification.is_read ? 'ring-forest-100/60' : 'ring-mint-200'
      }`}
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="font-semibold text-charcoal-800">{notification.title}</p>
          {notification.message && (
            <p className="mt-1 whitespace-pre-wrap text-sm text-charcoal-600">{notification.message}</p>
          )}
          <p className="mt-3 text-xs capitalize text-charcoal-500">
            {notification.notification_type} · {formatDateTime(notification.created_at)}
          </p>
        </div>
        <span className={`badge shrink-0 ${notification.is_read ? 'bg-forest-50 text-forest-600' : 'bg-mint-100 text-mint-700'}`}>
          {notification.is_read ? 'Read' : 'Unread'}
        </span>
      </div>
    </Link>
  );
}
