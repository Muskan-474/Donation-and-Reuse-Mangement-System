import { Link } from 'react-router-dom';
import { HeartHandshake, Leaf, Recycle, Target, Users } from 'lucide-react';
import { PageHeader } from '@/components/Layout';

const values = [
  { icon: Recycle, title: 'Reuse first', body: 'We believe useful things deserve a second life before they become waste.' },
  { icon: Users, title: 'Community led', body: 'ShareHope is built by and for neighbours who want to help each other out.' },
  { icon: Leaf, title: 'Lighter footprint', body: 'Every item shared is one less item manufactured and one less item landfilled.' },
  { icon: HeartHandshake, title: 'Trust and kindness', body: 'Honest listings, safe handovers and respect for every member of the community.' },
];

export function About() {
  return (
    <div>
      <PageHeader
        eyebrow="About Us"
        title="ShareHope is a community donation and reuse platform"
        subtitle="We connect neighbours so that the things we no longer need can reach the people who do — reducing waste and building a kinder community along the way."
      />

      <div className="mx-auto max-w-5xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-2 lg:items-center">
          <div className="overflow-hidden rounded-3xl shadow-card ring-1 ring-forest-100">
            <img src="https://images.pexels.com/photos/5684382/pexels-photo-5684382.jpeg?auto=compress&cs=tinysrgb&h=650&w=940" alt="Hands together in community" className="h-full w-full object-cover" />
          </div>
          <div>
            <h2 className="font-display text-2xl font-bold text-charcoal-900">Our story</h2>
            <p className="mt-3 text-charcoal-600">
              ShareHope started as a Software Project Management and Finance mini-project with a simple idea:
              almost every home has books, clothes or gadgets sitting unused. Somewhere nearby, someone could
              genuinely use them.
            </p>
            <p className="mt-3 text-charcoal-600">
              By making it easy to list, request and hand over items in person, we hope to cut down on waste
              and help neighbours discover the quiet joy of giving.
            </p>
            <div className="mt-6 flex items-center gap-3 rounded-2xl bg-mint-50 p-4">
              <Target className="h-6 w-6 text-mint-600" />
              <p className="text-sm font-medium text-mint-800">Our mission: give useful things a second life, one handover at a time.</p>
            </div>
          </div>
        </div>

        <div className="mt-14">
          <h2 className="font-display text-2xl font-bold text-charcoal-900">What we stand for</h2>
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {values.map((v, i) => (
              <div key={v.title} className="rounded-3xl bg-white p-6 shadow-card ring-1 ring-forest-100/60 animate-fade-up" style={{ animationDelay: `${i * 70}ms` }}>
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-teal-50 text-teal-600">
                  <v.icon className="h-5 w-5" />
                </span>
                <h3 className="mt-4 font-display text-base font-semibold text-charcoal-900">{v.title}</h3>
                <p className="mt-2 text-sm text-charcoal-600">{v.body}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-14 rounded-3xl bg-forest-700 p-8 text-center text-cream-50">
          <h2 className="font-display text-2xl font-bold">Join the community</h2>
          <p className="mx-auto mt-2 max-w-md text-forest-100">Create an account and start sharing what matters.</p>
          <div className="mt-6 flex justify-center gap-3">
            <Link to="/register" className="btn-accent">Create Account</Link>
            <Link to="/contact" className="inline-flex items-center justify-center gap-2 rounded-full bg-cream-50 px-6 py-3 text-sm font-semibold text-forest-700 transition hover:bg-white">Contact Us</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
