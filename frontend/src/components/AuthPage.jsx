import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import Alert from './Alert';
import DayBar from './DayBar';
import Logo from './Logo';
import MarkedText from './MarkedText';
import { useAuth } from '../context/useAuth';
import { errorText } from '../utils/format';

// A real example of what the planner does, for people who have no account yet.
const MESSAGE = 'Hi all, the coding test is on Friday at 10 am. Please register by Wednesday and bring your ID card. Revise arrays and SQL before the test.';
const QUOTES = ['coding test is on Friday', 'register by Wednesday', 'Revise arrays and SQL'];
const WEEK = [
  { day: 'Wed', items: [{ id: 'Register', minutes: 15 }, { id: 'Revise', minutes: 75 }] },
  { day: 'Thu', items: [{ id: 'Revise', minutes: 105 }] },
  { day: 'Fri', items: [{ id: 'Coding test', minutes: 120, isFixed: true }] },
];

function Example() {
  return (
    <section aria-labelledby="example" className="bg-pen-soft px-5 py-10 sm:px-10 lg:flex lg:items-center lg:py-16">
      <div className="mx-auto w-full max-w-lg">
        <h1 id="example" className="text-4xl leading-[1.1] font-extrabold tracking-tight text-balance sm:text-5xl">Paste any message. Get a plan for your day.</h1>
        <p className="mt-8 rounded-lg bg-white p-5 text-lg leading-relaxed"><MarkedText text={MESSAGE} quotes={QUOTES} /></p>
        <div className="mt-6 space-y-2">
          {WEEK.map(({ day, items }) => (
            <div key={day} className="flex items-center gap-3">
              <span className="w-9 font-semibold">{day}</span>
              <div className="min-w-0 flex-1 rounded-md bg-white"><DayBar tall items={items} titleOf={(id) => id} dailyMinutes={120} /></div>
            </div>
          ))}
        </div>
        <p className="mt-6 max-w-prose text-muted">You check every task before it is saved. If you miss a day, the plan moves the work for you.</p>
      </div>
    </section>
  );
}

const TEXT = {
  login: { title: 'Sign in', button: 'Sign in', busy: 'Signing in...', other: 'New here?', link: 'Create an account', to: '/register' },
  register: { title: 'Create your account', button: 'Create account', busy: 'Creating account...', other: 'Already have an account?', link: 'Sign in', to: '/login' },
};

export default function AuthPage({ mode }) {
  const isNew = mode === 'register';
  const text = TEXT[mode];
  const { user, login, register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (key) => (e) => setForm((all) => ({ ...all, [key]: e.target.value }));

  if (user && !busy) return <Navigate to="/planner" replace />;

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      if (isNew) await register(form.name.trim(), form.email, form.password);
      else await login(form.email, form.password);
      navigate('/planner', { replace: true });
    } catch (err) {
      setError(errorText(err));
      setBusy(false);
    }
  };

  return (
    <div className="grid min-h-dvh bg-white lg:grid-cols-2">
      <main className="flex flex-col px-5 py-6 sm:px-10 lg:order-2">
        <Logo />
        <form onSubmit={submit} className="mx-auto my-10 w-full max-w-sm space-y-5 lg:my-auto">
          <h2 className="text-3xl font-bold">{text.title}</h2>
          <Alert>{error}</Alert>
          {isNew && <label className="block font-semibold">Name<input required maxLength={80} autoComplete="name" value={form.name} onChange={set('name')} className="field" /></label>}
          <label className="block font-semibold">Email<input type="email" required autoComplete="email" value={form.email} onChange={set('email')} className="field" /></label>
          <label className="block font-semibold">
            Password
            <input type="password" required minLength={isNew ? 6 : undefined} autoComplete={isNew ? 'new-password' : 'current-password'} value={form.password} onChange={set('password')} className="field" />
            {isNew && <span className="mt-1 block text-sm font-normal text-muted">At least 6 characters</span>}
          </label>
          <button disabled={busy} className="btn w-full">{busy ? text.busy : text.button}</button>
          <p className="text-muted">{text.other} <Link to={text.to} className="font-semibold text-pen underline">{text.link}</Link></p>
        </form>
      </main>
      <Example />
    </div>
  );
}
