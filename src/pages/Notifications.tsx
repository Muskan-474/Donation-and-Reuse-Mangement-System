import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Bell, CheckCheck } from 'lucide-react';
import { PageHeader, EmptyState } from '@/components/Layout';
import { NotificationCard } from '@/components/NotificationCard';
import { useAuth } from '@/context/AuthContext';
import { useNotifications } from '@/hooks/useUserData';
import { isSupabaseConfigured } from '@/lib/supabase';

function ErrorNotice({ message }: { message: string }) {
  return <p role="alert" className="rounded-xl bg-error-50 px-4 py-3 text-sm text-error-700">{message}</p>;
}

export function Notifications() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const {
    notifications,
    loading,
    error,
    unreadCount,
    markAsRead,
    markAllRead,
  } = useNotifications();
  const [actionError, setActionError] = useState<string | null>(null);
  const [markingAllRead, setMarkingAllRead] = useState(false);

  const handleMarkAllRead = async () => {
    setActionError(null);
    setMarkingAllRead(true);
    const result = await markAllRead();
    setMarkingAllRead(false);
    if (result.error) setActionError(result.error);
  };

  const handleOpenNotification = async (
    notificationId: string,
    isRead: boolean,
    donationId: string | null,
  ) => {
    setActionError(null);
    if (!isRead) {
      const result = await markAsRead(notificationId);
      if (result.error) {
        setActionError(result.error);
        return;
      }
    }
    navigate(donationId ? `/donations/${donationId}` : '/dashboard?tab=requests');
  };

  return (
    <div>
      <PageHeader
        eyebrow="Notifications"
        title="Your notifications"
        subtitle="Updates about your donations, requests and community activity."
      >
        {isSupabaseConfigured && user && unreadCount > 0 && (
          <button
            type="button"
            disabled={markingAllRead}
            onClick={handleMarkAllRead}
            className="btn-ghost text-xs disabled:cursor-not-allowed disabled:opacity-60"
          >
            <CheckCheck className="h-4 w-4" />
            {markingAllRead ? 'Marking as read...' : 'Mark all as read'}
          </button>
        )}
      </PageHeader>

      <div className="mx-auto max-w-3xl space-y-4 px-4 py-12 sm:px-6 lg:px-8">
        {!isSupabaseConfigured ? (
          <EmptyState
            title="Notifications appear here"
            message="Connect the Supabase backend to see updates about your donations and requests."
          />
        ) : !user ? (
          <EmptyState
            title="Sign in to see your notifications"
            message="Request updates and community messages are only visible when you're signed in."
            action={<Link to="/login" className="btn-primary">Sign In</Link>}
          />
        ) : loading ? (
          <p role="status" className="rounded-2xl bg-white p-6 text-center text-sm text-charcoal-600 shadow-soft">
            Loading notifications...
          </p>
        ) : error ? (
          <ErrorNotice message={`Notifications could not be loaded: ${error}`} />
        ) : (
          <>
            {actionError && <ErrorNotice message={actionError} />}
            {notifications.length === 0 ? (
              <EmptyState
                title="You're all caught up"
                message="New notifications about your donations and requests will show up here."
                action={
                  <div className="flex items-center gap-1.5 text-sm text-charcoal-500">
                    <Bell className="h-4 w-4" /> We'll let you know when there's something new.
                  </div>
                }
              />
            ) : (
              notifications.map((notification) => (
                <NotificationCard
                  key={notification.id}
                  notification={notification}
                  onOpen={(item) => handleOpenNotification(item.id, item.is_read, item.donation_id)}
                />
              ))
            )}
          </>
        )}
      </div>
    </div>
  );
}
