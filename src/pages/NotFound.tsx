import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';

export function NotFound() {
  return (
    <div className="mx-auto flex max-w-lg flex-col items-center px-4 py-24 text-center sm:px-6">
      <span className="flex h-16 w-16 items-center justify-center rounded-3xl bg-forest-100 text-forest-600">
        <Compass className="h-8 w-8" />
      </span>
      <h1 className="mt-6 font-display text-3xl font-bold text-charcoal-900">Page not found</h1>
      <p className="mt-2 text-charcoal-600">The page you're looking for doesn't exist or may have moved.</p>
      <Link to="/" className="btn-primary mt-6">Back to Home</Link>
    </div>
  );
}
