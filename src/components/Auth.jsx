import { useState } from 'react';
import { useAuth } from '../AuthContext.jsx';

export default function Auth() {
  const { login, register } = useAuth();
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const isLogin = mode === 'login';
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const switchMode = () => {
    setMode(isLogin ? 'register' : 'login');
    setError('');
  };

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await (isLogin ? login({ email: form.email, password: form.password }) : register(form));
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <div className="auth">
      <aside className="auth-side">
        <div className="brand light">
          <span className="mark">CM</span>
          <span>Client Manager</span>
        </div>
        <div>
          <h1>Know who owes you, and get paid sooner.</h1>
          <p>Keep every client’s details and pending payments in one place, and send a dues reminder in one click.</p>
        </div>
        <small>Your clients are private to your account.</small>
      </aside>

      <main className="auth-main">
        <form className="auth-card" onSubmit={submit}>
          <h2>{isLogin ? 'Log in' : 'Create your account'}</h2>
          <p className="sub">{isLogin ? 'Welcome back. Enter your details to continue.' : 'It takes less than a minute.'}</p>

          {!isLogin && (
            <label>Full name
              <input value={form.name} onChange={set('name')} required autoFocus autoComplete="name" />
            </label>
          )}
          <label>Email
            <input type="email" value={form.email} onChange={set('email')} required autoFocus={isLogin} autoComplete="email" />
          </label>
          <label>Password
            <input
              type="password"
              value={form.password}
              onChange={set('password')}
              required
              minLength={isLogin ? undefined : 8}
              autoComplete={isLogin ? 'current-password' : 'new-password'}
            />
            {!isLogin && <span className="hint">At least 8 characters</span>}
          </label>

          {error && <p className="form-error" role="alert">{error}</p>}

          <button className="btn primary big" disabled={busy}>
            {busy ? 'Please wait…' : isLogin ? 'Log in' : 'Create account'}
          </button>

          <p className="switch">
            {isLogin ? 'New here?' : 'Already have an account?'}{' '}
            <button type="button" className="link" onClick={switchMode}>
              {isLogin ? 'Create an account' : 'Log in'}
            </button>
          </p>
        </form>
      </main>
    </div>
  );
}
