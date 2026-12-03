import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

const DEMO = [
  ['admin@zana.co.ke', 'admin123', 'Admin'],
  ['owner@zana.co.ke', 'owner123', 'Owner'],
  ['renter@zana.co.ke', 'renter123', 'Renter'],
];

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await login(email, password);
      navigate('/');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <h1 className="text-3xl text-parchment">Sign in</h1>
      <p className="mt-2 text-sm text-parchment-dim">
        Rent equipment, list your own, or manage the marketplace.
      </p>

      <form onSubmit={submit} className="mt-8 space-y-4">
        <div>
          <label className="mb-1 block text-sm text-parchment-dim">Email</label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-lg border border-white/15 bg-white/5 px-3 py-2.5 text-parchment outline-none focus:border-gold/60"
          />
        </div>
        <div>
          <label className="mb-1 block text-sm text-parchment-dim">Password</label>
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-lg border border-white/15 bg-white/5 px-3 py-2.5 text-parchment outline-none focus:border-gold/60"
          />
        </div>

        {error && (
          <p className="rounded-lg border border-rose-400/30 bg-rose-400/10 px-3 py-2 text-sm text-rose-300">
            {error}
          </p>
        )}

        <button
          disabled={busy}
          className="w-full rounded-lg bg-gold py-2.5 font-semibold text-ground-deep hover:bg-gold-soft disabled:opacity-50"
        >
          {busy ? 'Signing in…' : 'Sign in'}
        </button>
      </form>

      <div className="mt-8 rounded-xl border border-white/10 bg-white/5 p-4">
        <p className="text-xs uppercase tracking-wide text-parchment-dim">
          Demo accounts
        </p>
        <div className="mt-3 space-y-2">
          {DEMO.map(([e, p, label]) => (
            <button
              key={e}
              onClick={() => {
                setEmail(e);
                setPassword(p);
              }}
              className="flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-left text-sm hover:bg-white/5"
            >
              <span className="text-parchment-dim">
                {label} — {e}
              </span>
              <span className="text-gold-soft">use</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
