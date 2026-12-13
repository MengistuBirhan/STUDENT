import { useState } from 'react';
import { ArrowLeft, Eye, EyeOff, Lock, Phone } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { linkError } from '@/lib/recovery';
import AuthShell from '@/components/AuthShell';
import { loginEmail } from '@/lib/phone';

const input = 'w-full pl-10 pr-3 py-3 rounded-xl border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent';

interface Props {
  noAccess?: boolean;
  onSignOut?: () => void;
  /** back to the public home page */
  onBack?: () => void;
}

export default function Login({ noAccess, onSignOut, onBack }: Props) {
  const [mode, setMode] = useState<'in' | 'forgot'>('in');
  const [email, setEmail] = useState(''); // phone number or e-mail
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [ok, setOk] = useState(false);
  const [msg, setMsg] = useState<string | null>(linkError ? 'That email link is invalid or has expired. Please request a new one.' : null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    setOk(false);
    const id = loginEmail(email);
    if (!id) {
      setMsg('Enter the phone number the school registered, or your email.');
    } else if (mode === 'forgot') {
      if (!email.includes('@')) {
        // phone logins have no mailbox: the administrator sets a new password
        setMsg('Please ask the school administrator to reset your password. They will give you a new one.');
      } else {
        const redirectTo = window.location.origin;
        const { error } = await supabase.auth.resetPasswordForEmail(id, { redirectTo });
        // the same answer whether or not the address has an account
        setOk(!error);
        setMsg(error ? 'Could not send the email. Please wait a few minutes and try again.' : 'If this email has an account, a reset link has been sent. Check your inbox and spam folder.');
      }
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email: id, password });
      if (error) setMsg('Incorrect phone number/email or password.');
    }
    setBusy(false);
  }

  const title = mode === 'forgot' ? 'Forgot your password?' : 'Sign in';
  const sub = mode === 'forgot' ? 'Administrators: we email you a reset link. Teachers, students and parents: ask the school administrator.' : 'Administrators sign in with their email. Teachers, students and parents use the phone number registered by the school and the password the school gave them.';
  const accent = 'bg-teal-600 hover:bg-teal-500 shadow-teal-600/25';
  const link = 'text-teal-700';

  return (
    <AuthShell>
      <form onSubmit={submit} className="bg-white rounded-2xl shadow-xl border border-slate-200 p-7 space-y-4">
        <div>
          <div className={`w-11 h-11 rounded-xl flex items-center justify-center mb-3 bg-teal-50 text-teal-600`}>
            <Lock className="w-5 h-5" />
          </div>
          <h1 className="text-xl font-bold text-slate-900">{title}</h1>
          <p className="text-sm text-slate-500 mt-0.5">{sub}</p>
        </div>

        {noAccess && (
          <p className="text-sm bg-amber-50 border border-amber-200 text-amber-800 rounded-xl p-3">
            Your account has no access yet. Please ask the school administrator to activate it.
            {onSignOut && <button type="button" onClick={onSignOut} className="block mt-2 font-semibold underline">Sign out</button>}
          </p>
        )}

        {!noAccess && (
          <>
            <div className="relative"><Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" /><input className={input} type="text" inputMode="email" placeholder="Phone number or email" required autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} /></div>
            {mode !== 'forgot' && (
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input className={`${input} pr-11`} type={show ? 'text' : 'password'} placeholder="Password (min 6 characters)" minLength={6} required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
                <button type="button" onClick={() => setShow((v) => !v)} aria-label={show ? 'Hide password' : 'Show password'} className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700">
                  {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            )}
            {mode === 'in' && <button type="button" onClick={() => { setMode('forgot'); setMsg(null); }} className={`block ml-auto text-sm font-semibold ${link}`}>Forgot password?</button>}
            {msg && <p role="status" className={`text-sm rounded-lg px-3 py-2 ${ok ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>{msg}</p>}
            <button disabled={busy} className={`w-full py-3 rounded-xl text-white text-sm font-semibold shadow-lg transition disabled:opacity-50 ${accent}`}>
              {busy ? 'Please wait…' : mode === 'in' ? 'Sign in' : 'Continue'}
            </button>
            {mode === 'forgot' && (
              <button type="button" onClick={() => { setMode('in'); setMsg(null); }} className="w-full flex items-center justify-center gap-1.5 text-sm text-slate-500 hover:text-slate-800"><ArrowLeft className="w-4 h-4" />Back to sign in</button>
            )}
          </>
        )}
      </form>
      {onBack && <button type="button" onClick={onBack} className="mt-4 w-full flex items-center justify-center gap-1.5 text-sm text-slate-500 hover:text-slate-800"><ArrowLeft className="w-4 h-4" />Back to home page</button>}
    </AuthShell>
  );
}
