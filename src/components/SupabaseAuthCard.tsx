'use client';

import { useState } from 'react';
import { ArrowLeft, Eye, EyeOff, Loader2, Lock, LogIn, MailCheck, UserPlus } from 'lucide-react';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';

interface SupabaseAuthCardProps {
  title?: string;
  subtitle?: string;
  onSuccess?: () => void;
}

type AuthMode = 'login' | 'signup' | 'forgot';

export function SupabaseAuthCard({
  title,
  subtitle,
  onSuccess,
}: SupabaseAuthCardProps) {
  const [mode, setMode] = useState<AuthMode>('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  const supabaseConfigured = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);

    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setErrorMsg(
        'Supabase environment variables are not configured yet. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY.'
      );
      return;
    }

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }

    setIsSubmitting(true);
    try {
      if (mode === 'forgot') {
        const redirectTo =
          typeof window !== 'undefined' ? `${window.location.origin}/auth/callback` : undefined;
        const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, { redirectTo });
        if (error) {
          setErrorMsg(error.message);
        } else {
          setInfoMsg(`If an account exists for ${cleanEmail}, a password reset link has been sent.`);
        }
        return;
      }

      if (mode === 'signup') {
        const cleanName = fullName.trim();
        if (!cleanName) {
          setErrorMsg('Please enter your name.');
          return;
        }
        if (password.length < 6) {
          setErrorMsg('Password must be at least 6 characters.');
          return;
        }

        const { data, error } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
          options: {
            data: { full_name: cleanName },
            emailRedirectTo:
              typeof window !== 'undefined' ? `${window.location.origin}/auth/callback` : undefined,
          },
        });

        if (error) {
          setErrorMsg(error.message);
          return;
        }

        if (!data.session) {
          setInfoMsg('Account created! Check your email to confirm, then sign in.');
          setMode('login');
          return;
        }

        onSuccess?.();
        return;
      }

      const { error } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password,
      });

      if (error) {
        setErrorMsg(
          error.message.includes('Invalid login')
            ? 'Incorrect email or password.'
            : error.message
        );
        return;
      }

      onSuccess?.();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="glass-card p-6">
      <div className="mb-5 flex items-center gap-3">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-teal-300/25 bg-teal-400/15 text-teal-300">
          <Lock className="h-5 w-5" strokeWidth={2.4} />
        </div>
        <div>
          <h2 className="text-xl font-extrabold tracking-tight text-[#F8FAFC]">
            {title ||
              (mode === 'login'
                ? 'Sign in to IronLens'
                : mode === 'signup'
                  ? 'Create IronLens Account'
                  : 'Reset Password')}
          </h2>
          <p className="text-xs font-medium text-[#94A3B8]">
            {subtitle || 'Sync custom workout profiles & logs across all your devices.'}
          </p>
        </div>
      </div>

      {!supabaseConfigured && (
        <div className="mb-4 rounded-2xl border border-[#F39C6B]/35 bg-[#F39C6B]/15 p-3 text-xs font-semibold text-[#FBD9C4]">
          Supabase keys are missing in this environment. Set{' '}
          <code className="text-white">NEXT_PUBLIC_SUPABASE_URL</code> and{' '}
          <code className="text-white">NEXT_PUBLIC_SUPABASE_ANON_KEY</code> to enable
          authentication.
        </div>
      )}

      {mode !== 'forgot' ? (
        <div className="il-segmented-track mb-5 grid grid-cols-2 gap-1">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setErrorMsg(null);
            }}
            className={`min-h-[42px] rounded-full text-xs font-bold transition ${
              mode === 'login'
                ? 'il-segmented-active'
                : 'text-[#94A3B8] hover:text-[#F8FAFC]'
            }`}
          >
            Log In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('signup');
              setErrorMsg(null);
            }}
            className={`min-h-[42px] rounded-full text-xs font-bold transition ${
              mode === 'signup'
                ? 'il-segmented-active'
                : 'text-[#94A3B8] hover:text-[#F8FAFC]'
            }`}
          >
            Sign Up
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => {
            setMode('login');
            setErrorMsg(null);
            setInfoMsg(null);
          }}
          className="mb-4 inline-flex items-center gap-1.5 text-sm font-bold text-teal-300"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Log In
        </button>
      )}

      {errorMsg && (
        <div
          role="alert"
          className="mb-4 rounded-2xl border border-red-400/35 bg-red-500/15 px-3.5 py-2.5 text-xs font-bold text-red-200"
        >
          {errorMsg}
        </div>
      )}

      {infoMsg && (
        <div
          role="status"
          className="mb-4 flex items-start gap-2 rounded-2xl border border-teal-300/30 bg-teal-400/15 px-3.5 py-2.5 text-xs font-bold text-teal-200"
        >
          <MailCheck className="mt-0.5 h-4 w-4 shrink-0 text-teal-300" />
          <span>{infoMsg}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-3.5">
        {mode === 'signup' && (
          <div>
            <label htmlFor="il-fullname" className="mb-1.5 block text-xs font-bold text-[#94A3B8]">
              Your Name
            </label>
            <input
              id="il-fullname"
              type="text"
              required
              autoComplete="name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="e.g., Alex Morgan"
              className="il-input min-h-[48px] w-full px-3.5 text-sm font-semibold"
            />
          </div>
        )}

        <div>
          <label htmlFor="il-email" className="mb-1.5 block text-xs font-bold text-[#94A3B8]">
            Email Address
          </label>
          <input
            id="il-email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="il-input min-h-[48px] w-full px-3.5 text-sm font-semibold"
          />
        </div>

        {mode !== 'forgot' && (
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label htmlFor="il-password" className="text-xs font-bold text-[#94A3B8]">
                Password
              </label>
              {mode === 'login' && (
                <button
                  type="button"
                  onClick={() => {
                    setMode('forgot');
                    setErrorMsg(null);
                    setInfoMsg(null);
                  }}
                  className="text-xs font-bold text-teal-300 hover:underline"
                >
                  Forgot password?
                </button>
              )}
            </div>
            <div className="flex items-stretch gap-2">
              <input
                id="il-password"
                type={showPassword ? 'text' : 'password'}
                required
                minLength={6}
                autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Min. 6 characters"
                className="il-input min-h-[48px] flex-1 px-3.5 text-sm font-semibold"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="il-input flex min-h-[48px] min-w-[48px] items-center justify-center text-[#94A3B8]"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>
        )}

        <button
          type="submit"
          disabled={isSubmitting}
          className="il-btn-primary mt-2 flex min-h-[50px] w-full items-center justify-center gap-2 px-5 text-sm active:scale-98 disabled:opacity-60"
        >
          {isSubmitting ? (
            <Loader2 className="h-5 w-5 animate-spin" />
          ) : mode === 'signup' ? (
            <UserPlus className="h-5 w-5" />
          ) : (
            <LogIn className="h-5 w-5" />
          )}
          <span>
            {isSubmitting
              ? 'Please wait...'
              : mode === 'signup'
                ? 'Create Account'
                : mode === 'forgot'
                  ? 'Send Reset Link'
                  : 'Sign In'}
          </span>
        </button>
      </form>
    </div>
  );
}
