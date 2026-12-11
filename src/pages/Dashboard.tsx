import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Bell, Check, CheckCheck, Heart, Inbox, MapPin, Package, Settings, User } from 'lucide-react';
import { PageHeader, EmptyState, ComingSoonNote } from '@/components/Layout';
import { NotificationCard } from '@/components/NotificationCard';
import { useAuth } from '@/context/AuthContext';
import { useIncomingRequests, useNotifications, useUserDonations, useUserRequests } from '@/hooks/useUserData';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import { announceNotificationsChanged } from '@/lib/notifications';

const tabs = [
  { id: 'donations', label: 'My Donations', icon: Package },
  { id: 'requests', label: 'My Requests', icon: Heart },
  { id: 'incoming', label: 'Incoming Requests', icon: Inbox },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'settings', label: 'Settings', icon: Settings },
] as const;

function formatDate(value: string) {
  return new Date(value).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

function ErrorNotice({ message }: { message: string }) {
  return <p role="alert" className="rounded-xl bg-error-50 px-4 py-3 text-sm text-error-700">{message}</p>;
}

function LoadingNotice({ children }: { children: string }) {
  return <p role="status" className="rounded-2xl bg-white p-6 text-center text-sm text-charcoal-600 shadow-soft">{children}</p>;
}

function RequestStatusBadge({ status }: { status: string }) {
  const completed = status === 'completed';
  return (
    <span className={`badge ${completed ? 'bg-mint-100 text-mint-700' : 'bg-forest-50 text-forest-700'}`}>
      {completed ? 'Completed' : status}
    </span>
  );
}

export function Dashboard() {
  const { user, profile } = useAuth();
  const currentProfile = profile?.id === user?.id ? profile : null;
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const [updatingRequestId, setUpdatingRequestId] = useState<string | null>(null);
  const [requestActionError, setRequestActionError] = useState<string | null>(null);
  const [notificationActionError, setNotificationActionError] = useState<string | null>(null);
  const tab = (params.get('tab') ?? 'donations') as (typeof tabs)[number]['id'];
  const {
    donations,
    loading: donationsLoading,
    error: donationsError,
    refresh: refreshDonations,
  } = useUserDonations();
  const { requests, loading: requestsLoading, error: requestsError } = useUserRequests();
  const {
    requests: incomingRequests,
    loading: incomingLoading,
    error: incomingError,
    refresh: refreshIncomingRequests,
  } = useIncomingRequests();
  const {
    notifications,
    loading: notificationsLoading,
    error: notificationsError,
    markAsRead,
    markAllRead,
  } = useNotifications();

  const handleRequestDecision = async (requestId: string, status: 'accepted' | 'declined') => {
    if (!supabase || !user) return;
    setUpdatingRequestId(requestId);
    setRequestActionError(null);
    const { data, error } = await supabase
      .from('donation_requests')
      .update({ status })
      .eq('id', requestId)
      .eq('status', 'pending')
      .select('id');
    setUpdatingRequestId(null);
    if (error) {
      setRequestActionError(error.message);
    } else if (!data?.length) {
      setRequestActionError('This request has already been handled or is no longer available.');
    } else {
      announceNotificationsChanged();
      refreshIncomingRequests();
    }
  };

  const handleRequestCompletion = async (requestId: string) => {
    if (!supabase || !user) return;
    const confirmed = window.confirm(
      'Confirm that this donation has been handed over? This will complete the request and update the available quantity.',
    );
    if (!confirmed) return;

    setUpdatingRequestId(requestId);
    setRequestActionError(null);
    const { error } = await supabase.rpc('complete_donation_request', {
      check_request_id: requestId,
    });
    setUpdatingRequestId(null);
    if (error) {
      setRequestActionError(error.message);
    } else {
      announceNotificationsChanged();
      refreshIncomingRequests();
      refreshDonations();
    }
  };

  const handleOpenNotification = async (
    notificationId: string,
    isRead: boolean,
    donationId: string | null,
  ) => {
    setNotificationActionError(null);
    if (!isRead) {
      const result = await markAsRead(notificationId);
      if (result.error) {
        setNotificationActionError(result.error);
        return;
      }
    }
    navigate(donationId ? `/donations/${donationId}` : '/dashboard?tab=requests');
  };

  const handleMarkAllRead = async () => {
    setNotificationActionError(null);
    const result = await markAllRead();
    if (result.error) setNotificationActionError(result.error);
  };

  return (
    <div>
      <PageHeader
        eyebrow="My Dashboard"
        title={`Hello${user ? `, ${currentProfile?.full_name ?? user.user_metadata?.full_name ?? 'there'}` : ' there'}`}
        subtitle="Manage your donations, track requests and review your community activity."
      >
        {!user && isSupabaseConfigured && (
          <div className="flex items-center gap-3 rounded-2xl bg-cream-100 p-4 text-sm text-charcoal-700">
            <span>Sign in to see your activity.</span>
            <Link to="/login" className="btn-secondary px-4 py-2 text-xs">Sign In</Link>
          </div>
        )}
      </PageHeader>

      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-wrap gap-2 rounded-2xl bg-white p-1.5 shadow-soft ring-1 ring-forest-100/60">
          {tabs.map((item) => (
            <button
              key={item.id}
              onClick={() => setParams({ tab: item.id }, { replace: true })}
              className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium transition ${tab === item.id ? 'bg-forest-600 text-cream-50' : 'text-charcoal-600 hover:bg-forest-50'}`}
            >
              <item.icon className="h-4 w-4" />
              {item.label}
            </button>
          ))}
        </div>

        <div className="mt-8">
          {!isSupabaseConfigured ? (
            <ComingSoonNote title="Your dashboard is ready for live data">
              Connect the Supabase backend to load your donations, requests and notifications.
            </ComingSoonNote>
          ) : !user ? (
            <EmptyState
              title="Nothing to show yet"
              message="Sign in to manage your donations and requests."
              action={<Link to="/login" className="btn-primary">Sign In</Link>}
            />
          ) : tab === 'donations' ? (
            donationsLoading ? (
              <LoadingNotice>Loading your donations...</LoadingNotice>
            ) : donationsError ? (
              <ErrorNotice message={`Your donations could not be loaded: ${donationsError}`} />
            ) : donations.length === 0 ? (
              <EmptyState
                title="No donations yet"
                message="Items you donate will appear here."
                action={<Link to="/donate" className="btn-primary">Donate an Item</Link>}
              />
            ) : (
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {donations.map((donation) => (
                  <article key={donation.id} className="overflow-hidden rounded-3xl bg-white shadow-card ring-1 ring-forest-100/60">
                    {donation.image_url ? (
                      <img src={donation.image_url} alt={donation.item_name} className="aspect-[4/3] w-full object-cover" />
                    ) : (
                      <div className="flex aspect-[4/3] items-center justify-center bg-cream-100 text-forest-500">
                        <Package className="h-10 w-10" />
                      </div>
                    )}
                    <div className="p-5">
                      <div className="flex items-start justify-between gap-3">
                        <h2 className="font-display text-lg font-semibold text-charcoal-800">{donation.item_name}</h2>
                        <span className="badge shrink-0 bg-mint-100 text-mint-700">{donation.status}</span>
                      </div>
                      <p className="mt-1 text-sm text-charcoal-600">
                        {donation.category?.name ?? donation.subcategory ?? 'Uncategorized'}
                      </p>
                      <p className="mt-3 text-sm text-charcoal-700">
                        {donation.available_quantity} of {donation.quantity} available
                      </p>
                      <p className="mt-2 flex items-center gap-1.5 text-sm text-charcoal-500">
                        <MapPin className="h-4 w-4" /> {donation.pickup_area}
                      </p>
                      <Link to={`/donations/${donation.id}`} className="btn-secondary mt-4 w-full">View donation</Link>
                    </div>
                  </article>
                ))}
              </div>
            )
          ) : tab === 'requests' ? (
            requestsLoading ? (
              <LoadingNotice>Loading your requests...</LoadingNotice>
            ) : requestsError ? (
              <ErrorNotice message={`Your requests could not be loaded: ${requestsError}`} />
            ) : requests.length === 0 ? (
              <EmptyState
                title="No requests yet"
                message="Requests you send for donations will appear here."
                action={<Link to="/browse" className="btn-primary">Browse Donations</Link>}
              />
            ) : (
              <div className="space-y-4">
                {requests.map((request) => (
                  <article key={request.id} className="flex flex-col gap-4 rounded-3xl bg-white p-5 shadow-card ring-1 ring-forest-100/60 sm:flex-row">
                    {request.donation?.image_url && (
                      <img src={request.donation.image_url} alt={request.donation.item_name} className="h-28 w-full rounded-2xl object-cover sm:w-36" />
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <h2 className="font-display text-lg font-semibold text-charcoal-800">
                            {request.donation?.item_name ?? 'Donation'}
                          </h2>
                          <p className="mt-1 text-sm text-charcoal-600">
                            Donor: {request.donation?.donor?.full_name ?? 'ShareHope member'}
                          </p>
                        </div>
                        <RequestStatusBadge status={request.status} />
                      </div>
                      <p className="mt-3 text-sm text-charcoal-700">Quantity requested: {request.requested_quantity}</p>
                      {request.message && <p className="mt-2 whitespace-pre-wrap text-sm text-charcoal-600">{request.message}</p>}
                      <p className="mt-3 text-xs text-charcoal-500">Sent {formatDate(request.created_at)}</p>
                    </div>
                  </article>
                ))}
              </div>
            )
          ) : tab === 'incoming' ? (
            incomingLoading ? (
              <LoadingNotice>Loading incoming requests...</LoadingNotice>
            ) : incomingError ? (
              <ErrorNotice message={`Incoming requests could not be loaded: ${incomingError}`} />
            ) : incomingRequests.length === 0 ? (
              <EmptyState
                title="No incoming requests"
                message="Requests for donations you own will appear here."
              />
            ) : (
              <div className="space-y-4">
                {requestActionError && <ErrorNotice message={requestActionError} />}
                {incomingRequests.map((request) => (
                  <article key={request.id} className="rounded-3xl bg-white p-5 shadow-card ring-1 ring-forest-100/60">
                    <div className="flex flex-col gap-4 sm:flex-row">
                      {request.donation?.image_url && (
                        <img src={request.donation.image_url} alt={request.donation.item_name} className="h-28 w-full rounded-2xl object-cover sm:w-36" />
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <h2 className="font-display text-lg font-semibold text-charcoal-800">
                              {request.donation?.item_name ?? 'Your donation'}
                            </h2>
                            <p className="mt-1 flex items-center gap-1.5 text-sm text-charcoal-600">
                              <User className="h-4 w-4" />
                              {request.requester?.full_name ?? 'ShareHope member'}
                            </p>
                          </div>
                          <RequestStatusBadge status={request.status} />
                        </div>
                        <p className="mt-3 text-sm text-charcoal-700">Quantity requested: {request.requested_quantity}</p>
                        {request.message && <p className="mt-2 whitespace-pre-wrap text-sm text-charcoal-600">{request.message}</p>}
                        <p className="mt-3 text-xs text-charcoal-500">Received {formatDate(request.created_at)}</p>
                        {request.status === 'pending' && (
                          <div className="mt-4 flex flex-wrap gap-2">
                            <button
                              type="button"
                              disabled={updatingRequestId !== null}
                              onClick={() => handleRequestDecision(request.id, 'accepted')}
                              className="btn-primary disabled:cursor-not-allowed disabled:opacity-60"
                            >
                              <Check className="h-4 w-4" />
                              {updatingRequestId === request.id ? 'Updating...' : 'Approve'}
                            </button>
                            <button
                              type="button"
                              disabled={updatingRequestId !== null}
                              onClick={() => handleRequestDecision(request.id, 'declined')}
                              className="btn-secondary disabled:cursor-not-allowed disabled:opacity-60"
                            >
                              {updatingRequestId === request.id ? 'Updating...' : 'Reject'}
                            </button>
                          </div>
                        )}
                        {request.status === 'accepted' && (
                          <div className="mt-4">
                            <button
                              type="button"
                              disabled={updatingRequestId !== null}
                              onClick={() => handleRequestCompletion(request.id)}
                              className="btn-primary disabled:cursor-not-allowed disabled:opacity-60"
                            >
                              <CheckCheck className="h-4 w-4" />
                              {updatingRequestId === request.id ? 'Completing...' : 'Mark as Handed Over'}
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )
          ) : tab === 'notifications' ? (
            notificationsLoading ? (
              <LoadingNotice>Loading notifications...</LoadingNotice>
            ) : notificationsError ? (
              <ErrorNotice message={`Notifications could not be loaded: ${notificationsError}`} />
            ) : notifications.length === 0 ? (
              <EmptyState
                title="You're all caught up"
                message="Request and status updates will appear here when you receive them."
              />
            ) : (
              <div className="space-y-4">
                {notificationActionError && <ErrorNotice message={notificationActionError} />}
                {notifications.some((notification) => !notification.is_read) && (
                  <div className="flex justify-end">
                    <button type="button" onClick={handleMarkAllRead} className="btn-ghost text-sm">
                      <CheckCheck className="h-4 w-4" /> Mark all as read
                    </button>
                  </div>
                )}
                {notifications.map((notification) => (
                  <NotificationCard
                    key={notification.id}
                    notification={notification}
                    onOpen={(item) => handleOpenNotification(item.id, item.is_read, item.donation_id)}
                  />
                ))}
              </div>
            )
          ) : (
            <section className="rounded-3xl bg-white p-6 shadow-card ring-1 ring-forest-100/60 sm:p-8">
              <div className="flex items-center gap-3">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-forest-50 text-forest-700">
                  <User className="h-6 w-6" />
                </span>
                <div>
                  <h2 className="font-display text-xl font-semibold text-charcoal-900">
                    {currentProfile?.full_name ?? user.user_metadata?.full_name ?? 'ShareHope member'}
                  </h2>
                  <p className="text-sm text-charcoal-600">{user.email ?? 'Email not available'}</p>
                </div>
              </div>
              <dl className="mt-6 grid gap-4 border-t border-forest-100 pt-5 sm:grid-cols-2">
                <div>
                  <dt className="text-xs font-medium uppercase tracking-wide text-charcoal-500">City</dt>
                  <dd className="mt-1 text-sm text-charcoal-800">{currentProfile?.city ?? 'Not provided'}</dd>
                </div>
                <div>
                  <dt className="text-xs font-medium uppercase tracking-wide text-charcoal-500">Locality</dt>
                  <dd className="mt-1 text-sm text-charcoal-800">{currentProfile?.locality ?? 'Not provided'}</dd>
                </div>
                <div>
                  <dt className="text-xs font-medium uppercase tracking-wide text-charcoal-500">Member since</dt>
                  <dd className="mt-1 text-sm text-charcoal-800">{currentProfile?.created_at ? formatDate(currentProfile.created_at) : 'Not available'}</dd>
                </div>
              </dl>
              <p className="mt-6 border-t border-forest-100 pt-4 text-sm text-charcoal-500">
                Use the account menu in the navigation bar to sign out.
              </p>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
