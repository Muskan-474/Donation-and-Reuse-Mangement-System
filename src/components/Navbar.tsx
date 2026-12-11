import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { Bell, ChevronDown, Heart, LogOut, Menu, Package, Sparkles, User as UserIcon, X } from 'lucide-react';
import { Logo } from './Logo';
import { useAuth } from '@/context/AuthContext';
import { useNotifications } from '@/hooks/useUserData';

const publicLinks = [
  { to: '/', label: 'Home', end: true },
  { to: '/browse', label: 'Browse Donations' },
  { to: '/donate', label: 'Donate an Item' },
  { to: '/how-it-works', label: 'How It Works' },
  { to: '/dashboard', label: 'My Dashboard' },
  { to: '/about', label: 'About Us' },
  { to: '/contact', label: 'Contact / Help' },
];

const accountLinks = [
  { to: '/profile', label: 'Profile', icon: UserIcon },
  { to: '/dashboard', label: 'My Donations', icon: Package },
  { to: '/dashboard?tab=requests', label: 'My Requests', icon: Heart },
  { to: '/notifications', label: 'Notifications', icon: Bell },
];

export function Navbar() {
  const { user, signOut } = useAuth();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const location = useLocation();
  const navigate = useNavigate();
  const previousPath = useRef(location.pathname);
  const { unreadCount, refresh: refreshNotifications } = useNotifications();

  useEffect(() => {
    if (previousPath.current !== location.pathname) {
      previousPath.current = location.pathname;
      refreshNotifications();
    }
  }, [location.pathname, refreshNotifications]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => setMobileOpen(false), [location.pathname]);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  const handleSignOut = async () => {
    await signOut();
    navigate('/');
  };

  return (
    <header className={`sticky top-0 z-50 transition-all duration-300 ${scrolled ? 'bg-cream-50/85 backdrop-blur-md shadow-soft' : 'bg-cream-50/40 backdrop-blur-sm'}`}>
      <nav className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
        <Logo />

        <div className="hidden lg:flex items-center gap-1">
          {publicLinks.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              end={l.end}
              className={({ isActive }) =>
                `rounded-full px-3.5 py-2 text-sm font-medium transition-colors ${
                  isActive ? 'bg-forest-100 text-forest-700' : 'text-charcoal-600 hover:bg-forest-50 hover:text-forest-700'
                }`
              }
            >
              {l.label}
            </NavLink>
          ))}
        </div>

        <div className="hidden lg:flex items-center gap-2">
          {user ? (
            <div className="relative" ref={menuRef}>
              <button
                onClick={() => setMenuOpen((o) => !o)}
                className="flex items-center gap-2 rounded-full bg-white px-2.5 py-1.5 text-sm font-medium text-charcoal-700 ring-1 ring-forest-100 transition hover:ring-forest-200"
              >
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-forest-600 text-xs font-semibold text-cream-50">
                  {user.email?.[0]?.toUpperCase() ?? 'U'}
                </span>
                <span className="max-w-[120px] truncate">{user.user_metadata?.full_name ?? 'Account'}</span>
                <ChevronDown className="h-4 w-4 text-charcoal-400" />
              </button>
              {menuOpen && (
                <div className="absolute right-0 mt-2 w-56 overflow-hidden rounded-2xl bg-white p-1.5 shadow-lift ring-1 ring-forest-100 animate-scale-in">
                  {accountLinks.map((a) => (
                    <Link
                      key={a.to}
                      to={a.to}
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm text-charcoal-700 transition hover:bg-forest-50 hover:text-forest-700"
                    >
                      <a.icon className="h-4 w-4 text-forest-500" />
                      {a.label}
                      {a.to === '/notifications' && unreadCount > 0 && (
                        <span
                          aria-label={`${unreadCount} unread notifications`}
                          className="ml-auto rounded-full bg-error-600 px-2 py-0.5 text-xs font-semibold text-white"
                        >
                          {unreadCount > 99 ? '99+' : unreadCount}
                        </span>
                      )}
                    </Link>
                  ))}
                  <div className="my-1 h-px bg-forest-100" />
                  <button
                    onClick={handleSignOut}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm text-error-600 transition hover:bg-error-50"
                  >
                    <LogOut className="h-4 w-4" />
                    Logout
                  </button>
                </div>
              )}
            </div>
          ) : (
            <>
              <Link to="/login" className="btn-ghost">Sign In</Link>
              <Link to="/register" className="btn-primary">
                <Sparkles className="h-4 w-4" />
                Create Account
              </Link>
            </>
          )}
        </div>

        <button
          className="lg:hidden flex h-10 w-10 items-center justify-center rounded-xl bg-white text-forest-700 ring-1 ring-forest-100"
          onClick={() => setMobileOpen((o) => !o)}
          aria-label="Toggle menu"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </nav>

      {mobileOpen && (
        <div className="lg:hidden border-t border-forest-100 bg-cream-50 animate-fade-in">
          <div className="mx-auto max-w-7xl space-y-1 px-4 py-4 sm:px-6">
            {publicLinks.map((l) => (
              <NavLink
                key={l.to}
                to={l.to}
                end={l.end}
                className={({ isActive }) =>
                  `block rounded-xl px-4 py-2.5 text-sm font-medium transition-colors ${
                    isActive ? 'bg-forest-100 text-forest-700' : 'text-charcoal-700 hover:bg-forest-50'
                  }`
                }
              >
                {l.label}
              </NavLink>
            ))}
            <div className="my-2 h-px bg-forest-100" />
            {user ? (
              <>
                {accountLinks.map((a) => (
                  <Link key={a.to} to={a.to} className="flex items-center gap-2.5 rounded-xl px-4 py-2.5 text-sm font-medium text-charcoal-700 hover:bg-forest-50">
                    <a.icon className="h-4 w-4 text-forest-500" />
                    {a.label}
                    {a.to === '/notifications' && unreadCount > 0 && (
                      <span
                        aria-label={`${unreadCount} unread notifications`}
                        className="ml-auto rounded-full bg-error-600 px-2 py-0.5 text-xs font-semibold text-white"
                      >
                        {unreadCount > 99 ? '99+' : unreadCount}
                      </span>
                    )}
                  </Link>
                ))}
                <button onClick={handleSignOut} className="flex w-full items-center gap-2.5 rounded-xl px-4 py-2.5 text-sm font-medium text-error-600 hover:bg-error-50">
                  <LogOut className="h-4 w-4" />
                  Logout
                </button>
              </>
            ) : (
              <div className="flex flex-col gap-2 pt-2">
                <Link to="/login" className="btn-secondary w-full">Sign In</Link>
                <Link to="/register" className="btn-primary w-full">Create Account</Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
