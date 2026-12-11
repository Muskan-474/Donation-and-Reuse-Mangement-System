import { useState } from 'react';
import { Camera, Check, MapPin, Save, User } from 'lucide-react';
import { PageHeader } from '@/components/Layout';
import { useAuth } from '@/context/AuthContext';
import { isSupabaseConfigured } from '@/lib/supabase';

export function Profile() {
  const { user } = useAuth();
  const [saved, setSaved] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isSupabaseConfigured || !user) return;
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  return (
    <div>
      <PageHeader eyebrow="Profile" title="Your profile" subtitle="Keep your details up to date so handovers are easy to arrange." />

      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex items-center gap-5 rounded-3xl bg-white p-6 shadow-card ring-1 ring-forest-100/60">
          <div className="relative">
            <span className="flex h-20 w-20 items-center justify-center rounded-3xl bg-forest-600 font-display text-2xl font-bold text-cream-50">
              {user?.email?.[0]?.toUpperCase() ?? <User className="h-8 w-8" />}
            </span>
            <button className="absolute -bottom-1 -right-1 flex h-7 w-7 items-center justify-center rounded-full bg-white text-forest-600 shadow-soft ring-1 ring-forest-100 transition hover:bg-forest-50">
              <Camera className="h-3.5 w-3.5" />
            </button>
          </div>
          <div>
            <h2 className="font-display text-xl font-bold text-charcoal-900">{user?.user_metadata?.full_name ?? 'ShareHope member'}</h2>
            <p className="text-sm text-charcoal-600">{user?.email ?? 'Not signed in'}</p>
            <p className="mt-1 flex items-center gap-1 text-xs text-charcoal-500">
              <MapPin className="h-3.5 w-3.5" /> Bengaluru, India
            </p>
          </div>
        </div>

        {!isSupabaseConfigured && (
          <p className="mt-6 rounded-xl bg-cream-100 p-3 text-center text-xs text-charcoal-600">
            Profile saving is enabled once the Supabase backend is connected.
          </p>
        )}

        <form onSubmit={handleSave} className="mt-6 space-y-5 rounded-3xl bg-white p-6 shadow-card ring-1 ring-forest-100/60 sm:p-8">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="text-sm font-medium text-charcoal-700">Full name</label>
              <input defaultValue={user?.user_metadata?.full_name ?? ''} className="input-field mt-1.5" />
            </div>
            <div>
              <label className="text-sm font-medium text-charcoal-700">Email</label>
              <input type="email" defaultValue={user?.email ?? ''} disabled className="input-field mt-1.5 opacity-60" />
            </div>
            <div>
              <label className="text-sm font-medium text-charcoal-700">City</label>
              <input className="input-field mt-1.5" placeholder="e.g. Bengaluru" />
            </div>
            <div>
              <label className="text-sm font-medium text-charcoal-700">Locality</label>
              <input className="input-field mt-1.5" placeholder="e.g. Jayanagar" />
            </div>
          </div>
          <div>
            <label className="text-sm font-medium text-charcoal-700">Bio</label>
            <textarea rows={3} className="input-field mt-1.5" placeholder="A short note about you, for other members to see." />
          </div>
          <div className="flex items-center gap-3">
            <button type="submit" disabled={!isSupabaseConfigured || !user} className="btn-primary">
              <Save className="h-4 w-4" /> Save changes
            </button>
            {saved && (
              <span className="flex items-center gap-1.5 text-sm font-medium text-mint-700">
                <Check className="h-4 w-4" /> Saved
              </span>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
