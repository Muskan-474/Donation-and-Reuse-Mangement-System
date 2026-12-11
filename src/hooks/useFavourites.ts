import { useCallback, useEffect, useState } from 'react';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';

export interface FavouriteRow {
  id: string;
  donation_id: string;
  created_at: string;
  donation: {
    id: string;
    item_name: string;
    pickup_area: string;
    status: string;
    image_url: string | null;
    condition: string;
  } | null;
}

export function useFavourites() {
  const { user } = useAuth();
  const [favourites, setFavourites] = useState<FavouriteRow[]>([]);
  const [favouriteIds, setFavouriteIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase || !user) {
      setFavourites([]);
      setFavouriteIds(new Set());
      setLoading(false);
      return;
    }
    const { data } = await supabase
      .from('favourites')
      .select(`
        id, donation_id, created_at,
        donation:donations(id, item_name, pickup_area, status, image_url, condition)
      `)
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });
    const rows = (data as unknown as FavouriteRow[]) ?? [];
    setFavourites(rows);
    setFavouriteIds(new Set(rows.map((r) => r.donation_id)));
    setLoading(false);
  }, [user]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const toggle = useCallback(async (donationId: string) => {
    if (!supabase || !user) return { error: 'Sign in to save favourites.' };
    if (favouriteIds.has(donationId)) {
      const { error } = await supabase
        .from('favourites')
        .delete()
        .eq('user_id', user.id)
        .eq('donation_id', donationId);
      if (error) return { error: error.message };
      setFavouriteIds((prev) => {
        const next = new Set(prev);
        next.delete(donationId);
        return next;
      });
      setFavourites((prev) => prev.filter((f) => f.donation_id !== donationId));
      return { error: null };
    }
    const { error } = await supabase
      .from('favourites')
      .insert({ user_id: user.id, donation_id: donationId });
    if (error) return { error: error.message };
    setFavouriteIds((prev) => new Set(prev).add(donationId));
    refresh();
    return { error: null };
  }, [user, favouriteIds, refresh]);

  return { favourites, favouriteIds, loading, toggle, refresh };
}
