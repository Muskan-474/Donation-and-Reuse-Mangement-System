import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Filter, Search, SlidersHorizontal, X } from 'lucide-react';
import { DonationCard } from '@/components/Cards';
import { PageHeader, EmptyState } from '@/components/Layout';
import { categories, conditionOptions } from '@/data/categories';
import { useDonations } from '@/hooks/useDonations';
import type { ConditionGrade } from '@/types';

export function Browse() {
  const [params, setParams] = useSearchParams();
  const activeCategory = params.get('category') ?? '';
  const [query, setQuery] = useState('');
  const [subcategory, setSubcategory] = useState('');
  const [condition, setCondition] = useState<ConditionGrade | 'all'>('all');
  const [sort, setSort] = useState<'newest' | 'oldest'>('newest');
  const [showFilters, setShowFilters] = useState(false);

  const selectedCat = categories.find((c) => c.slug === activeCategory);

  const filters = useMemo(
    () => ({
      categorySlug: activeCategory || undefined,
      subcategory: subcategory || undefined,
      condition,
      query: query || undefined,
      status: 'available',
    }),
    [activeCategory, subcategory, condition, query],
  );
  const { donations, loading, error } = useDonations(filters);

  const sorted = useMemo(() => {
    const copy = [...donations];
    copy.sort((a, b) =>
      sort === 'newest'
        ? new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        : new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
    );
    return copy;
  }, [donations, sort]);

  const setCategory = (slug: string) => {
    const next = new URLSearchParams(params);
    if (slug) next.set('category', slug); else next.delete('category');
    setParams(next, { replace: true });
    setSubcategory('');
  };

  const clearAll = () => {
    setCategory('');
    setCondition('all');
    setSubcategory('');
    setQuery('');
  };

  const hasFilters = activeCategory || condition !== 'all' || query || subcategory;

  return (
    <div>
      <PageHeader
        eyebrow="Browse Donations"
        title="Find useful items nearby"
        subtitle="Filter by category, condition or location to discover donations from your community."
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-charcoal-400" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search items or area..."
              className="input-field pl-11"
            />
          </div>
          <button onClick={() => setShowFilters((o) => !o)} className="btn-secondary lg:hidden">
            <SlidersHorizontal className="h-4 w-4" />
            Filters
          </button>
        </div>
      </PageHeader>

      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-[260px_1fr]">
          <aside className={`${showFilters ? 'block' : 'hidden'} lg:block`}>
            <div className="sticky top-24 space-y-6 rounded-3xl bg-white p-5 shadow-card ring-1 ring-forest-100/60">
              <div className="flex items-center justify-between">
                <h3 className="flex items-center gap-2 font-display text-base font-semibold text-charcoal-800">
                  <Filter className="h-4 w-4 text-forest-600" /> Filters
                </h3>
                <button onClick={() => setShowFilters(false)} className="lg:hidden text-charcoal-400 hover:text-charcoal-700">
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-charcoal-500">Category</p>
                <div className="mt-2 space-y-1">
                  <button
                    onClick={() => setCategory('')}
                    className={`block w-full rounded-xl px-3 py-2 text-left text-sm transition ${!activeCategory ? 'bg-forest-100 text-forest-700 font-medium' : 'text-charcoal-600 hover:bg-forest-50'}`}
                  >
                    All categories
                  </button>
                  {categories.map((c) => (
                    <button
                      key={c.id}
                      onClick={() => setCategory(c.slug)}
                      className={`block w-full rounded-xl px-3 py-2 text-left text-sm transition ${activeCategory === c.slug ? 'bg-forest-100 text-forest-700 font-medium' : 'text-charcoal-600 hover:bg-forest-50'}`}
                    >
                      {c.name}
                    </button>
                  ))}
                </div>
              </div>

              {selectedCat && (
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-charcoal-500">Subcategory</p>
                  <select
                    value={subcategory}
                    onChange={(e) => setSubcategory(e.target.value)}
                    className="input-field mt-2 text-sm"
                  >
                    <option value="">All subcategories</option>
                    {selectedCat.subcategories.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-charcoal-500">Condition</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  <button
                    onClick={() => setCondition('all')}
                    className={`rounded-full px-3 py-1.5 text-xs font-medium transition ${condition === 'all' ? 'bg-forest-600 text-cream-50' : 'bg-forest-50 text-forest-700 hover:bg-forest-100'}`}
                  >
                    All
                  </button>
                  {conditionOptions.map((c) => (
                    <button
                      key={c}
                      onClick={() => setCondition(c)}
                      className={`rounded-full px-3 py-1.5 text-xs font-medium transition ${condition === c ? 'bg-forest-600 text-cream-50' : 'bg-forest-50 text-forest-700 hover:bg-forest-100'}`}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-charcoal-500">Sort by</p>
                <div className="mt-2 flex gap-2">
                  <button
                    onClick={() => setSort('newest')}
                    className={`rounded-full px-3 py-1.5 text-xs font-medium transition ${sort === 'newest' ? 'bg-forest-600 text-cream-50' : 'bg-forest-50 text-forest-700 hover:bg-forest-100'}`}
                  >
                    Newest first
                  </button>
                  <button
                    onClick={() => setSort('oldest')}
                    className={`rounded-full px-3 py-1.5 text-xs font-medium transition ${sort === 'oldest' ? 'bg-forest-600 text-cream-50' : 'bg-forest-50 text-forest-700 hover:bg-forest-100'}`}
                  >
                    Oldest first
                  </button>
                </div>
              </div>

              {hasFilters && (
                <button onClick={clearAll} className="btn-ghost w-full justify-center text-xs">
                  Clear all filters
                </button>
              )}
            </div>
          </aside>

          <div>
            {error && (
              <div className="mb-5 rounded-2xl bg-error-50 p-4 text-sm text-error-700">
                Couldn't load donations: {error}
              </div>
            )}
            <p className="mb-5 text-sm text-charcoal-600">
              {loading ? 'Loading donations...' : (
                <>
                  Showing <span className="font-semibold text-charcoal-800">{sorted.length}</span> donation{sorted.length !== 1 ? 's' : ''}
                  {activeCategory && ` in ${selectedCat?.name}`}
                </>
              )}
            </p>
            {loading ? (
              <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="h-72 animate-pulse rounded-3xl bg-cream-100" />
                ))}
              </div>
            ) : sorted.length > 0 ? (
              <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
                {sorted.map((d, i) => (
                  <DonationCard key={d.id} donation={d} index={i} />
                ))}
              </div>
            ) : (
              <EmptyState
                title="No donations match your filters"
                message="Try widening your search or clearing filters to see everything available."
                action={hasFilters ? <button onClick={clearAll} className="btn-secondary">Clear filters</button> : undefined}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
