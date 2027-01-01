import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle, CalendarClock, Check, LayoutDashboard, Loader2, LogOut, Quote, Sparkles, X,
} from 'lucide-react';
import { confirmTasks, extractTasks, getPlan, logWork, updatePlannerSettings } from '../api/planner';
import { updateTask } from '../api/tasks';
import { useAuth } from '../context/useAuth';
import { takeSharedText } from '../utils/sharedText';

// The user's own calendar date, not the UTC date.
const localToday = () => {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

const formatDate = (date) =>
  new Date(`${date}T00:00:00`).toLocaleDateString(undefined, {
    weekday: 'short', day: 'numeric', month: 'short',
  });

const formatMinutes = (minutes) => {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return [h && `${h}h`, m && `${m}m`].filter(Boolean).join(' ') || '0m';
};

const errorText = (err) => err.response?.data?.message || 'Cannot reach the server. Please try again.';

const DAILY_OPTIONS = [30, 60, 90, 120, 180, 240, 360, 480];
const inputClass =
  'bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-500';

function Suggestion({ task, onChange, index }) {
  const set = (field) => (e) => onChange({ ...task, [field]: e.target.value });
  return (
    <li className={`rounded-xl border p-4 ${task.selected ? 'border-indigo-500/60 bg-slate-900' : 'border-slate-800 opacity-60'}`}>
      <div className="flex items-start gap-3">
        <input
          type="checkbox"
          checked={task.selected}
          onChange={(e) => onChange({ ...task, selected: e.target.checked })}
          aria-label={`Add ${task.title}`}
          className="mt-3 h-4 w-4 accent-indigo-500"
        />
        <div className="min-w-0 flex-1 space-y-3">
          <input value={task.title} onChange={set('title')} aria-label={`Title of task ${index + 1}`} className={`${inputClass} w-full font-medium`} />
          {task.description && <p className="text-sm text-slate-400">{task.description}</p>}
          <div className="flex flex-wrap gap-3">
            <label className="text-xs text-slate-400">
              {task.isFixed ? 'Happens on' : 'Finish by'}
              <input type="date" value={task.dueDate || ''} onChange={(e) => onChange({ ...task, dueDate: e.target.value, warning: '' })} className={`${inputClass} mt-1 block scheme-dark`} />
            </label>
            <label className="text-xs text-slate-400">
              Minutes needed
              <input type="number" min="5" max="2400" step="5" value={task.estimateMinutes} onChange={set('estimateMinutes')} className={`${inputClass} mt-1 block w-28`} />
            </label>
          </div>
          {task.warning && (
            <p className="flex items-center gap-1.5 text-sm text-amber-400"><AlertTriangle size={14} className="shrink-0" /> {task.warning}</p>
          )}
          {task.sourceQuote && (
            <p className="flex items-start gap-1.5 text-xs text-slate-500"><Quote size={12} className="mt-0.5 shrink-0" /> {task.sourceQuote}</p>
          )}
        </div>
      </div>
    </li>
  );
}

function PlanItem({ item, task, onDone }) {
  const partial = item.minutes < task.estimateMinutes;
  return (
    <li className="flex items-start gap-3 rounded-xl border border-slate-800 bg-slate-900 p-4">
      <button
        onClick={() => onDone(task, item.minutes)}
        aria-label={partial ? `Finish today's part of ${task.title}` : `Mark ${task.title} as done`}
        className="group mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 border-slate-600 hover:border-emerald-400"
      >
        <Check size={14} className="text-transparent group-hover:text-emerald-400" />
      </button>
      <div className="min-w-0 flex-1">
        <p className="font-medium break-words text-white">{task.title}</p>
        {task.description && <p className="mt-0.5 text-sm break-words text-slate-400">{task.description}</p>}
        <p className="mt-1.5 text-xs text-slate-500">
          {formatMinutes(item.minutes)}{partial && ` of ${formatMinutes(task.estimateMinutes)} left`}
          {task.dueDate && ` · ${item.isFixed ? 'on' : 'by'} ${formatDate(task.dueDate)}`}
          {` · ${task.project.name}`}
        </p>
      </div>
      {item.isFixed && <CalendarClock size={16} className="mt-1 shrink-0 text-indigo-400" aria-label="Event" />}
    </li>
  );
}

export default function PlannerPage() {
  const [text, setText] = useState('');
  const [suggestions, setSuggestions] = useState(null);
  const [plan, setPlan] = useState(null);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState(null);
  const { logout } = useAuth();
  const navigate = useNavigate();

  const loadPlan = useCallback(
    () => getPlan(localToday()).then((res) => setPlan(res.data)).catch((err) => setError(errorText(err))),
    []
  );

  useEffect(() => {
    loadPlan();
    takeSharedText().then((shared) => shared && setText(shared));
    // Build a new plan when the user comes back, for example the next morning.
    const onVisible = () => document.visibilityState === 'visible' && loadPlan();
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [loadPlan]);

  const run = async (name, action) => {
    setBusy(name);
    setError('');
    setNotice(null);
    try {
      await action();
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy('');
    }
  };

  const handleExtract = () => run('extract', async () => {
    const res = await extractTasks(text, localToday());
    setSuggestions(res.data.tasks.map((t) => ({ ...t, selected: !t.warning })));
  });

  const handleConfirm = () => run('confirm', async () => {
    const res = await confirmTasks(text, suggestions.filter((t) => t.selected));
    setSuggestions(null);
    setText('');
    setNotice({ text: `${res.data.added} ${res.data.added === 1 ? 'task' : 'tasks'} added to your plan.` });
    await loadPlan();
  });

  const handleWork = (task, minutes) => run('work', async () => {
    const res = await logWork(task.id, minutes, localToday());
    await loadPlan();
    if (minutes > 0) {
      setNotice({
        text: res.data.status === 'done' ? `"${task.title}" is done.` : `Today's part of "${task.title}" is done.`,
        undo: () => handleWork(task, -minutes),
      });
    }
  });

  const handleClear = (task) => run('clear', async () => {
    await updateTask(task.id, { status: 'done' });
    await loadPlan();
  });

  const handleDaily = (dailyMinutes) => run('daily', async () => {
    await updatePlannerSettings({ dailyMinutes });
    await loadPlan();
  });

  const taskById = new Map((plan?.tasks || []).map((t) => [t.id, t]));
  const today = plan?.days.find((d) => d.date === plan.today);
  const upcoming = plan?.days.filter((d) => d.date > plan.today).slice(0, 7) || [];
  const selectedCount = suggestions?.filter((t) => t.selected && t.title.trim()).length || 0;
  const dailyOptions = plan
    ? [...new Set([...DAILY_OPTIONS, plan.dailyMinutes])].sort((a, b) => a - b)
    : [];

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      <header className="sticky top-0 z-10 border-b border-slate-800 bg-slate-950">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-3">
          <h1 className="text-lg font-bold">Flowspace</h1>
          <nav className="flex gap-1">
            <button onClick={() => navigate('/dashboard')} className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-400 hover:bg-slate-800 hover:text-white">
              <LayoutDashboard size={16} /> Dashboard
            </button>
            <button onClick={() => { logout(); navigate('/login'); }} aria-label="Sign out" className="rounded-lg px-3 py-2 text-slate-400 hover:bg-slate-800 hover:text-white">
              <LogOut size={16} />
            </button>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-3xl space-y-8 px-4 py-6">
        {error && <p role="alert" className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-400">{error}</p>}
        {notice && (
          <p role="status" className="flex items-center justify-between gap-3 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-400">
            <span>{notice.text}</span>
            {notice.undo && <button onClick={notice.undo} className="font-medium underline">Undo</button>}
          </p>
        )}

        {suggestions === null ? (
          <section>
            <label htmlFor="message" className="text-xl font-semibold">Paste any message</label>
            <p className="mt-1 text-sm text-slate-400">An email, a WhatsApp notice, meeting notes or a plan from an AI chat.</p>
            <textarea
              id="message"
              rows={5}
              maxLength={8000}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Capgemini test on 12 Jan, 10 am. Register by 8 Jan. Bring your resume and ID card."
              className={`${inputClass} mt-3 w-full px-4 py-3 text-base placeholder-slate-500`}
            />
            <button
              onClick={handleExtract}
              disabled={!text.trim() || busy === 'extract'}
              className="mt-2 flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 font-medium hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
            >
              {busy === 'extract' ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />}
              {busy === 'extract' ? 'Reading...' : 'Find tasks'}
            </button>
          </section>
        ) : (
          <section>
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-semibold">Check before adding</h2>
              <button onClick={() => setSuggestions(null)} aria-label="Go back to the message" className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-white"><X size={18} /></button>
            </div>
            {suggestions.length === 0 ? (
              <p className="mt-3 text-slate-400">No tasks found in this message.</p>
            ) : (
              <>
                <ul className="mt-3 space-y-3">
                  {suggestions.map((task, i) => (
                    <Suggestion key={i} index={i} task={task} onChange={(next) => setSuggestions((all) => all.map((t, j) => (j === i ? next : t)))} />
                  ))}
                </ul>
                <button
                  onClick={handleConfirm}
                  disabled={selectedCount === 0 || busy === 'confirm'}
                  className="mt-4 w-full rounded-lg bg-indigo-600 px-5 py-2.5 font-medium hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
                >
                  Add {selectedCount} {selectedCount === 1 ? 'task' : 'tasks'}
                </button>
              </>
            )}
          </section>
        )}

        {plan && (
          <>
            {(plan.late.length > 0 || plan.missed.length > 0) && (
              <section className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4">
                <h2 className="flex items-center gap-2 font-semibold text-amber-400"><AlertTriangle size={16} /> Needs attention</h2>
                <ul className="mt-2 space-y-1 text-sm text-slate-300">
                  {plan.late.map((t) => (
                    <li key={t.id}>
                      {taskById.get(t.id).title}: {t.alreadyOverdue ? `was due ${formatDate(t.dueDate)}` : `will finish ${t.daysLate} ${t.daysLate === 1 ? 'day' : 'days'} late`}
                    </li>
                  ))}
                  {plan.missed.map((t) => (
                    <li key={t.id} className="flex flex-wrap items-center gap-x-3">
                      <span>{taskById.get(t.id).title}: was on {formatDate(t.date)}</span>
                      <button onClick={() => handleClear(taskById.get(t.id))} className="text-amber-400 underline">Clear</button>
                    </li>
                  ))}
                </ul>
                {plan.suggestedDailyMinutes && (
                  <button onClick={() => handleDaily(plan.suggestedDailyMinutes)} className="mt-3 rounded-lg bg-amber-500 px-4 py-2 text-sm font-medium text-slate-950 hover:bg-amber-400">
                    Plan {formatMinutes(plan.suggestedDailyMinutes)} a day to meet every deadline
                  </button>
                )}
              </section>
            )}

            <section>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-xl font-semibold">Today</h2>
                <label className="flex items-center gap-2 text-sm text-slate-400">
                  Free time a day
                  <select value={plan.dailyMinutes} onChange={(e) => handleDaily(Number(e.target.value))} className={inputClass}>
                    {dailyOptions.map((m) => <option key={m} value={m}>{formatMinutes(m)}</option>)}
                  </select>
                </label>
              </div>
              {today ? (
                <ul className="mt-3 space-y-2">
                  {today.items.map((item) => <PlanItem key={item.id} item={item} task={taskById.get(item.id)} onDone={handleWork} />)}
                </ul>
              ) : (
                <p className="mt-3 rounded-xl border border-dashed border-slate-800 p-6 text-center text-slate-400">{plan.workedToday > 0 ? 'You finished today\'s plan.' : 'Nothing planned for today.'}</p>
              )}
            </section>

            {upcoming.length > 0 && (
              <section>
                <h2 className="text-xl font-semibold">Next days</h2>
                <ul className="mt-3 divide-y divide-slate-800">
                  {upcoming.map((day) => (
                    <li key={day.date} className="flex gap-4 py-3 text-sm">
                      <span className="w-24 shrink-0 text-slate-400">{formatDate(day.date)}</span>
                      <span className="min-w-0 flex-1 break-words">{day.items.map((i) => taskById.get(i.id).title).join(', ')}</span>
                      <span className={`shrink-0 ${day.usedMinutes > plan.dailyMinutes ? 'text-amber-400' : 'text-slate-500'}`}>{formatMinutes(day.usedMinutes)}</span>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </>
        )}
      </main>
    </div>
  );
}
