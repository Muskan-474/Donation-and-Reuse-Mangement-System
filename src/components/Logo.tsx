import { Heart } from 'lucide-react';
import { Link } from 'react-router-dom';

export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <Link to="/" className="flex items-center gap-2.5 group">
      <span className="flex h-9 w-9 items-center justify-center rounded-2xl bg-forest-600 text-cream-50 shadow-soft transition-transform group-hover:scale-105">
        <Heart className="h-5 w-5" fill="currentColor" strokeWidth={0} />
      </span>
      {!compact && (
        <span className="font-display text-xl font-bold tracking-tight text-forest-700">
          Share<span className="text-teal-600">Hope</span>
        </span>
      )}
    </Link>
  );
}
