import { useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { Calendar, Check, Heart, MapPin, MessageSquare, Package, ShieldCheck, User } from 'lucide-react';
import { BackLink } from '@/components/Layout';
import { useDonation } from '@/hooks/useDonations';
import { useAuth } from '@/context/AuthContext';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import { announceNotificationsChanged } from '@/lib/notifications';

export function DonationDetails() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const { user } = useAuth();
  const { donation, loading } = useDonation(id);
  const [showRequest, setShowRequest] = useState(params.get('action') === 'request');
  const [quantity, setQuantity] = useState(1);
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="h-6 w-32 animate-pulse rounded-full bg-cream-100" />
        <div className="mt-6 grid gap-10 lg:grid-cols-2">
          <div className="aspect-[4/3] animate-pulse rounded-3xl bg-cream-100" />
          <div className="space-y-4">
            <div className="h-8 w-3/4 animate-pulse rounded-2xl bg-cream-100" />
            <div className="h-4 w-full animate-pulse rounded-2xl bg-cream-100" />
            <div className="h-4 w-2/3 animate-pulse rounded-2xl bg-cream-100" />
          </div>
        </div>
      </div>
    );
  }

  if (!donation) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center sm:px-6">
        <h1 className="font-display text-2xl font-bold text-charcoal-800">Donation not found</h1>
        <p className="mt-2 text-charcoal-600">This listing may have been removed or completed.</p>
        <Link to="/browse" className="btn-primary mt-6">Back to Browse</Link>
      </div>
    );
  }

  const handleRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) {
      setError('The request service is not configured.');
      return;
    }

    if (!Number.isInteger(quantity) || quantity <= 0 || quantity > donation.availableQuantity) {
      setError(`Enter a whole number between 1 and ${donation.availableQuantity}.`);
      return;
    }

    if (donation.status !== 'available' || donation.availableQuantity <= 0) {
      setError('This donation is no longer available.');
      return;
    }

    setSubmitting(true);
    setError(null);
    const { data: { user: authenticatedUser }, error: authError } = await supabase.auth.getUser();
    if (authError) {
      setSubmitting(false);
      setError(authError.message);
      return;
    }
    if (!authenticatedUser) {
      setSubmitting(false);
      setError('Sign in before sending a request.');
      return;
    }
    if (donation.donorId === authenticatedUser.id) {
      setSubmitting(false);
      setError('You cannot request your own donation.');
      return;
    }

    const { error: err } = await supabase.from('donation_requests').insert({
      donation_id: donation.id,
      requester_id: authenticatedUser.id,
      requested_quantity: quantity,
      message,
      status: 'pending',
    });
    setSubmitting(false);
    if (err) {
      const msg = err.message.toLowerCase();
      if (msg.includes('duplicate') || msg.includes('unique') || err.code === '23505') {
        setError('You have already requested this item. Check My Requests for the status.');
      } else {
        setError(err.message);
      }
    } else {
      setSubmitted(true);
      announceNotificationsChanged();
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <BackLink to="/browse" label="Back to Browse" />

      <div className="mt-6 grid gap-10 lg:grid-cols-2">
        <div className="overflow-hidden rounded-3xl shadow-card ring-1 ring-forest-100 animate-fade-in">
          <img src={donation.imageUrl} alt={donation.itemName} className="h-full w-full object-cover" />
        </div>

        <div className="animate-fade-up">
          <div className="flex flex-wrap items-center gap-2">
            <span className="badge bg-mint-100 text-mint-700">{donation.status}</span>
            <span className="badge bg-forest-50 text-forest-700">{donation.condition}</span>
            <span className="badge bg-teal-50 text-teal-600">{donation.category}</span>
          </div>
          <h1 className="mt-4 font-display text-3xl font-bold tracking-tight text-charcoal-900 sm:text-4xl">
            {donation.itemName}
          </h1>
          <p className="mt-3 text-charcoal-600">{donation.description}</p>

          <dl className="mt-6 grid grid-cols-2 gap-4 rounded-3xl bg-cream-100/60 p-5 text-sm">
            <div>
              <dt className="flex items-center gap-1.5 text-charcoal-500"><Package className="h-4 w-4" /> Subcategory</dt>
              <dd className="mt-1 font-semibold text-charcoal-800">{donation.subcategory || '—'}</dd>
            </div>
            <div>
              <dt className="flex items-center gap-1.5 text-charcoal-500"><Package className="h-4 w-4" /> Quantity</dt>
              <dd className="mt-1 font-semibold text-charcoal-800">{donation.availableQuantity} of {donation.quantity} available</dd>
            </div>
            <div>
              <dt className="flex items-center gap-1.5 text-charcoal-500"><MapPin className="h-4 w-4" /> Pickup area</dt>
              <dd className="mt-1 font-semibold text-charcoal-800">{donation.pickupArea}</dd>
            </div>
            <div>
              <dt className="flex items-center gap-1.5 text-charcoal-500"><Calendar className="h-4 w-4" /> Listed</dt>
              <dd className="mt-1 font-semibold text-charcoal-800">{new Date(donation.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</dd>
            </div>
            <div className="col-span-2">
              <dt className="flex items-center gap-1.5 text-charcoal-500"><User className="h-4 w-4" /> Donor</dt>
              <dd className="mt-1 font-semibold text-charcoal-800">{donation.donorName}</dd>
            </div>
          </dl>

          <div className="mt-6 flex flex-wrap gap-3">
            <button onClick={() => setShowRequest((o) => !o)} className="btn-primary">
              <Heart className="h-4 w-4" /> Request Item
            </button>
            <button className="btn-secondary"><Heart className="h-4 w-4" /> Save to Favourites</button>
          </div>

          <div className="mt-4 flex items-start gap-2 rounded-2xl bg-mint-50 p-4 text-sm text-mint-800">
            <ShieldCheck className="h-5 w-5 shrink-0" />
            Always arrange handovers in public, well-lit places. Never share financial details.
          </div>
        </div>
      </div>

      {showRequest && (
        <div className="mt-10 max-w-2xl rounded-3xl bg-white p-6 shadow-card ring-1 ring-forest-100/60 animate-scale-in">
          <h2 className="flex items-center gap-2 font-display text-xl font-semibold text-charcoal-900">
            <MessageSquare className="h-5 w-5 text-forest-600" /> Send a request
          </h2>

          {!isSupabaseConfigured ? (
            <div className="mt-4 rounded-2xl border border-dashed border-forest-200 bg-cream-100/50 p-6 text-center">
              <h3 className="font-display text-lg font-semibold text-forest-700">Requesting is part of the next phase</h3>
              <p className="mx-auto mt-2 max-w-md text-sm text-charcoal-600">
                The request form will submit to the Supabase backend once it's connected.
              </p>
            </div>
          ) : !user ? (
            <div className="mt-4 rounded-2xl bg-cream-100 p-5 text-center text-sm text-charcoal-700">
              You need to <Link to="/login" className="font-semibold text-forest-700 underline">sign in</Link> to send a request.
            </div>
          ) : submitted ? (
            <div className="mt-4 flex items-center gap-3 rounded-2xl bg-mint-100 p-4 text-mint-800">
              <Check className="h-5 w-5" />
              <p className="text-sm font-medium">Your request has been sent. The donor will review it shortly.</p>
            </div>
          ) : (
            <form onSubmit={handleRequest} className="mt-4 space-y-4">
              <div>
                <label className="text-sm font-medium text-charcoal-700">Quantity needed</label>
                <input type="number" min={1} max={donation.availableQuantity} step={1} required value={quantity} onChange={(e) => setQuantity(Number(e.target.value))} className="input-field mt-1" />
              </div>
              <div>
                <label className="text-sm font-medium text-charcoal-700">Message to the donor</label>
                <textarea rows={4} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Tell the donor why this item would help you..." className="input-field mt-1" />
              </div>
              {error && <p className="rounded-xl bg-error-50 px-4 py-2.5 text-sm text-error-700">{error}</p>}
              <div className="flex gap-3">
                <button type="submit" disabled={submitting} className="btn-primary">
                  {submitting ? 'Sending...' : 'Send request'}
                </button>
                <button type="button" onClick={() => setShowRequest(false)} className="btn-ghost">Cancel</button>
              </div>
            </form>
          )}
        </div>
      )}
    </div>
  );
}
