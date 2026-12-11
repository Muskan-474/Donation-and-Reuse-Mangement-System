import { useEffect, useState } from 'react';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import type { Donation } from '@/types';

export interface DonationFilters {
  categorySlug?: string;
  subcategory?: string;
  condition?: string | 'all';
  query?: string;
  status?: string;
}

interface DonationRow {
  id: string;
  item_name: string;
  subcategory: string | null;
  condition: string;
  description: string | null;
  quantity: number;
  available_quantity: number;
  pickup_area: string;
  status: string;
  image_url: string | null;
  created_at: string;
  donor_id: string | null;
  category: { name: string; slug: string } | null;
  donor: { full_name: string | null } | null;
}

const fallbackImage = 'https://images.pexels.com/photos/39525259/pexels-photo-39525259.jpeg?auto=compress&cs=tinysrgb&h=650&w=940';

function mapRow(row: DonationRow): Donation {
  return {
    id: row.id,
    itemName: row.item_name,
    category: row.category?.name ?? 'Other Useful Items',
    categorySlug: row.category?.slug ?? undefined,
    subcategory: row.subcategory ?? '',
    condition: row.condition as Donation['condition'],
    description: row.description ?? '',
    quantity: row.quantity,
    availableQuantity: row.available_quantity,
    pickupArea: row.pickup_area,
    status: row.status as Donation['status'],
    imageUrl: row.image_url ?? fallbackImage,
    donorName: row.donor?.full_name ?? 'A ShareHope member',
    donorId: row.donor_id ?? undefined,
    createdAt: row.created_at,
  };
}

export function useDonations(filters: DonationFilters = {}) {
  const [donations, setDonations] = useState<Donation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);

    if (!isSupabaseConfigured || !supabase) {
      setDonations([]);
      setError(null);
      setLoading(false);
      return;
    }

    (async () => {
      let query = supabase
        .from('donations')
        .select(`
          id, item_name, subcategory, condition, description,
          quantity, available_quantity, pickup_area, status,
          image_url, created_at, donor_id,
          category:donation_categories(name, slug),
          donor:profiles!donations_donor_id_fkey(full_name)
        `)
        .order('created_at', { ascending: false });

      if (filters.condition && filters.condition !== 'all') {
        query = query.eq('condition', filters.condition);
      }
      if (filters.status) {
        query = query.eq('status', filters.status);
      }

      const { data, error: err } = await query;
      if (!active) return;
      if (err) {
        setError(err.message);
        setDonations([]);
      } else {
        let rows = ((data as unknown as DonationRow[]) ?? []).map(mapRow);
        if (filters.categorySlug) {
          rows = rows.filter((r) => r.categorySlug === filters.categorySlug);
        }
        if (filters.subcategory) {
          rows = rows.filter((r) => r.subcategory === filters.subcategory);
        }
        if (filters.query) {
          const q = filters.query.toLowerCase();
          rows = rows.filter(
            (r) =>
              r.itemName.toLowerCase().includes(q) ||
              r.pickupArea.toLowerCase().includes(q),
          );
        }
        setDonations(rows);
        setError(null);
      }
      setLoading(false);
    })();

    return () => {
      active = false;
    };
  }, [filters.categorySlug, filters.subcategory, filters.condition, filters.query, filters.status]);

  return { donations, loading, error };
}

export function useDonation(id: string | undefined) {
  const [donation, setDonation] = useState<Donation | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);

    if (!isSupabaseConfigured || !supabase || !id) {
      setDonation(null);
      setError(null);
      setLoading(false);
      return;
    }

    (async () => {
      const { data, error: err } = await supabase
        .from('donations')
        .select(`
          id, item_name, subcategory, condition, description,
          quantity, available_quantity, pickup_area, status,
          image_url, created_at, donor_id,
          category:donation_categories(name, slug),
          donor:profiles!donations_donor_id_fkey(full_name)
        `)
        .eq('id', id)
        .maybeSingle();

      if (!active) return;
      if (err) {
        setError(err.message);
        setDonation(null);
      } else if (data) {
        setDonation(mapRow(data as unknown as DonationRow));
        setError(null);
      } else {
        setDonation(null);
        setError('Donation not found');
      }
      setLoading(false);
    })();

    return () => {
      active = false;
    };
  }, [id]);

  return { donation, loading, error };
}
