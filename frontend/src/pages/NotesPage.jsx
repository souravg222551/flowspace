import { useEffect, useState } from 'react';
import { ArrowLeft, Pin, Plus, Trash2 } from 'lucide-react';
import Alert from '../components/Alert';
import NeedWorkspace from '../components/NeedWorkspace';
import NoteEditor from '../components/NoteEditor';
import { createNote, deleteNote, getNotes, updateNote } from '../api/notes';
import { useWorkspace } from '../context/useWorkspace';
import { errorText, formatDate } from '../utils/format';

function Notes({ workspaceId }) {
  const [notes, setNotes] = useState(null);
  const [openId, setOpenId] = useState('');
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    getNotes(workspaceId).then((res) => setNotes(res.data)).catch((err) => setError(errorText(err)));
  }, [workspaceId]);

  const change = (id, changes) => setNotes((all) => all.map((n) => (n._id === id ? { ...n, ...changes } : n)));

  const run = async (action) => {
    setError('');
    try {
      await action();
    } catch (err) {
      setError(errorText(err));
    }
  };

  const add = () => run(async () => {
    const res = await createNote({ workspace: workspaceId });
    setNotes((all) => [res.data, ...all]);
    setOpenId(res.data._id);
  });

  const pin = (note) => run(async () => {
    await updateNote(note._id, { isPinned: !note.isPinned });
    change(note._id, { isPinned: !note.isPinned });
  });

  const remove = (note) => window.confirm(`Delete "${note.title || 'Untitled'}"?`) && run(async () => {
    await deleteNote(note._id);
    setOpenId('');
    setNotes((all) => all.filter((n) => n._id !== note._id));
  });

  const open = notes?.find((n) => n._id === openId);
  const shown = (notes || [])
    .filter((n) => n.title.toLowerCase().includes(search.toLowerCase()))
    .sort((a, b) => b.isPinned - a.isPinned);

  return (
    <>
      <title>Notes | FlowSpace</title>
      <div className={`flex items-center justify-between gap-3 ${open ? 'max-lg:hidden' : ''}`}>
        <h1 className="text-3xl font-bold">Notes</h1>
        <button onClick={add} disabled={!notes} className="btn"><Plus size={18} /> New note</button>
      </div>
      {error && <div className="mt-4"><Alert>{error}</Alert></div>}

      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:mt-6 lg:grid-cols-[17rem_minmax(0,1fr)]">
        {/* On a phone, the list and the open note take turns. */}
        <section aria-label="All notes" className={`max-lg:mt-6 ${open ? 'max-lg:hidden' : ''}`}>
          {notes?.length > 0 && <input type="search" aria-label="Search notes" placeholder="Search notes" value={search} onChange={(e) => setSearch(e.target.value)} className="field mt-0" />}
          {notes?.length === 0 && <p className="text-lg text-muted">No notes yet. Write down an idea, a lecture or a plan.</p>}
          {notes?.length > 0 && shown.length === 0 && <p className="mt-4 text-muted">No note has this title.</p>}
          <ul className="mt-3 space-y-1">
            {shown.map((note) => (
              <li key={note._id}>
                <button onClick={() => setOpenId(note._id)} aria-current={note._id === openId} className={`flex w-full items-start gap-3 rounded-md px-3 py-2.5 text-left ${note._id === openId ? 'bg-pen-soft' : 'hover:bg-white'}`}>
                  <span className="text-xl">{note.emoji}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{note.title || 'Untitled'}</span>
                    <span className="text-sm text-muted">{formatDate(note.updatedAt)}</span>
                  </span>
                  {note.isPinned && <Pin size={16} className="mt-1 shrink-0 fill-pen text-pen" aria-label="Pinned" />}
                </button>
              </li>
            ))}
          </ul>
        </section>

        {open ? (
          <div>
            <div className="mb-2 flex items-center">
              <button onClick={() => setOpenId('')} className="-ml-2 inline-flex items-center gap-2 rounded-md px-2 py-2 font-semibold text-pen lg:hidden"><ArrowLeft size={18} /> Notes</button>
              <button onClick={() => pin(open)} className="btn-icon ml-auto" aria-label={open.isPinned ? 'Unpin note' : 'Pin note'} title={open.isPinned ? 'Unpin' : 'Pin'}><Pin size={18} className={open.isPinned ? 'fill-pen text-pen' : ''} /></button>
              <button onClick={() => remove(open)} className="btn-icon hover:text-danger" aria-label="Delete note" title="Delete"><Trash2 size={18} /></button>
            </div>
            <NoteEditor key={open._id} note={open} onChange={change} />
          </div>
        ) : notes?.length > 0 && <p className="py-3 text-lg text-muted max-lg:hidden">Choose a note to read or edit it.</p>}
      </div>
    </>
  );
}

export default function NotesPage() {
  const { loaded, workspace } = useWorkspace();
  if (!loaded) return <p className="text-muted">Loading...</p>;
  if (!workspace) return <NeedWorkspace title="Notes" text="Create a workspace first. It holds your notes, projects and files." />;
  return <Notes key={workspace._id} workspaceId={workspace._id} />;
}
