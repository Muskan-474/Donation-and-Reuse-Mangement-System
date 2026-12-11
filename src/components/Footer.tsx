import { Link } from 'react-router-dom';
import { Heart, Mail, MapPin, Phone } from 'lucide-react';
import { Logo } from './Logo';

const footerLinks = [
  {
    title: 'Explore',
    links: [
      { to: '/browse', label: 'Browse Donations' },
      { to: '/donate', label: 'Donate an Item' },
      { to: '/how-it-works', label: 'How It Works' },
      { to: '/dashboard', label: 'My Dashboard' },
    ],
  },
  {
    title: 'Community',
    links: [
      { to: '/about', label: 'About Us' },
      { to: '/contact', label: 'Contact / Help' },
      { to: '/register', label: 'Create Account' },
      { to: '/login', label: 'Sign In' },
    ],
  },
];

export function Footer() {
  return (
    <footer className="mt-20 border-t border-forest-100 bg-cream-100/60">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-4">
            <Logo />
            <p className="text-sm leading-relaxed text-charcoal-600 max-w-xs">
              A community donation and reuse platform connecting neighbours to share what they no longer need.
            </p>
            <div className="inline-flex items-center gap-2 rounded-full bg-mint-100 px-3 py-1.5 text-xs font-semibold text-mint-700">
              <Heart className="h-3.5 w-3.5" fill="currentColor" strokeWidth={0} />
              Give What You Can. Share What Matters.
            </div>
          </div>

          {footerLinks.map((col) => (
            <div key={col.title}>
              <h4 className="text-sm font-semibold text-forest-700">{col.title}</h4>
              <ul className="mt-4 space-y-2.5">
                {col.links.map((l) => (
                  <li key={l.to}>
                    <Link to={l.to} className="text-sm text-charcoal-600 transition-colors hover:text-forest-700">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}

          <div>
            <h4 className="text-sm font-semibold text-forest-700">Get in touch</h4>
            <ul className="mt-4 space-y-3 text-sm text-charcoal-600">
              <li className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 text-teal-600" /> hello@sharehope.community
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 text-teal-600" /> +91 80 4567 8900
              </li>
              <li className="flex items-center gap-2.5">
                <MapPin className="h-4 w-4 text-teal-600" /> Bengaluru, India
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-3 border-t border-forest-100 pt-6 text-xs text-charcoal-500 sm:flex-row">
          <p>© {new Date().getFullYear()} ShareHope. Built for a Software Project Management & Finance mini-project.</p>
          <p>Reuse, not waste.</p>
        </div>
      </div>
    </footer>
  );
}
