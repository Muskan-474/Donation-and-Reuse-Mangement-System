import { useEffect, useState } from 'react';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';

interface CommunityStats {
  totalItems: number;
  availableItems: number;
  completedDonations: number;
  registeredMembers: number;
  successfulRequests: number;
}

const empty: CommunityStats = {
  totalItems: 0,
  availableItems: 0,
  completedDonations: 0,
  registeredMembers: 0,
  successfulRequests: 0,
};

export function useCommunityStats() {
  const [stats, setStats] = useState<CommunityStats>(empty);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    if (!isSupabaseConfigured || !supabase) {
      setStats(empty);
      setLoading(false);
      return;
    }

    (async () => {
      // donations: anon can read available OR own. For public stats, count all donations
      // via available + completed + reserved + withdrawn. We can count available and completed
      // directly. Total = sum of all statuses we can query.
      const [available, completed, reserved, withdrawn, members] = await Promise.all([
        supabase.from('donations').select('*', { count: 'exact', head: true }).eq('status', 'available'),
        supabase.from('donations').select('*', { count: 'exact', head: true }).eq('status', 'completed'),
        supabase.from('donations').select('*', { count: 'exact', head: true }).eq('status', 'reserved'),
        supabase.from('donations').select('*', { count: 'exact', head: true }).eq('status', 'withdrawn'),
        // profiles: anon can SELECT safe columns — count works with the column grant
        supabase.from('profiles').select('id', { count: 'exact', head: true }),
      ]);

      if (!active) return;
      const availableCount = available.count ?? 0;
      const completedCount = completed.count ?? 0;
      const reservedCount = reserved.count ?? 0;
      const withdrawnCount = withdrawn.count ?? 0;
      setStats({
        totalItems: availableCount + completedCount + reservedCount + withdrawnCount,
        availableItems: availableCount,
        completedDonations: completedCount,
        registeredMembers: members.count ?? 0,
        // Successful requests = completed donations (each completed donation came from an accepted request)
        successfulRequests: completedCount,
      });
      setLoading(false);
    })();

    return () => {
      active = false;
    };
  }, []);

  return { stats, loading };
}
