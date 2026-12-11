import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, HeartHandshake, Package, Repeat2, Search, Send, ShieldCheck, Sparkles, Users } from 'lucide-react';
import { CategoryCard, DonationCard } from '@/components/Cards';
import { categories, excludedCategories } from '@/data/categories';
import { useDonations } from '@/hooks/useDonations';
import { useCommunityStats } from '@/hooks/useCommunityStats';
import { isSupabaseConfigured } from '@/lib/supabase';

const howSteps = [
  {
    num: '01',
    icon: Send,
    title: 'List an Item',
    body: 'Describe something you no longer need and publish your donation in under a minute.',
  },
  {
    num: '02',
    icon: Search,
    title: 'Request an Item',
    body: 'Neighbours browse donations and send requests. Donors review each request.',
  },
  {
    num: '03',
    icon: Repeat2,
    title: 'Share and Reuse',
    body: 'Arrange the handover at a convenient spot and mark it completed.',
  },
];

export function Home() {
  const { stats, loading: statsLoading } = useCommunityStats();
  const { donations: liveDonations, loading: listingsLoading } = useDonations({});

  const freshDonations = useMemo(() => liveDonations.slice(0, 6), [liveDonations]);

  const impactStats = [
    { label: 'Total Items Listed', icon: Package, value: statsLoading ? '—' : stats.totalItems },
    { label: 'Available Items', icon: Sparkles, value: statsLoading ? '—' : stats.availableItems },
    { label: 'Completed Donations', icon: HeartHandshake, value: statsLoading ? '—' : stats.completedDonations },
    { label: 'Registered Members', icon: Users, value: statsLoading ? '—' : stats.registeredMembers },
    { label: 'Successful Requests', icon: Repeat2, value: statsLoading ? '—' : stats.successfulRequests },
  ];

  const highlights = [
    {
      title: 'Most Popular Categories',
      icon: Sparkles,
      items: ['Education & Learning', 'Clothing & Accessories', 'Home & Kitchen'],
    },
    {
      title: 'Recently Completed Handovers',
      icon: HeartHandshake,
      items: liveDonations
        .filter((d) => d.status === 'completed')
        .slice(0, 3)
        .map((d) => `${d.itemName} — ${d.pickupArea}`),
    },
    {
      title: 'Community Activity',
      icon: Users,
      items: [
        `${liveDonations.length} listings live now`,
        `${stats.availableItems} items available today`,
        `${stats.successfulRequests} successful requests so far`,
      ],
    },
    {
      title: 'Latest Available Donations',
      icon: Package,
      items: liveDonations
        .filter((d) => d.status === 'available')
        .slice(0, 3)
        .map((d) => `${d.itemName} — ${d.pickupArea}`),
    },
  ];

  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-b from-cream-100 via-cream-50 to-cream-50">
        <div className="absolute inset-0 -z-10">
          <div className="absolute -right-32 -top-32 h-96 w-96 rounded-full bg-teal-100/40 blur-3xl" />
          <div className="absolute -left-24 top-40 h-72 w-72 rounded-full bg-mint-100/40 blur-3xl" />
        </div>
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:px-8 lg:py-24">
          <div className="animate-fade-up">
            <span className="badge bg-mint-100 text-mint-700">
              <Repeat2 className="h-3.5 w-3.5" />
              Reuse, Not Waste
            </span>
            <h1 className="mt-5 font-display text-4xl font-bold leading-[1.1] tracking-tight text-charcoal-900 sm:text-5xl lg:text-6xl text-balance">
              Give What You Can. <span className="text-forest-600">Share What Matters.</span>
            </h1>
            <p className="mt-6 max-w-xl text-base leading-relaxed text-charcoal-600 sm:text-lg">
              Pass on books, clothes, stationery, toys, electronics and household items you no longer use.
              Someone nearby may be looking for exactly what you have. Together, we can reduce waste and
              build a caring community.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/browse" className="btn-primary">
                Explore Donations
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link to="/donate" className="btn-secondary">
                <Sparkles className="h-4 w-4" />
                Donate an Item
              </Link>
            </div>
            <p className="mt-6 text-sm font-medium text-forest-700">
              Every handover gives useful things a second life.
            </p>
          </div>

          <div className="relative animate-scale-in">
            <div className="overflow-hidden rounded-3xl shadow-lift ring-1 ring-forest-100">
              <img
                src="https://images.pexels.com/photos/7156181/pexels-photo-7156181.jpeg?auto=compress&cs=tinysrgb&h=650&w=940"
                alt="Community volunteers sharing donations"
                className="h-full w-full object-cover"
              />
            </div>
            <div className="absolute -bottom-5 -left-5 hidden rounded-2xl bg-white p-4 shadow-lift ring-1 ring-forest-100 sm:block animate-float">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-mint-100 text-mint-600">
                  <HeartHandshake className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-xs text-charcoal-500">Second lives given</p>
                  <p className="font-display text-lg font-bold text-forest-700">
                    {isSupabaseConfigured ? `${stats.completedDonations} & counting` : 'Growing daily'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Donation categories */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="section-label">What you can share</p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-charcoal-900 sm:text-4xl">
              Browse donation categories
            </h2>
            <p className="mt-3 max-w-2xl text-charcoal-600">
              Pick a category to see available items nearby, or list your own. Only safe, legal, reusable
              items are allowed.
            </p>
          </div>
          <Link to="/browse" className="btn-ghost">
            View all
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {categories.map((cat, i) => (
            <CategoryCard key={cat.id} category={cat} index={i} />
          ))}
        </div>

        <div className="mt-8 flex flex-wrap items-center gap-2 rounded-2xl bg-cream-100 p-4 text-sm text-charcoal-600">
          <ShieldCheck className="h-5 w-5 shrink-0 text-error-600" />
          <span className="font-semibold text-charcoal-700">Not allowed:</span>
          {excludedCategories.map((c) => (
            <span key={c} className="rounded-full bg-error-50 px-2.5 py-1 text-xs font-medium text-error-700">
              {c}
            </span>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section className="bg-gradient-to-b from-cream-50 to-cream-100/60 py-16 lg:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <p className="section-label justify-center">How it works</p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-charcoal-900 sm:text-4xl">
              Three simple steps
            </h2>
          </div>
          <div className="mt-12 grid gap-8 md:grid-cols-3">
            {howSteps.map((s, i) => (
              <div
                key={s.num}
                className="relative rounded-3xl bg-white p-8 shadow-card ring-1 ring-forest-100/60 animate-fade-up"
                style={{ animationDelay: `${i * 100}ms` }}
              >
                <span className="font-display text-5xl font-bold text-forest-100">{s.num}</span>
                <div className="-mt-6 flex h-12 w-12 items-center justify-center rounded-2xl bg-forest-600 text-cream-50 shadow-soft">
                  <s.icon className="h-6 w-6" />
                </div>
                <h3 className="mt-5 font-display text-xl font-semibold text-charcoal-900">{s.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-charcoal-600">{s.body}</p>
              </div>
            ))}
          </div>
          <div className="mt-10 text-center">
            <Link to="/how-it-works" className="btn-secondary">
              Read the full guide
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* Community impact */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
        <div className="text-center">
          <p className="section-label justify-center">Community impact</p>
          <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-charcoal-900 sm:text-4xl">
            The difference we're making
          </h2>
          <p className="mx-auto mt-3 max-w-2xl text-charcoal-600">
            These numbers come from live database data. No fake statistics — just real community activity.
          </p>
        </div>
        <div className="mt-10 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-5">
          {impactStats.map((stat) => (
            <div key={stat.label} className="rounded-3xl bg-white p-6 text-center shadow-card ring-1 ring-forest-100/60">
              <stat.icon className="mx-auto h-7 w-7 text-teal-600" />
              <p className="mt-3 font-display text-3xl font-bold text-forest-700">{stat.value}</p>
              <p className="mt-1 text-xs font-medium text-charcoal-600">{stat.label}</p>
            </div>
          ))}
        </div>
        {!isSupabaseConfigured && (
          <p className="mt-6 text-center text-xs text-charcoal-500">
            Statistics will appear here automatically once the Supabase backend is connected.
          </p>
        )}
      </section>

      {/* Fresh listings */}
      <section className="bg-gradient-to-b from-cream-100/60 to-cream-50 py-16 lg:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="section-label">Fresh listings</p>
              <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-charcoal-900 sm:text-4xl">
                Recently added donations
              </h2>
            </div>
            <Link to="/browse" className="btn-ghost">
              See all donations
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          {listingsLoading ? (
            <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="h-72 animate-pulse rounded-3xl bg-cream-100" />
              ))}
            </div>
          ) : freshDonations.length > 0 ? (
            <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {freshDonations.map((d, i) => (
                <DonationCard key={d.id} donation={d} index={i} />
              ))}
            </div>
          ) : (
            <div className="mt-10 rounded-3xl bg-cream-100/60 p-10 text-center text-charcoal-600">
              No donations yet. Be the first to <Link to="/donate" className="font-semibold text-forest-700 underline">list an item</Link>.
            </div>
          )}
        </div>
      </section>

      {/* Community highlights */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
        <div className="text-center">
          <p className="section-label justify-center">Community highlights</p>
          <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-charcoal-900 sm:text-4xl">
            What's happening on ShareHope
          </h2>
        </div>
        <div className="mt-10 grid gap-6 md:grid-cols-2">
          {highlights.map((h, i) => (
            <div
              key={h.title}
              className="rounded-3xl bg-white p-6 shadow-card ring-1 ring-forest-100/60 animate-fade-up"
              style={{ animationDelay: `${i * 80}ms` }}
            >
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-teal-50 text-teal-600">
                  <h.icon className="h-5 w-5" />
                </span>
                <h3 className="font-display text-lg font-semibold text-charcoal-900">{h.title}</h3>
              </div>
              <ul className="mt-4 space-y-2.5">
                {h.items.length > 0 ? (
                  h.items.map((it) => (
                    <li key={it} className="flex items-start gap-2.5 text-sm text-charcoal-600">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-mint-400" />
                      {it}
                    </li>
                  ))
                ) : (
                  <li className="text-sm text-charcoal-400">Nothing here yet — check back soon.</li>
                )}
              </ul>
            </div>
          ))}
        </div>
      </section>

      {/* Final CTA */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-3xl bg-forest-700 px-6 py-14 text-center shadow-lift sm:px-12 lg:py-20">
          <div className="absolute inset-0 -z-10">
            <div className="absolute -right-20 -top-20 h-72 w-72 rounded-full bg-teal-500/20 blur-3xl" />
            <div className="absolute -bottom-24 -left-16 h-80 w-80 rounded-full bg-mint-400/20 blur-3xl" />
          </div>
          <h2 className="mx-auto max-w-3xl font-display text-3xl font-bold tracking-tight text-cream-50 sm:text-4xl lg:text-5xl text-balance">
            Your spare item could be someone's big help this week.
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-forest-100">
            List something you no longer use, or create an account to start requesting items from neighbours nearby.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link to="/donate" className="btn-accent">
              <Sparkles className="h-4 w-4" />
              Donate an Item
            </Link>
            <Link to="/register" className="inline-flex items-center justify-center gap-2 rounded-full bg-cream-50 px-6 py-3 text-sm font-semibold text-forest-700 shadow-soft transition hover:bg-white active:scale-[0.98]">
              Create an Account
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
