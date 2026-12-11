import { useCallback, useEffect, useState } from 'react';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import { announceNotificationsChanged, NOTIFICATIONS_CHANGED_EVENT } from '@/lib/notifications';

export interface UserDonation {
  id: string;
  item_name: string;
  pickup_area: string;
  status: string;
  image_url: string | null;
  available_quantity: number;
  quantity: number;
  created_at: string;
  subcategory: string | null;
  category: { name: string } | null;
}

interface RequestDonation {
  id: string;
  item_name: string;
  image_url: string | null;
  donor: { full_name: string | null } | null;
}

export interface UserRequest {
  id: string;
  status: string;
  message: string | null;
  requested_quantity: number;
  created_at: string;
  donation: RequestDonation | null;
}

export interface IncomingRequest {
  id: string;
  donation_id: string;
  status: string;
  message: string | null;
  requested_quantity: number;
  created_at: string;
  requester: { full_name: string | null } | null;
  donation: { item_name: string; image_url: string | null; id: string; donor_id: string } | null;
}

export function useUserDonations() {
  const { user } = useAuth();
  const userId = user?.id;
  const [donations, setDonations] = useState<UserDonation[]>([]);
  const [dataUserId, setDataUserId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reload, setReload] = useState(0);
  const refresh = useCallback(() => setReload((value) => value + 1), []);

  useEffect(() => {
    let active = true;
    setDonations([]);
    setDataUserId(null);
    setError(null);

    if (!isSupabaseConfigured || !supabase || !userId) {
      setLoading(false);
      return () => {
        active = false;
      };
    }

    setLoading(true);
    (async () => {
      const { data, error: queryError } = await supabase
        .from('donations')
        .select(`
          id, item_name, pickup_area, status, image_url,
          available_quantity, quantity, created_at, subcategory,
          category:donation_categories(name)
        `)
        .eq('donor_id', userId)
        .order('created_at', { ascending: false });
      if (!active) return;
      if (queryError) {
        setError(queryError.message);
        setDataUserId(userId);
      } else {
        setDonations((data as unknown as UserDonation[]) ?? []);
        setDataUserId(userId);
      }
      setLoading(false);
    })();

    return () => {
      active = false;
    };
  }, [userId, reload]);

  return {
    donations: dataUserId === userId ? donations : [],
    loading: loading || (userId !== undefined && dataUserId !== userId),
    error,
    refresh,
  };
}

export function useUserRequests() {
  const { user } = useAuth();
  const userId = user?.id;
  const [requests, setRequests] = useState<UserRequest[]>([]);
  const [dataUserId, setDataUserId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setRequests([]);
    setDataUserId(null);
    setError(null);

    if (!isSupabaseConfigured || !supabase || !userId) {
      setLoading(false);
      return () => {
        active = false;
      };
    }

    setLoading(true);
    (async () => {
      const { data, error: queryError } = await supabase
        .from('donation_requests')
        .select(`
          id, status, message, requested_quantity, created_at,
          donation:donations(
            id, item_name, image_url,
            donor:profiles!donations_donor_id_fkey(full_name)
          )
        `)
        .eq('requester_id', userId)
        .order('created_at', { ascending: false });
      if (!active) return;
      if (queryError) {
        setError(queryError.message);
        setDataUserId(userId);
      } else {
        setRequests((data as unknown as UserRequest[]) ?? []);
        setDataUserId(userId);
      }
      setLoading(false);
    })();

    return () => {
      active = false;
    };
  }, [userId]);

  return {
    requests: dataUserId === userId ? requests : [],
    loading: loading || (userId !== undefined && dataUserId !== userId),
    error,
  };
}

export function useIncomingRequests() {
  const { user } = useAuth();
  const userId = user?.id;
  const [requests, setRequests] = useState<IncomingRequest[]>([]);
  const [dataUserId, setDataUserId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reload, setReload] = useState(0);
  const refresh = useCallback(() => setReload((value) => value + 1), []);

  useEffect(() => {
    let active = true;
    setRequests([]);
    setDataUserId(null);
    setError(null);

    if (!isSupabaseConfigured || !supabase || !userId) {
      setLoading(false);
      return () => {
        active = false;
      };
    }

    setLoading(true);
    (async () => {
      const { data: ownedDonations, error: donationsError } = await supabase
        .from('donations')
        .select('id')
        .eq('donor_id', userId);
      if (!active) return;
      if (donationsError) {
        if (import.meta.env.DEV) {
          console.error('[ShareHope] Could not load donations owned by the signed-in user.', {
            userId,
            error: donationsError,
          });
        }
        setError(donationsError.message);
        setDataUserId(userId);
        setLoading(false);
        return;
      }

      const donationIds = (ownedDonations ?? []).map((donation) => donation.id);
      if (donationIds.length === 0) {
        if (import.meta.env.DEV) {
          console.info('[ShareHope] Incoming requests: no donations belong to the signed-in user.', {
            userId,
          });
        }
        setRequests([]);
        setDataUserId(userId);
        setLoading(false);
        return;
      }

      const { data, error: queryError } = await supabase
        .from('donation_requests')
        .select(`
          id, donation_id, status, message, requested_quantity, created_at,
          requester:profiles!donation_requests_requester_id_fkey(full_name),
          donation:donations!donation_requests_donation_id_fkey(item_name, image_url, id)
        `)
        .in('donation_id', donationIds)
        .order('created_at', { ascending: false });
      if (!active) return;
      if (queryError) {
        if (import.meta.env.DEV) {
          console.error('[ShareHope] Could not load requests for the signed-in user’s donations.', {
            userId,
            donationIds,
            error: queryError,
          });
        }
        setError(queryError.message);
        setDataUserId(userId);
      } else {
        const incoming = (data as unknown as IncomingRequest[]) ?? [];
        if (import.meta.env.DEV) {
          if (incoming.length === 0) {
            console.warn('[ShareHope] Owned donations were found, but no incoming requests were visible. If a requester confirms a request exists, check donation_requests SELECT RLS policies.', {
              userId,
              donationIds,
            });
          } else {
            console.info('[ShareHope] Incoming request donation ownership verified.', {
              userId,
              donationIds,
              requests: incoming.map(({ id, donation_id }) => ({ id, donation_id })),
            });
          }
        }
        setRequests(incoming);
        setDataUserId(userId);
      }
      setLoading(false);
    })();

    return () => {
      active = false;
    };
  }, [userId, reload]);

  return {
    requests: dataUserId === userId ? requests : [],
    loading: loading || (userId !== undefined && dataUserId !== userId),
    error,
    refresh,
  };
}

export interface UserNotification {
  id: string;
  title: string;
  message: string | null;
  notification_type: string;
  is_read: boolean;
  created_at: string;
  donation_id: string | null;
  request_id: string | null;
}

export function useNotifications() {
  const { user } = useAuth();
  const userId = user?.id;
  const [notifications, setNotifications] = useState<UserNotification[]>([]);
  const [dataUserId, setDataUserId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reload, setReload] = useState(0);
  const refresh = useCallback(() => setReload((value) => value + 1), []);

  useEffect(() => {
    let active = true;
    setNotifications([]);
    setDataUserId(null);
    setError(null);

    if (!isSupabaseConfigured || !supabase || !userId) {
      setLoading(false);
      return () => {
        active = false;
      };
    }

    setLoading(true);
    (async () => {
      const { data, error: queryError } = await supabase
        .from('notifications')
        .select('id, title, message, notification_type, is_read, created_at, donation_id, request_id')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });
      if (!active) return;
      if (queryError) {
        setError(queryError.message);
        setDataUserId(userId);
      } else {
        setNotifications((data as UserNotification[]) ?? []);
        setDataUserId(userId);
      }
      setLoading(false);
    })();

    return () => {
      active = false;
    };
  }, [userId, reload]);

  useEffect(() => {
    const refreshIfVisible = () => {
      if (document.visibilityState === 'visible') refresh();
    };
    window.addEventListener(NOTIFICATIONS_CHANGED_EVENT, refresh);
    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', refreshIfVisible);
    return () => {
      window.removeEventListener(NOTIFICATIONS_CHANGED_EVENT, refresh);
      window.removeEventListener('focus', refresh);
      document.removeEventListener('visibilitychange', refreshIfVisible);
    };
  }, [refresh]);

  const markAsRead = useCallback(async (notificationId: string) => {
    if (!supabase || !user) return { error: 'You must be signed in to update notifications.' };
    const { error: updateError } = await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('id', notificationId)
      .eq('user_id', user.id)
      .eq('is_read', false);
    if (updateError) return { error: updateError.message };
    announceNotificationsChanged();
    return { error: null };
  }, [user]);

  const markAllRead = useCallback(async () => {
    if (!supabase || !user) return { error: 'You must be signed in to update notifications.' };
    const { error: updateError } = await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('user_id', user.id)
      .eq('is_read', false);
    if (updateError) return { error: updateError.message };
    announceNotificationsChanged();
    return { error: null };
  }, [user]);

  const unreadCount = dataUserId === userId
    ? notifications.filter((notification) => !notification.is_read).length
    : 0;

  return {
    notifications: dataUserId === userId ? notifications : [],
    loading: loading || (userId !== undefined && dataUserId !== userId),
    error,
    unreadCount,
    markAsRead,
    markAllRead,
    refresh,
  };
}
