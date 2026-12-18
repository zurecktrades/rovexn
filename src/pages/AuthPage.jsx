import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Mail, Lock, User, KeyRound, Loader2 } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuthStore } from '../store/useAuthStore';
import Navbar from '../components/Navbar';

export default function AuthPage() {
  const [mode, setMode] = useState('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const navigate = useNavigate();
  const initAuth = useAuthStore((s) => s.initAuth);

  const redirectByRole = async (userId) => {
    await initAuth();
    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', userId)
      .single();

    navigate(profile?.role === 'admin' ? '/admin' : '/dashboard', { replace: true });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setSubmitting(true);

    try {
      if (mode === 'signup') {
        const { error: signUpError } = await supabase.auth.signUp({
          email,
          password,
          options: { data: { full_name: fullName.trim() } },
        });
        if (signUpError) throw signUpError;

        setMessage('We sent a 8-digit verification code to your email.');
        setMode('verify');
      } else if (mode === 'verify') {
        const { data, error: verifyError } = await supabase.auth.verifyOtp({
          email,
          token: otp.trim(),
          type: 'signup',
        });
        if (verifyError) throw verifyError;

        await redirectByRole(data.user.id);
      } else {
        const { data, error: signInError } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (signInError) throw signInError;

        await redirectByRole(data.user.id);
      }
    } catch (err) {
      setError(err.message || 'Authentication failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResendCode = async () => {
    setError('');
    setMessage('');
    const { error: resendError } = await supabase.auth.resend({
      type: 'signup',
      email,
    });
    if (resendError) {
      setError(resendError.message);
    } else {
      setMessage('A new verification code has been sent.');
    }
  };

  return (
    <div className="min-h-screen bg-page text-primary flex flex-col">
      <Navbar />

      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md bg-card border border-line rounded-2xl p-6 sm:p-8 shadow-sm">
          <h1 className="text-2xl font-bold text-primary">
            {mode === 'login' && 'Sign in to Rovexnn'}
            {mode === 'signup' && 'Create your Rovexnn account'}
            {mode === 'verify' && 'Verify your email'}
          </h1>
          <p className="mt-1 text-sm text-secondary">
            {mode === 'login' && 'Access your shipments, labels, and delivery updates.'}
            {mode === 'signup' && 'Book parcels and track everything in one place.'}
            {mode === 'verify' && `Enter the 8-digit code sent to ${email}`}
          </p>

          {error && (
            <div className="mt-4 p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-600 dark:text-red-400 text-sm">
              {error}
            </div>
          )}

          {message && (
            <div className="mt-4 p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-700 dark:text-emerald-400 text-sm">
              {message}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {mode === 'verify' ? (
              <div>
                <label className="block text-sm font-medium text-primary mb-1">Verification Code</label>
                <div className="relative">
                 <input
  type="text"
  inputMode="numeric"
  minLength={8}
  maxLength={8}
  required
  value={otp}
  onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 8))}
  placeholder="12345678"
  className="w-full pl-10 pr-3 py-2.5 rounded-lg bg-surface border border-line text-primary font-mono tracking-[0.3em] text-center text-lg focus:outline-none focus:ring-2 focus:ring-brand-orange/40"
/>

                </div>
              </div>
            ) : (
              <>
                {mode === 'signup' && (
                  <div>
                    <label className="block text-sm font-medium text-primary mb-1">Full name</label>
                    <div className="relative">
                      <User className="w-4 h-4 text-secondary absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        required
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="John Doe"
                        className="w-full pl-10 pr-3 py-2.5 rounded-lg bg-surface border border-line text-primary placeholder:text-secondary focus:outline-none focus:ring-2 focus:ring-brand-orange/40"
                      />
                    </div>
                  </div>
                )}

                <div>
                  <label className="block text-sm font-medium text-primary mb-1">Email address</label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-secondary absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full pl-10 pr-3 py-2.5 rounded-lg bg-surface border border-line text-primary placeholder:text-secondary focus:outline-none focus:ring-2 focus:ring-brand-orange/40"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-primary mb-1">Password</label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-secondary absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full pl-10 pr-3 py-2.5 rounded-lg bg-surface border border-line text-primary placeholder:text-secondary focus:outline-none focus:ring-2 focus:ring-brand-orange/40"
                    />
                  </div>
                </div>
              </>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 rounded-lg bg-brand-navy hover:opacity-95 text-white font-semibold transition flex items-center justify-center gap-2 disabled:opacity-60"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              {mode === 'login' && 'Sign In'}
              {mode === 'signup' && 'Create Account'}
              {mode === 'verify' && 'Verify'}
            </button>
          </form>

          <div className="mt-6 text-center text-sm text-secondary space-y-2">
            {mode === 'verify' ? (
              <p>
                Didn&apos;t get the code?{' '}
                <button onClick={handleResendCode} className="font-semibold text-brand-orange hover:underline">
                  Resend code
                </button>
              </p>
            ) : mode === 'login' ? (
              <p>
                Don&apos;t have an account?{' '}
                <button
                  onClick={() => { setMode('signup'); setError(''); setMessage(''); }}
                  className="font-semibold text-brand-orange hover:underline"
                >
                  Sign up
                </button>
              </p>
            ) : (
              <p>
                Already have an account?{' '}
                <button
                  onClick={() => { setMode('login'); setError(''); setMessage(''); }}
                  className="font-semibold text-brand-orange hover:underline"
                >
                  Sign in
                </button>
              </p>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
