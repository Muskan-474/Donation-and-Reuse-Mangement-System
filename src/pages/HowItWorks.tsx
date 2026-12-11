import { Link } from 'react-router-dom';
import { ArrowRight, ClipboardList, Eye, Repeat2, Search, Send, ShieldCheck, Smile } from 'lucide-react';
import { PageHeader } from '@/components/Layout';

const steps = [
  { icon: Send, title: 'List an item', body: 'Add a photo, a short description and a pickup area. Choose a category and condition so neighbours can find it easily.' },
  { icon: Eye, title: 'Receive requests', body: 'Browse donors review each request, read the message and accept the ones that feel right.' },
  { icon: Search, title: 'Request an item', body: 'Find something useful in Browse, open the details and send a request with a short note to the donor.' },
  { icon: Repeat2, title: 'Arrange the handover', body: 'Agree on a time and a safe public place to meet, then hand the item over.' },
  { icon: ShieldCheck, title: 'Mark it completed', body: 'Once the handover is done, both donor and recipient mark it complete. This keeps listings accurate.' },
  { icon: Smile, title: 'Give feedback', body: 'A quick thank-you helps build trust and keeps the community warm and welcoming.' },
];

const faqs = [
  { q: 'Is ShareHope free to use?', a: 'Yes. ShareHope is a community platform — listing, requesting and handing over items costs nothing.' },
  { q: 'What can I donate?', a: 'Books, clothes, electronics, home goods, toys, sports gear and other safe, reusable items. Medicines, weapons, alcohol and hazardous materials are not allowed.' },
  { q: 'How do handovers work?', a: 'Donor and recipient agree on a time and a public place to meet. Always choose a safe, well-lit location.' },
  { q: 'Who can see my contact details?', a: 'Only the donor or recipient involved in a specific request, once it has been accepted.' },
];

export function HowItWorks() {
  return (
    <div>
      <PageHeader
        eyebrow="How It Works"
        title="Giving and receiving, made simple"
        subtitle="ShareHope connects neighbours so useful things find a second home instead of a landfill."
      />

      <div className="mx-auto max-w-5xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {steps.map((s, i) => (
            <div key={s.title} className="rounded-3xl bg-white p-6 shadow-card ring-1 ring-forest-100/60 animate-fade-up" style={{ animationDelay: `${i * 70}ms` }}>
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-forest-600 text-cream-50 shadow-soft">
                <s.icon className="h-5 w-5" />
              </span>
              <h3 className="mt-4 font-display text-lg font-semibold text-charcoal-900">{s.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-charcoal-600">{s.body}</p>
            </div>
          ))}
        </div>

        <div className="mt-12 rounded-3xl bg-cream-100/60 p-6 sm:p-8">
          <h2 className="flex items-center gap-2 font-display text-xl font-semibold text-charcoal-900">
            <ClipboardList className="h-5 w-5 text-forest-600" /> Community guidelines
          </h2>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2">
            {[
              'Be honest about an item’s condition',
              'Respond to requests within a reasonable time',
              'Meet in safe, public places',
              'Never exchange money on ShareHope',
              'Report any listing that breaks the rules',
              'Treat every community member with respect',
            ].map((g) => (
              <li key={g} className="flex items-start gap-2 text-sm text-charcoal-700">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-mint-600" />
                {g}
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-12">
          <h2 className="font-display text-2xl font-bold text-charcoal-900">Frequently asked questions</h2>
          <div className="mt-6 space-y-3">
            {faqs.map((f) => (
              <details key={f.q} className="group rounded-2xl bg-white p-5 shadow-soft ring-1 ring-forest-100/60">
                <summary className="flex cursor-pointer items-center justify-between font-medium text-charcoal-800">
                  {f.q}
                  <ArrowRight className="h-4 w-4 text-forest-500 transition group-open:rotate-90" />
                </summary>
                <p className="mt-3 text-sm leading-relaxed text-charcoal-600">{f.a}</p>
              </details>
            ))}
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center gap-4 rounded-3xl bg-forest-700 p-8 text-center text-cream-50">
          <h2 className="font-display text-2xl font-bold">Ready to start sharing?</h2>
          <div className="flex flex-wrap justify-center gap-3">
            <Link to="/donate" className="btn-accent">Donate an Item</Link>
            <Link to="/browse" className="inline-flex items-center justify-center gap-2 rounded-full bg-cream-50 px-6 py-3 text-sm font-semibold text-forest-700 transition hover:bg-white">Browse Donations</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
