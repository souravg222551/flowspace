import { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, ArrowLeft, CalendarClock, Check, Loader2, Sparkles } from 'lucide-react';
import Alert from '../components/Alert';
import DayBar from '../components/DayBar';
import MarkedText from '../components/MarkedText';
import { confirmTasks, extractTasks, getPlan, logWork, updatePlannerSettings } from '../api/planner';
import { updateTask } from '../api/tasks';
import { useWorkspace } from '../context/useWorkspace';
import { errorText, formatDate, formatMinutes, localToday, plural } from '../utils/format';
import { takeSharedText } from '../utils/sharedText';

const DAILY_OPTIONS = [30, 60, 90, 120, 180, 240, 360, 480];

function Suggestion({ task, onChange, index }) {
  const set = (field) => (e) => onChange({ ...task, [field]: e.target.value });
  return (
    <li className={`panel p-4 ${task.selected ? 'border-pen' : ''}`}>
      <div className="flex items-start gap-3">
        <input
          type="checkbox"
          checked={task.selected}
          onChange={(e) => onChange({ ...task, selected: e.target.checked })}
          aria-label={`Add ${task.title}`}
          className="mt-4 size-5 accent-pen"
        />
        <div className="min-w-0 flex-1 space-y-3">
          <input value={task.title} onChange={set('title')} aria-label={`Title of task ${index + 1}`} className="field font-semibold" />
          {task.description && <p className="text-muted">{task.description}</p>}
          <div className="flex flex-wrap gap-3">
            <label className="text-sm font-semibold">
              {task.isFixed ? 'Happens on' : 'Finish by'}
              <input type="date" value={task.dueDate || ''} onChange={(e) => onChange({ ...task, dueDate: e.target.value, warning: '' })} className="field" />
            </label>
            <label className="text-sm font-semibold">
              Minutes needed
              <input type="number" min="5" max="2400" step="5" value={task.estimateMinutes} onChange={set('estimateMinutes')} className="field w-28" />
            </label>
          </div>
          {task.warning && <p className="flex items-start gap-2 font-semibold text-danger"><AlertTriangle size={18} className="mt-0.5 shrink-0" /> {task.warning}</p>}
        </div>
      </div>
    </li>
  );
}

function PlanItem({ item, task, onDone }) {
  const partial = item.minutes < task.estimateMinutes;
  return (
    <li className="flex items-start gap-3 py-4">
      <button
        onClick={() => onDone(task, item.minutes)}
        aria-label={partial ? `Finish today's part of ${task.title}` : `Mark ${task.title} as done`}
        className="group flex size-8 shrink-0 items-center justify-center rounded-md border-2 border-[#8b92ad] bg-white hover:border-ok hover:bg-ok"
      >
        <Check size={18} strokeWidth={3} className="text-transparent group-hover:text-white" />
      </button>
      <div className="min-w-0 flex-1">
        <p className="text-lg leading-snug font-semibold break-words">{task.title}</p>
        {task.description && <p className="mt-0.5 break-words text-muted">{task.description}</p>}
        <p className="mt-1 text-sm text-muted">
          {[
            task.dueDate && `${item.isFixed ? 'On' : 'By'} ${formatDate(task.dueDate)}`,
            partial && `${formatMinutes(task.estimateMinutes)} left in total`,
            `in ${task.project.name}`,
          ].filter(Boolean).join(', ')}
        </p>
      </div>
      <span className="flex shrink-0 items-center gap-1.5 font-semibold tabular-nums">
        {item.isFixed && <CalendarClock size={18} aria-label="Event" />}{formatMinutes(item.minutes)}
      </span>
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
  const { refresh } = useWorkspace();

  const loadPlan = useCallback(
    () => getPlan(localToday()).then((res) => setPlan(res.data)).catch((err) => setError(errorText(err))),
    []
  );

  useEffect(() => {
    loadPlan();
    takeSharedText().then((shared) => {
      if (!shared) return;
      setText(shared);
      document.getElementById('message')?.scrollIntoView({ block: 'center' });
    });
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
    setSuggestions(res.data.tasks.map((t) => ({ ...t, selected: !t.warning || Boolean(t.isMissedDate) })));
  });

  const handleConfirm = () => run('confirm', async () => {
    const res = await confirmTasks(text, suggestions.filter((t) => t.selected));
    setSuggestions(null);
    setText('');
    await Promise.all([loadPlan(), refresh()]);
    setNotice({ text: `${plural(res.data.added, 'task')} added to your plan.` });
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
  const titleOf = (id) => taskById.get(id).title;
  const today = plan?.days.find((d) => d.date === plan.today);
  const upcoming = plan?.days.filter((d) => d.date > plan.today).slice(0, 7) || [];
  const selected = suggestions?.filter((t) => t.selected && t.title.trim()) || [];
  const problems = plan ? plan.late.length + plan.missed.length : 0;
  const dailyOptions = plan ? [...new Set([...DAILY_OPTIONS, plan.dailyMinutes])].sort((a, b) => a - b) : [];

  if (suggestions !== null) {
    return (
      <>
        <title>Check tasks | FlowSpace</title>
        <button onClick={() => setSuggestions(null)} className="-ml-2 inline-flex items-center gap-2 rounded-md px-2 py-2 font-semibold text-pen"><ArrowLeft size={18} /> Back to the message</button>
        <h1 className="mt-2 text-3xl font-bold">{suggestions.length ? 'Check before adding' : 'No tasks found in this message'}</h1>
        {error && <div className="mt-4"><Alert>{error}</Alert></div>}
        <div className="mt-6 grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
          <section aria-label="Your message" className="panel p-5 lg:sticky lg:top-8">
            <p className="max-h-72 overflow-y-auto leading-relaxed break-words whitespace-pre-wrap lg:max-h-[60vh]"><MarkedText text={text} quotes={suggestions.map((t) => t.sourceQuote || '')} /></p>
            {suggestions.some((t) => t.sourceQuote) && <p className="mt-4 border-t border-line pt-3 text-sm text-muted">The marked words are where each task came from.</p>}
          </section>
          {suggestions.length > 0 && (
            <section aria-label="Tasks found">
              <ul className="space-y-3">
                {suggestions.map((task, i) => (
                  <Suggestion key={i} index={i} task={task} onChange={(next) => setSuggestions((all) => all.map((t, j) => (j === i ? next : t)))} />
                ))}
              </ul>
              <button onClick={handleConfirm} disabled={selected.length === 0 || busy === 'confirm'} className="btn mt-4 w-full sm:w-auto">
                Add {plural(selected.length, 'task')}
              </button>
            </section>
          )}
        </div>
      </>
    );
  }

  return (
    <>
      <title>Plan | FlowSpace</title>
      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-8 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div className="space-y-8">
          {error && <Alert>{error}</Alert>}
          {notice && (
            <p role="status" className="flex items-center justify-between gap-3 rounded-md border-l-4 border-ok bg-[#e3f3ea] px-4 py-3 font-semibold text-ok">
              <span>{notice.text}</span>
              {notice.undo && <button onClick={notice.undo} className="underline">Undo</button>}
            </p>
          )}

          {plan ? (
            <section>
              <div className="flex flex-wrap items-end justify-between gap-3">
                <h1 className="text-3xl font-bold">Today <span className="text-xl font-normal text-muted">{formatDate(plan.today)}</span></h1>
                <label className="flex items-center gap-2 text-muted">
                  Free time a day
                  <select value={plan.dailyMinutes} onChange={(e) => handleDaily(Number(e.target.value))} className="rounded-md border border-[#8b92ad] bg-white px-2 py-1.5 font-semibold text-ink">
                    {dailyOptions.map((m) => <option key={m} value={m}>{formatMinutes(m)}</option>)}
                  </select>
                </label>
              </div>
              <div className="mt-4"><DayBar tall items={today?.items || []} titleOf={titleOf} dailyMinutes={plan.dailyMinutes} workedMinutes={plan.workedToday} /></div>
              {today ? (
                <ul className="mt-2 divide-y divide-line">
                  {today.items.map((item) => <PlanItem key={item.id} item={item} task={taskById.get(item.id)} onDone={handleWork} />)}
                </ul>
              ) : (
                <p className="mt-4 text-lg text-muted">{plan.workedToday > 0 ? "You finished today's plan." : 'Nothing is planned for today. Paste a message to add tasks.'}</p>
              )}
            </section>
          ) : !error && <p className="text-muted">Loading your plan...</p>}

          {problems > 0 && (
            <section className="rounded-lg border-l-4 border-danger bg-white p-5">
              <h2 className="flex items-center gap-2 text-xl font-bold text-danger"><AlertTriangle size={20} /> Needs attention</h2>
              <ul className="mt-3 space-y-2">
                {plan.late.map((t) => (
                  <li key={t.id}><strong>{titleOf(t.id)}</strong> {t.alreadyOverdue ? `was due ${formatDate(t.dueDate)}` : `will finish ${plural(t.daysLate, 'day')} late`}</li>
                ))}
                {plan.missed.map((t) => (
                  <li key={t.id} className="flex flex-wrap items-center gap-x-3">
                    <span><strong>{titleOf(t.id)}</strong> was on {formatDate(t.date)}</span>
                    <button onClick={() => handleClear(taskById.get(t.id))} className="font-semibold text-pen underline">Clear</button>
                  </li>
                ))}
              </ul>
              {plan.suggestedDailyMinutes && (
                <button onClick={() => handleDaily(plan.suggestedDailyMinutes)} className="btn mt-4">Plan {formatMinutes(plan.suggestedDailyMinutes)} a day to meet every deadline</button>
              )}
            </section>
          )}
        </div>

        <div className="space-y-8">
          <section className="panel p-5">
            <label htmlFor="message" className="text-xl font-bold">Paste any message</label>
            <p className="mt-1 text-muted">An email, a WhatsApp notice, meeting notes or a plan from an AI chat.</p>
            <textarea
              id="message"
              rows={5}
              maxLength={8000}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Capgemini test on 12 Jan, 10 am. Register by 8 Jan. Bring your resume and ID card."
              className="field mt-3"
            />
            <button onClick={handleExtract} disabled={!text.trim() || busy === 'extract'} className="btn mt-3 w-full">
              {busy === 'extract' ? <Loader2 size={18} className="animate-spin" /> : <Sparkles size={18} />}
              {busy === 'extract' ? 'Reading...' : 'Find tasks'}
            </button>
          </section>

          {upcoming.length > 0 && (
            <section>
              <h2 className="text-xl font-bold">Next days</h2>
              <ul className="mt-3 space-y-4">
                {upcoming.map((day) => (
                  <li key={day.date}>
                    <div className="flex justify-between gap-3">
                      <span className="font-semibold">{formatDate(day.date)}</span>
                      <span className={`tabular-nums ${day.usedMinutes > plan.dailyMinutes ? 'font-semibold text-danger' : 'text-muted'}`}>
                        {day.usedMinutes > plan.dailyMinutes ? `${formatMinutes(day.usedMinutes - plan.dailyMinutes)} too much` : formatMinutes(day.usedMinutes)}
                      </span>
                    </div>
                    <div className="mt-1"><DayBar items={day.items} titleOf={titleOf} dailyMinutes={plan.dailyMinutes} /></div>
                    <p className="mt-1 text-sm break-words text-muted">{day.items.map((i) => titleOf(i.id)).join(', ')}</p>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </div>
    </>
  );
}
