import { Link } from 'react-router-dom';
import { ArrowRight, MapPin, Calendar, Heart, Package } from 'lucide-react';
import * as Icons from 'lucide-react';
import type { ComponentType, SVGProps } from 'react';
import type { Category, Donation } from '@/types';
import { useFavourites } from '@/hooks/useFavourites';
import { useAuth } from '@/context/AuthContext';

type IconType = ComponentType<SVGProps<SVGSVGElement> & { size?: number }>;

function getIcon(name: string): IconType {
  const map = Icons as unknown as Record<string, IconType>;
  return map[name] ?? Icons.Package;
}

export function CategoryCard({ category, index = 0 }: { category: Category; index?: number }) {
  const Icon = getIcon(category.iconName);

  return (
    <Link
      to={`/browse?category=${category.slug}`}
      className="group relative flex flex-col overflow-hidden rounded-3xl bg-white shadow-card ring-1 ring-forest-100/60 transition-all duration-300 hover:-translate-y-1 hover:shadow-lift animate-fade-up"
      style={{ animationDelay: `${index * 60}ms` }}
    >
      <div className="relative aspect-[4/3] overflow-hidden">
        <img
          src={category.image}
          alt={category.name}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-forest-900/70 via-forest-900/10 to-transparent" />
        <div className="absolute left-4 top-4 flex h-10 w-10 items-center justify-center rounded-2xl bg-cream-50/95 text-forest-700 shadow-soft backdrop-blur">
          <Icon className="h-5 w-5" />
        </div>
        <h3 className="absolute bottom-4 left-4 right-4 font-display text-lg font-semibold text-cream-50">
          {category.name}
        </h3>
      </div>
      <div className="flex flex-1 flex-col p-5">
        <p className="text-sm leading-relaxed text-charcoal-600">{category.description}</p>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {category.subcategories.slice(0, 4).map((s) => (
            <span key={s} className="rounded-full bg-forest-50 px-2.5 py-1 text-[11px] font-medium text-forest-700">
              {s}
            </span>
          ))}
          {category.subcategories.length > 4 && (
            <span className="rounded-full bg-teal-50 px-2.5 py-1 text-[11px] font-medium text-teal-600">
              +{category.subcategories.length - 4} more
            </span>
          )}
        </div>
        <div className="mt-4 flex items-center gap-1.5 text-sm font-semibold text-forest-700 transition-colors group-hover:gap-2.5">
          Browse {category.name.split(' ')[0]}
          <ArrowRight className="h-4 w-4" />
        </div>
      </div>
    </Link>
  );
}

const statusStyles: Record<string, string> = {
  available: 'bg-mint-100 text-mint-700',
  reserved: 'bg-warning-100 text-warning-700',
  completed: 'bg-forest-100 text-forest-700',
  withdrawn: 'bg-charcoal-100 text-charcoal-600',
};

export function DonationCard({ donation, index = 0 }: { donation: Donation; index?: number }) {
  const { user } = useAuth();
  const { favouriteIds, toggle } = useFavourites();
  const isFav = user ? favouriteIds.has(donation.id) : false;

  const handleFav = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!user) return;
    toggle(donation.id);
  };

  return (
    <div
      className="group flex flex-col overflow-hidden rounded-3xl bg-white shadow-card ring-1 ring-forest-100/60 transition-all duration-300 hover:-translate-y-1 hover:shadow-lift animate-fade-up"
      style={{ animationDelay: `${index * 70}ms` }}
    >
      <div className="relative aspect-[4/3] overflow-hidden">
        <img
          src={donation.imageUrl}
          alt={donation.itemName}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <span className={`badge absolute left-3 top-3 ${statusStyles[donation.status] ?? statusStyles.available}`}>
          {donation.status}
        </span>
        <span className="badge absolute right-3 top-3 bg-cream-50/95 text-charcoal-700 backdrop-blur">
          {donation.condition}
        </span>
        {user && (
          <button
            onClick={handleFav}
            className="absolute bottom-3 right-3 flex h-9 w-9 items-center justify-center rounded-full bg-white/95 shadow-soft transition hover:scale-110 active:scale-95"
            aria-label={isFav ? 'Remove from favourites' : 'Add to favourites'}
          >
            <Heart
              className={`h-4 w-4 ${isFav ? 'text-error-500' : 'text-charcoal-400'}`}
              fill={isFav ? 'currentColor' : 'none'}
            />
          </button>
        )}
      </div>
      <div className="flex flex-1 flex-col p-5">
        <p className="text-xs font-semibold uppercase tracking-wide text-teal-600">{donation.category}</p>
        <h3 className="mt-1 font-display text-lg font-semibold text-charcoal-800">{donation.itemName}</h3>
        <p className="mt-1 text-xs text-charcoal-500">{donation.subcategory}</p>

        <div className="mt-3 grid grid-cols-2 gap-2 text-xs text-charcoal-600">
          <div className="flex items-center gap-1.5">
            <Package className="h-3.5 w-3.5 text-forest-500" />
            Qty: {donation.availableQuantity}/{donation.quantity}
          </div>
          <div className="flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5 text-forest-500" />
            <span className="truncate">{donation.pickupArea}</span>
          </div>
          <div className="col-span-2 flex items-center gap-1.5">
            <Calendar className="h-3.5 w-3.5 text-forest-500" />
            Listed {new Date(donation.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
          </div>
        </div>

        <div className="mt-4 flex items-center gap-2 pt-1">
          <Link
            to={`/donations/${donation.id}`}
            className="btn-secondary flex-1 px-3 py-2 text-xs"
          >
            View Details
          </Link>
          <Link
            to={`/donations/${donation.id}?action=request`}
            className="btn-primary flex-1 px-3 py-2 text-xs"
          >
            Request Item
          </Link>
        </div>
      </div>
    </div>
  );
}
