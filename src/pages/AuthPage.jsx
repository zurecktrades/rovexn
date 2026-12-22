import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Mail, Lock, User, Loader2, Eye, EyeOff, ArrowRight, ShieldCheck, PackageCheck, Globe2, RefreshCw } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuthStore } from '../store/useAuthStore';
import Navbar from '../components/Navbar';

const ease = [0.22, 1, 0.36, 1];

export default function AuthPage() {
  const [mode, setMode] = useState('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);

  const navigate = useNavigate();
  const initAuth = useAuthStore((s) => s.initAuth);

  const changeMode = (nextMode) => {
    setMode(nextMode);
    setError('');
    setMessage('');
  };

  const redirectByRole = async (userId) => {
    await initAuth();
    const { data: profile } = await supabase.from('profiles').select('role').eq('id', userId).single();
    navigate(profile?.role === 'admin' ? '/admin' : '/dashboard', { replace: true });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setMessage('');
    setSubmitting(true);
    try {
      if (mode === 'signup') {
        const { error: signUpError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { data: { full_name: fullName.trim() } },
        });
        if (signUpError) throw signUpError;
        setMessage('We sent an 8-digit verification code to your email.');
        setMode('verify');
      } else if (mode === 'verify') {
        const { data, error: verifyError } = await supabase.auth.verifyOtp({
          email: email.trim(), token: otp.trim(), type: 'signup',
        });
        if (verifyError) throw verifyError;
        await redirectByRole(data.user.id);
      } else {
        const { data, error: signInError } = await supabase.auth.signInWithPassword({
          email: email.trim(), password,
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
    setResending(true);
    try {
      const { error: resendError } = await supabase.auth.resend({ type: 'signup', email: email.trim() });
      if (resendError) throw resendError;
      setMessage('A new verification code has been sent.');
    } catch (err) {
      setError(err.message || 'Unable to resend the code. Please try again.');
    } finally {
      setResending(false);
    }
  };

  const inputClass = 'h-12 w-full rounded-lg border border-line bg-card pl-11 pr-4 text-sm text-primary outline-none transition placeholder:text-secondary/70 focus:border-brand-orange focus:ring-4 focus:ring-orange-500/10';

  return (
    <div className="flex min-h-screen flex-col bg-page text-primary">
      <Navbar />
      <main className="relative flex flex-1 items-center justify-center overflow-hidden px-4 py-10 sm:px-6 lg:py-14">
        <div className="pointer-events-none absolute -left-40 top-10 h-80 w-80 rounded-full bg-orange-500/5 blur-3xl" />
        <div className="pointer-events-none absolute -right-40 bottom-0 h-96 w-96 rounded-full bg-blue-900/5 blur-3xl" />

        <motion.div
          initial={{ opacity: 0, y: 22 }} animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease }}
          className="relative grid w-full max-w-5xl overflow-hidden rounded-2xl border border-line bg-card shadow-xl shadow-slate-900/5 lg:grid-cols-[0.92fr_1.08fr]"
        >
          <section className="relative hidden flex-col justify-between overflow-hidden bg-brand-navy p-9 text-white lg:flex xl:p-11">
            <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full border border-white/10" />
            <div className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full border border-white/10" />
            <div className="pointer-events-none absolute -bottom-28 -left-20 h-72 w-72 rounded-full bg-brand-orange/10 blur-2xl" />
            <div className="relative">
            
              <p className="mt-8 text-sm font-bold uppercase tracking-[0.2em] text-orange-300">Shipping made clearer</p>
              <h2 className="mt-3 max-w-sm text-3xl font-bold leading-tight tracking-tight xl:text-4xl">Your shipments, all in one place.</h2>
              <p className="mt-4 max-w-sm text-sm leading-7 text-blue-100/75">
                Book deliveries, keep your shipment details organised and follow progress from your ROVEXN account.
              </p>
            </div>
            <div className="relative mt-12 space-y-4">
              {[
                { icon: Globe2, title: 'Shipping connections', text: 'Domestic and international shipment support.' },
                { icon: ShieldCheck, title: 'Account access', text: 'Your shipment workspace in one secure place.' },
              ].map(({ icon: Icon, title, text }) => (
                <div key={title} className="flex items-start gap-3 border-t border-white/10 pt-4">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/10 text-orange-300"><Icon className="h-4 w-4" /></div>
                  <div><p className="text-sm font-semibold">{title}</p><p className="mt-1 text-xs leading-5 text-blue-100/65">{text}</p></div>
                </div>
              ))}
              <p className="pt-5 text-[11px] tracking-wide text-blue-100/45">ROVEXN · Shipping with clarity</p>
            </div>
          </section>

          <section className="flex min-w-0 items-center px-6 py-9 sm:px-10 sm:py-11 lg:px-12 xl:px-14">
            <div className="mx-auto w-full max-w-md">
              <div className="mb-8 lg:hidden">
                <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-brand-navy text-white"><PackageCheck className="h-5 w-5 text-brand-orange" /></div>
                <p className="mt-3 text-xs font-bold uppercase tracking-[0.16em] text-brand-orange">ROVEXN account</p>
              </div>
              <div className="mb-7">
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-brand-orange">
                  {mode === 'login' ? 'Welcome back' : mode === 'signup' ? 'Get started' : 'Account verification'}
                </p>
                <h1 className="mt-2 text-2xl font-bold tracking-tight text-primary sm:text-3xl">
                  {mode === 'login' && 'Sign in to your account'}
                  {mode === 'signup' && 'Create your account'}
                  {mode === 'verify' && 'Verify your email'}
                </h1>
                <p className="mt-2 text-sm leading-6 text-secondary">
                  {mode === 'login' && 'Access your shipments, waybills and delivery updates.'}
                  {mode === 'signup' && 'Create an account to book shipments and manage deliveries.'}
                  {mode === 'verify' && `Enter the 8-digit verification code sent to ${email}.`}
                </p>
              </div>

              <AnimatePresence mode="wait">
                {(error || message) && (
                  <motion.div key={error ? 'error' : 'message'} initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }}
                    role={error ? 'alert' : 'status'}
                    className={`mb-5 rounded-lg border px-4 py-3 text-sm leading-5 ${error ? 'border-red-200 bg-red-50 text-red-700' : 'border-emerald-200 bg-emerald-50 text-emerald-700'}`}>
                    {error || message}
                  </motion.div>
                )}
              </AnimatePresence>

              <form onSubmit={handleSubmit} className="space-y-5">
                {mode === 'verify' ? (
                  <div>
                    <label htmlFor="verification-code" className="mb-2 block text-sm font-semibold text-primary">Verification code</label>
                    <input id="verification-code" type="text" inputMode="numeric" autoComplete="one-time-code" minLength={8} maxLength={8} required
                      value={otp} onChange={(event) => setOtp(event.target.value.replace(/\D/g, '').slice(0, 8))}
                      placeholder="00000000"
                      className="h-14 w-full rounded-lg border border-line bg-page text-center font-mono text-xl tracking-[0.45em] text-primary outline-none transition placeholder:text-secondary/50 focus:border-brand-orange focus:ring-4 focus:ring-orange-500/10" />
                    <button type="button" onClick={handleResendCode} disabled={resending}
                      className="mt-3 inline-flex items-center gap-2 text-xs font-semibold text-brand-orange hover:underline disabled:opacity-60">
                      <RefreshCw className={`h-3.5 w-3.5 ${resending ? 'animate-spin' : ''}`} />
                      {resending ? 'Sending code...' : 'Resend verification code'}
                    </button>
                  </div>
                ) : (
                  <>
                    {mode === 'signup' && (
                      <div>
                        <label htmlFor="full-name" className="mb-2 block text-sm font-semibold text-primary">Full name</label>
                        <div className="relative"><User className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-secondary" />
                          <input id="full-name" type="text" autoComplete="name" required maxLength={100} value={fullName}
                            onChange={(event) => setFullName(event.target.value)} placeholder="Your full name" className={inputClass} />
                        </div>
                      </div>
                    )}
                    <div>
                      <label htmlFor="email" className="mb-2 block text-sm font-semibold text-primary">Email address</label>
                      <div className="relative"><Mail className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-secondary" />
                        <input id="email" type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)}
                          placeholder="you@example.com" className={inputClass} />
                      </div>
                    </div>
                    <div>
                      <label htmlFor="password" className="mb-2 block text-sm font-semibold text-primary">Password</label>
                      <div className="relative"><Lock className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-secondary" />
                        <input id="password" type={showPassword ? 'text' : 'password'} autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                          required minLength={6} value={password} onChange={(event) => setPassword(event.target.value)}
                          placeholder="Enter your password" className={`${inputClass} pr-12`} />
                        <button type="button" onClick={() => setShowPassword((visible) => !visible)}
                          aria-label={showPassword ? 'Hide password' : 'Show password'}
                          className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-secondary transition hover:bg-surface hover:text-primary">
                          {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>
                    </div>
                  </>
                )}
                <button type="submit" disabled={submitting}
                  className="group inline-flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-brand-navy px-5 text-sm font-semibold text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60">
                  {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                  {mode === 'login' && 'Sign in'}{mode === 'signup' && 'Create account'}{mode === 'verify' && 'Verify email'}
                  {!submitting && <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />}
                </button>
              </form>

              <div className="mt-7 border-t border-line pt-6 text-center text-sm text-secondary">
                {mode === 'verify' ? (
                  <p>Entered the wrong email? <button type="button" onClick={() => changeMode('signup')} className="font-semibold text-brand-orange hover:underline">Go back</button></p>
                ) : mode === 'login' ? (
                  <p>New to ROVEXN? <button type="button" onClick={() => changeMode('signup')} className="font-semibold text-brand-orange hover:underline">Create an account</button></p>
                ) : (
                  <p>Already registered? <button type="button" onClick={() => changeMode('login')} className="font-semibold text-brand-orange hover:underline">Sign in instead</button></p>
                )}
              </div>
              <p className="mt-7 text-center text-[11px] leading-5 text-secondary">
                Keep your sign-in details private to protect your ROVEXN account.
              </p>
            </div>
          </section>
        </motion.div>
      </main>
    </div>
  );
}
