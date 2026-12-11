import { type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

interface PageHeaderProps {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  children?: ReactNode;
}

export function PageHeader({ eyebrow, title, subtitle, children }: PageHeaderProps) {
  return (
    <div className="border-b border-forest-100 bg-gradient-to-b from-cream-100 to-cream-50">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        {eyebrow && <p className="section-label mb-3">{eyebrow}</p>}
        <h1 className="font-display text-3xl font-bold tracking-tight text-charcoal-900 sm:text-4xl lg:text-5xl text-balance">
          {title}
        </h1>
        {subtitle && <p className="mt-4 max-w-2xl text-base leading-relaxed text-charcoal-600 sm:text-lg">{subtitle}</p>}
        {children && <div className="mt-6">{children}</div>}
      </div>
    </div>
  );
}

export function BackLink({ to = '/', label = 'Back' }: { to?: string; label?: string }) {
  return (
    <Link to={to} className="inline-flex items-center gap-1.5 text-sm font-medium text-forest-700 transition hover:gap-2.5 hover:text-forest-800">
      <ArrowLeft className="h-4 w-4" />
      {label}
    </Link>
  );
}

export function ComingSoonNote({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="rounded-3xl border border-dashed border-forest-200 bg-cream-100/50 p-8 text-center">
      <h3 className="font-display text-lg font-semibold text-forest-700">{title}</h3>
      <p className="mx-auto mt-2 max-w-md text-sm text-charcoal-600">{children}</p>
    </div>
  );
}

export function EmptyState({ title, message, action }: { title: string; message: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-3xl bg-cream-100/50 py-16 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-forest-100 text-forest-500">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2v20M2 12h20" /></svg>
      </div>
      <h3 className="mt-4 font-display text-lg font-semibold text-charcoal-800">{title}</h3>
      <p className="mt-1 max-w-sm text-sm text-charcoal-600">{message}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
