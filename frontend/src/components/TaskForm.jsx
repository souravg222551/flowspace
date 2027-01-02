import { useState } from 'react';
import { Trash2 } from 'lucide-react';
import Alert from './Alert';
import { errorText } from '../utils/format';
import { COLUMNS } from '../utils/status';

/** Adds a task, or edits one when `task` has an _id. */
export default function TaskForm({ task, onSave, onDelete }) {
  const [form, setForm] = useState({
    title: task.title || '',
    description: task.description || '',
    status: task.status,
    priority: task.priority || 'medium',
    dueDate: task.dueDate?.slice(0, 10) || '',
    estimateMinutes: task.estimateMinutes || 30,
    tags: task.tags?.join(', ') || '',
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const set = (key) => (e) => setForm((all) => ({ ...all, [key]: e.target.value }));

  const run = async (action) => {
    setBusy(true);
    setError('');
    try {
      await action();
    } catch (err) {
      setError(errorText(err));
      setBusy(false);
    }
  };

  const save = (event) => {
    event.preventDefault();
    run(() => onSave({
      ...form,
      title: form.title.trim(),
      description: form.description.trim(),
      dueDate: form.dueDate || null,
      estimateMinutes: Number(form.estimateMinutes),
      tags: form.tags.split(',').map((t) => t.trim()).filter(Boolean),
    }));
  };

  return (
    <form onSubmit={save} className="space-y-4">
      <Alert>{error}</Alert>
      <label className="block font-semibold">Title<input autoFocus required maxLength={200} value={form.title} onChange={set('title')} className="field" /></label>
      <label className="block font-semibold">Details<textarea rows={2} value={form.description} onChange={set('description')} className="field" /></label>
      <div className="grid grid-cols-2 gap-4">
        <label className="font-semibold">Status
          <select value={form.status} onChange={set('status')} className="field">{COLUMNS.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}</select>
        </label>
        <label className="font-semibold">Priority
          <select value={form.priority} onChange={set('priority')} className="field"><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option></select>
        </label>
        <label className="font-semibold">Finish by<input type="date" value={form.dueDate} onChange={set('dueDate')} className="field" /></label>
        <label className="font-semibold">Minutes needed<input type="number" required min="5" max="2400" step="5" value={form.estimateMinutes} onChange={set('estimateMinutes')} className="field" /></label>
      </div>
      <label className="block font-semibold">Tags<input value={form.tags} onChange={set('tags')} placeholder="college, urgent" className="field" /></label>
      <div className="flex gap-3">
        <button disabled={busy || !form.title.trim()} className="btn flex-1">{task._id ? 'Save changes' : 'Add task'}</button>
        {task._id && (
          <button type="button" disabled={busy} onClick={() => window.confirm(`Delete "${task.title}"?`) && run(onDelete)} className="btn-plain text-danger hover:border-danger hover:text-danger"><Trash2 size={18} /> Delete</button>
        )}
      </div>
    </form>
  );
}
