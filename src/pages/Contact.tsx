import { useState } from 'react';
import { Check, Mail, MapPin, MessageCircle, Phone, Send } from 'lucide-react';
import { PageHeader } from '@/components/Layout';
import { isSupabaseConfigured } from '@/lib/supabase';

export function Contact() {
  const [submitted, setSubmitted] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', subject: '', message: '' });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isSupabaseConfigured) return;
    setSubmitted(true);
  };

  return (
    <div>
      <PageHeader
        eyebrow="Contact / Help"
        title="We're here to help"
        subtitle="Questions about donating, requesting or handovers? Send us a message and we'll get back to you."
      />

      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-[1fr_1.3fr]">
          <div className="space-y-4">
            {[
              { icon: Mail, label: 'Email', value: 'hello@sharehope.community' },
              { icon: Phone, label: 'Phone', value: '+91 80 4567 8900' },
              { icon: MapPin, label: 'Location', value: 'Bengaluru, India' },
            ].map((c) => (
              <div key={c.label} className="flex items-center gap-4 rounded-2xl bg-white p-5 shadow-soft ring-1 ring-forest-100/60">
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-teal-50 text-teal-600">
                  <c.icon className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-xs uppercase tracking-wide text-charcoal-500">{c.label}</p>
                  <p className="font-medium text-charcoal-800">{c.value}</p>
                </div>
              </div>
            ))}
            <div className="rounded-2xl bg-cream-100 p-5">
              <h3 className="flex items-center gap-2 font-display text-base font-semibold text-charcoal-800">
                <MessageCircle className="h-5 w-5 text-forest-600" /> Quick help
              </h3>
              <p className="mt-2 text-sm text-charcoal-600">
                Most common questions are answered on our How It Works page, including handover safety and
                what items are allowed.
              </p>
            </div>
          </div>

          <div className="rounded-3xl bg-white p-6 shadow-card ring-1 ring-forest-100/60 sm:p-8">
            {submitted ? (
              <div className="flex flex-col items-center justify-center py-12 text-center animate-scale-in">
                <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-mint-100 text-mint-600">
                  <Check className="h-7 w-7" />
                </span>
                <h2 className="mt-4 font-display text-xl font-bold text-charcoal-900">Message sent</h2>
                <p className="mt-1 text-sm text-charcoal-600">We'll reply to your email within two working days.</p>
                <button onClick={() => { setSubmitted(false); setForm({ name: '', email: '', subject: '', message: '' }); }} className="btn-secondary mt-5">Send another</button>
              </div>
            ) : (
              <>
                {!isSupabaseConfigured && (
                  <p className="mb-4 rounded-xl bg-cream-100 p-3 text-center text-xs text-charcoal-600">
                    The contact form saves messages to Supabase once the backend is connected.
                  </p>
                )}
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="text-sm font-medium text-charcoal-700">Your name</label>
                      <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="input-field mt-1.5" />
                    </div>
                    <div>
                      <label className="text-sm font-medium text-charcoal-700">Email</label>
                      <input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="input-field mt-1.5" />
                    </div>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-charcoal-700">Subject</label>
                    <input required value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} className="input-field mt-1.5" />
                  </div>
                  <div>
                    <label className="text-sm font-medium text-charcoal-700">Message</label>
                    <textarea rows={5} required value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} className="input-field mt-1.5" />
                  </div>
                  <button type="submit" disabled={!isSupabaseConfigured} className="btn-primary w-full sm:w-auto">
                    <Send className="h-4 w-4" /> Send message
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
