import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Heart, Mail, Sparkles, User as UserIcon, MapPin, Check } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { isSupabaseConfigured } from '@/lib/supabase';
import { isValidEmail, validateFullName, validatePassword } from '@/lib/validation';

export function Register() {
  const { signUp, configured } = useAuth();
  const navigate = useNavigate();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [city, setCity] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [agreed, setAgreed] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [needsVerification, setNeedsVerification] = useState(false);

  const validate = () => {
    const next: Record<string, string> = {};
    const nameErr = validateFullName(fullName);
    if (nameErr) next.fullName = nameErr;
    if (!isValidEmail(email)) next.email = 'Enter a valid email address.';
    const passErr = validatePassword(password);
    if (passErr) next.password = passErr;
    if (confirmPassword !== password) next.confirmPassword = 'Passwords do not match.';
    if (!agreed) next.agreed = 'Please agree to the community guidelines to continue.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!validate()) return;
    setLoading(true);
    const { error: signUpError, needsVerification: verify } = await signUp(email, password, fullName, city);
    setLoading(false);
    if (signUpError) {
      setError(signUpError);
      return;
    }
    if (verify) {
      setNeedsVerification(true);
      return;
    }
    navigate('/dashboard');
  };

  if (needsVerification) {
    return (
      <div className="mx-auto flex max-w-md flex-col px-4 py-16 sm:px-6">
        <div className="rounded-3xl bg-white p-8 text-center shadow-card ring-1 ring-forest-100/60 animate-scale-in">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-mint-100 text-mint-600">
            <Check className="h-7 w-7" />
          </span>
          <h1 className="mt-4 font-display text-2xl font-bold text-charcoal-900">Check your inbox</h1>
          <p className="mt-2 text-sm text-charcoal-600">
            We've sent a verification link to <span className="font-semibold text-charcoal-800">{email}</span>.
            Click the link in the email to activate your account, then sign in.
          </p>
          <Link to="/login" className="btn-primary mt-6">Continue to Sign In</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto flex max-w-md flex-col px-4 py-16 sm:px-6">
      <div className="rounded-3xl bg-white p-8 shadow-card ring-1 ring-forest-100/60 animate-scale-in">
        <div className="flex flex-col items-center text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-mint-500 text-white">
            <Sparkles className="h-6 w-6" />
          </span>
          <h1 className="mt-4 font-display text-2xl font-bold text-charcoal-900">Create your account</h1>
          <p className="mt-1 text-sm text-charcoal-600">Join the ShareHope community in under a minute.</p>
        </div>

        {!configured && (
          <p className="mt-5 rounded-xl bg-cream-100 p-3 text-center text-xs text-charcoal-600">
            Account creation is enabled once the Supabase backend is connected.
          </p>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="text-sm font-medium text-charcoal-700">Full name</label>
            <div className="relative mt-1.5">
              <UserIcon className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-charcoal-400" />
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className={`input-field pl-11 ${errors.fullName ? 'ring-error-300' : ''}`}
                placeholder="Your full name"
              />
            </div>
            {errors.fullName && <p className="mt-1 text-xs text-error-600">{errors.fullName}</p>}
          </div>

          <div>
            <label className="text-sm font-medium text-charcoal-700">Email</label>
            <div className="relative mt-1.5">
              <Mail className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-charcoal-400" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={`input-field pl-11 ${errors.email ? 'ring-error-300' : ''}`}
                placeholder="you@example.com"
              />
            </div>
            {errors.email && <p className="mt-1 text-xs text-error-600">{errors.email}</p>}
          </div>

          <div>
            <label className="text-sm font-medium text-charcoal-700">City</label>
            <div className="relative mt-1.5">
              <MapPin className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-charcoal-400" />
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="input-field pl-11"
                placeholder="e.g. Bengaluru"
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
                className={`input-field pr-11 ${errors.password ? 'ring-error-300' : ''}`}
                placeholder="At least 8 characters"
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
            {errors.password && <p className="mt-1 text-xs text-error-600">{errors.password}</p>}
          </div>

          <div>
            <label className="text-sm font-medium text-charcoal-700">Confirm password</label>
            <input
              type={showPassword ? 'text' : 'password'}
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className={`input-field mt-1.5 ${errors.confirmPassword ? 'ring-error-300' : ''}`}
              placeholder="Re-enter your password"
            />
            {errors.confirmPassword && <p className="mt-1 text-xs text-error-600">{errors.confirmPassword}</p>}
          </div>

          <label className="flex items-start gap-2.5 text-sm text-charcoal-600">
            <input
              type="checkbox"
              checked={agreed}
              onChange={(e) => setAgreed(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-forest-300 text-forest-600 focus:ring-forest-500"
            />
            <span>
              I agree to the ShareHope community guidelines: be honest about items, arrange safe handovers,
              and treat other members with respect.
            </span>
          </label>
          {errors.agreed && <p className="-mt-2 text-xs text-error-600">{errors.agreed}</p>}

          {error && <p className="rounded-xl bg-error-50 px-4 py-2.5 text-sm text-error-700">{error}</p>}

          <button type="submit" disabled={!configured || loading} className="btn-primary w-full">
            <Heart className="h-4 w-4" fill="currentColor" strokeWidth={0} /> {loading ? 'Creating account...' : 'Create Account'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-charcoal-600">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-forest-700 underline">Sign in</Link>
        </p>
      </div>
    </div>
  );
}
