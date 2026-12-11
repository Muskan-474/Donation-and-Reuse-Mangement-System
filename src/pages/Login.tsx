import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Eye, EyeOff, Heart, LogIn, Mail, Check } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { isSupabaseConfigured } from '@/lib/supabase';
import { isValidEmail } from '@/lib/validation';

export function Login() {
  const { signIn, resetPassword, configured } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [resetMode, setResetMode] = useState(false);
  const [resetSent, setResetSent] = useState(false);
  const [resetEmail, setResetEmail] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!isValidEmail(email)) {
      setError('Enter a valid email address.');
      return;
    }
    setLoading(true);
    const { error: signInError } = await signIn(email, password);
    setLoading(false);
    if (signInError) {
      setError(signInError);
      return;
    }
    const from = location.state?.from ?? '/dashboard';
    navigate(from);
  };

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!isValidEmail(resetEmail)) {
      setError('Enter a valid email address.');
      return;
    }
    setLoading(true);
    const { error: resetError } = await resetPassword(resetEmail);
    setLoading(false);
    if (resetError) {
      setError(resetError);
      return;
    }
    setResetSent(true);
  };

  return (
    <div className="mx-auto flex max-w-md flex-col px-4 py-16 sm:px-6">
      <div className="rounded-3xl bg-white p-8 shadow-card ring-1 ring-forest-100/60 animate-scale-in">
        <div className="flex flex-col items-center text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-forest-600 text-cream-50">
            <Heart className="h-6 w-6" fill="currentColor" strokeWidth={0} />
          </span>
          <h1 className="mt-4 font-display text-2xl font-bold text-charcoal-900">
            {resetMode ? 'Reset your password' : 'Welcome back'}
          </h1>
          <p className="mt-1 text-sm text-charcoal-600">
            {resetMode ? "Enter your email and we'll send you a reset link." : 'Sign in to manage your donations and requests.'}
          </p>
        </div>

        {!configured && (
          <p className="mt-5 rounded-xl bg-cream-100 p-3 text-center text-xs text-charcoal-600">
            Authentication is enabled once the Supabase backend is connected.
          </p>
        )}

        {resetMode ? (
          resetSent ? (
            <div className="mt-6 text-center">
              <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-mint-100 text-mint-600">
                <Check className="h-6 w-6" />
              </span>
              <p className="mt-4 text-sm text-charcoal-600">
                If an account exists for <span className="font-semibold text-charcoal-800">{resetEmail}</span>,
                a reset link is on its way. Check your inbox and follow the instructions.
              </p>
              <button onClick={() => { setResetMode(false); setResetSent(false); }} className="btn-secondary mt-6">
                Back to Sign In
              </button>
            </div>
          ) : (
            <form onSubmit={handleReset} className="mt-6 space-y-4">
              <div>
                <label className="text-sm font-medium text-charcoal-700">Email</label>
                <div className="relative mt-1.5">
                  <Mail className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-charcoal-400" />
                  <input
                    type="email"
                    required
                    value={resetEmail}
                    onChange={(e) => setResetEmail(e.target.value)}
                    className="input-field pl-11"
                    placeholder="you@example.com"
                  />
                </div>
              </div>
              {error && <p className="rounded-xl bg-error-50 px-4 py-2.5 text-sm text-error-700">{error}</p>}
              <div className="flex gap-3">
                <button type="submit" disabled={!configured || loading} className="btn-primary flex-1">
                  {loading ? 'Sending...' : 'Send reset link'}
                </button>
                <button type="button" onClick={() => setResetMode(false)} className="btn-ghost">Cancel</button>
              </div>
            </form>
          )
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label className="text-sm font-medium text-charcoal-700">Email</label>
              <div className="relative mt-1.5">
                <Mail className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-charcoal-400" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="input-field pl-11"
                  placeholder="you@example.com"
                />
              </div>
            </div>
            <div>
              <label className="text-sm font-medium text-charcoal-700">Password</label>
              <div className="relative mt-1.5">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="input-field pr-11"
                  placeholder="••••••••"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-charcoal-400 hover:text-charcoal-600"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div className="flex justify-end">
              <button type="button" onClick={() => { setResetMode(true); setError(null); }} className="text-xs font-medium text-forest-700 hover:text-forest-800">
                Forgot password?
              </button>
            </div>

            {error && <p className="rounded-xl bg-error-50 px-4 py-2.5 text-sm text-error-700">{error}</p>}

            <button type="submit" disabled={!configured || loading} className="btn-primary w-full">
              <LogIn className="h-4 w-4" /> {loading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>
        )}

        <p className="mt-6 text-center text-sm text-charcoal-600">
          New to ShareHope?{' '}
          <Link to="/register" className="font-semibold text-forest-700 underline">Create an account</Link>
        </p>
      </div>
    </div>
  );
}
