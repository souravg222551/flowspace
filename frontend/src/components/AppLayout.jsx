import { Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Archive, CalendarCheck, FileText, FolderKanban, LogOut, Plus } from 'lucide-react';
import Alert from './Alert';
import Logo from './Logo';
import Modal from './Modal';
import { createProject, getProjects } from '../api/projects';
import { createWorkspace, getWorkspaces } from '../api/workspaces';
import { useAuth } from '../context/useAuth';
import { WorkspaceContext } from '../context/useWorkspace';
import { errorText } from '../utils/format';

const PAGES = [
  { to: '/planner', label: 'Plan', icon: CalendarCheck },
  { to: '/projects', label: 'Projects', icon: FolderKanban },
  { to: '/notes', label: 'Notes', icon: FileText },
  { to: '/vault', label: 'Vault', icon: Archive },
];
const COLORS = ['#2a3ec0', '#7a3fb5', '#c2347a', '#c26a00', '#19744a', '#0b7285', '#b3261e', '#555b78'];

function NameForm({ label, placeholder, button, withColor, onSave }) {
  const [name, setName] = useState('');
  const [color, setColor] = useState(COLORS[0]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const save = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      await onSave(name.trim(), color);
    } catch (err) {
      setError(errorText(err));
      setBusy(false);
    }
  };

  return (
    <form onSubmit={save} className="space-y-4">
      <Alert>{error}</Alert>
      <label className="block font-semibold">{label}<input autoFocus required maxLength={80} value={name} onChange={(e) => setName(e.target.value)} placeholder={placeholder} className="field" /></label>
      {withColor && (
        <fieldset>
          <legend className="mb-2 font-semibold">Colour</legend>
          <div className="flex flex-wrap gap-3">
            {COLORS.map((c, i) => (
              <label key={c} className="size-8 cursor-pointer rounded-full has-checked:outline-2 has-checked:outline-offset-2 has-checked:outline-ink has-focus-visible:outline-2 has-focus-visible:outline-pen" style={{ backgroundColor: c }}>
                <input type="radio" name="color" value={c} checked={color === c} onChange={() => setColor(c)} className="sr-only" aria-label={`Colour ${i + 1}`} />
              </label>
            ))}
          </div>
        </fieldset>
      )}
      <button disabled={busy || !name.trim()} className="btn w-full">{busy ? 'Creating...' : button}</button>
    </form>
  );
}

const sideLink = ({ isActive }) =>
  `flex items-center gap-3 rounded-md px-3 py-2.5 font-semibold ${isActive ? 'bg-pen-soft text-pen' : 'text-muted hover:bg-paper hover:text-ink'}`;
const tabLink = ({ isActive }) =>
  `flex flex-1 flex-col items-center gap-0.5 border-t-2 py-2 text-xs font-semibold ${isActive ? 'border-pen text-pen' : 'border-transparent text-muted'}`;

export default function AppLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const inProject = useLocation().pathname.startsWith('/project/');
  const [workspaces, setWorkspaces] = useState(null);
  const [workspaceId, setWorkspaceId] = useState(() => localStorage.getItem('workspace') || '');
  const [projects, setProjects] = useState(null);
  const [dialog, setDialog] = useState('');
  const [error, setError] = useState('');

  const workspace = workspaces?.find((w) => w._id === workspaceId) || workspaces?.[0] || null;
  const currentId = workspace?._id;

  const loadWorkspaces = useCallback(
    () => getWorkspaces().then((res) => setWorkspaces(res.data)).catch((err) => setError(errorText(err))),
    []
  );
  const loadProjects = useCallback(
    () => currentId && getProjects(currentId).then((res) => setProjects(res.data)).catch((err) => setError(errorText(err))),
    [currentId]
  );

  useEffect(() => { loadWorkspaces(); }, [loadWorkspaces]);
  useEffect(() => { loadProjects(); }, [loadProjects]);

  const choose = useCallback((id) => {
    localStorage.setItem('workspace', id);
    setProjects(null);
    setWorkspaceId(id);
  }, []);

  const value = useMemo(() => ({
    loaded: workspaces !== null,
    workspace,
    projects,
    newProject: () => setDialog('project'),
    newWorkspace: () => setDialog('workspace'),
    // The planner can create an Inbox project, and the first workspace too.
    refresh: () => Promise.all([loadWorkspaces(), loadProjects()]),
  }), [workspaces, workspace, projects, loadWorkspaces, loadProjects]);

  const addWorkspace = async (name) => {
    const res = await createWorkspace({ name });
    setWorkspaces((all) => [res.data, ...(all || [])]);
    choose(res.data._id);
    setDialog('');
  };

  const addProject = async (name, color) => {
    const res = await createProject({ name, color, workspace: currentId });
    setProjects((all) => [res.data, ...(all || [])]);
    setDialog('');
    navigate(`/project/${res.data._id}`);
  };

  const signOut = () => {
    logout();
    navigate('/login');
  };

  const workspacePicker = workspaces?.length > 1 && (
    <select aria-label="Workspace" value={currentId} onChange={(e) => choose(e.target.value)} className="min-w-0 flex-1 truncate rounded-md border border-line bg-white px-2 py-2 font-semibold">
      {workspaces.map((w) => <option key={w._id} value={w._id}>{w.name}</option>)}
    </select>
  );

  return (
    <WorkspaceContext value={value}>
      <div className="min-h-dvh lg:grid lg:grid-cols-[15rem_minmax(0,1fr)]">
        <aside className="sticky top-0 hidden h-dvh flex-col border-r border-line bg-white p-3 lg:flex">
          <div className="px-3 py-3"><Logo /></div>
          <nav aria-label="Main" className="mt-3 space-y-1">
            {PAGES.map((page) => <NavLink key={page.to} to={page.to} className={sideLink}><page.icon size={20} /> {page.label}</NavLink>)}
          </nav>

          <div className="mt-6 flex items-center gap-1 pl-3">
            {workspacePicker || <h2 className="min-w-0 flex-1 truncate font-bold">{workspace?.name || 'Workspace'}</h2>}
            <button onClick={() => setDialog('workspace')} aria-label="New workspace" title="New workspace" className="btn-icon"><Plus size={18} /></button>
          </div>
          <div className="mt-1 min-h-0 flex-1 overflow-y-auto">
            {projects?.map((p) => (
              <NavLink key={p._id} to={`/project/${p._id}`} className={sideLink}>
                <span className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: p.color }} />
                <span className="truncate">{p.name}</span>
              </NavLink>
            ))}
            {workspace && (
              <button onClick={() => setDialog('project')} className="flex w-full items-center gap-2 rounded-md px-3 py-2.5 text-left font-semibold text-pen hover:bg-paper"><Plus size={16} /> New project</button>
            )}
          </div>

          <div className="flex items-center gap-2 border-t border-line pt-3 pl-3">
            <span className="min-w-0 flex-1 truncate font-semibold">{user.name}</span>
            <button onClick={signOut} aria-label="Sign out" title="Sign out" className="btn-icon"><LogOut size={18} /></button>
          </div>
        </aside>

        <div className="min-w-0 pb-20 lg:pb-0">
          <header className="flex items-center justify-between gap-3 border-b border-line bg-white px-4 py-2 lg:hidden">
            <Logo />
            <div className="flex min-w-0 items-center gap-1">
              {workspacePicker}
              <button onClick={signOut} aria-label="Sign out" className="btn-icon"><LogOut size={18} /></button>
            </div>
          </header>
          <main className="mx-auto max-w-6xl px-4 py-6 lg:px-8 lg:py-8">
            {error && <div className="mb-4"><Alert>{error}</Alert></div>}
            <Suspense fallback={<p className="text-muted">Loading...</p>}><Outlet /></Suspense>
          </main>
        </div>

        <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-20 flex border-t border-line bg-white pb-[env(safe-area-inset-bottom)] lg:hidden">
          {PAGES.map((page) => <NavLink key={page.to} to={page.to} className={({ isActive }) => tabLink({ isActive: isActive || (inProject && page.to === '/projects') })}><page.icon size={22} /> {page.label}</NavLink>)}
        </nav>
      </div>

      {dialog === 'workspace' && (
        <Modal title="New workspace" onClose={() => setDialog('')}>
          <NameForm label="Name" placeholder="College, Freelance work, Home" button="Create workspace" onSave={addWorkspace} />
        </Modal>
      )}
      {dialog === 'project' && (
        <Modal title="New project" onClose={() => setDialog('')}>
          <NameForm label="Name" placeholder="Placement preparation" button="Create project" withColor onSave={addProject} />
        </Modal>
      )}
    </WorkspaceContext>
  );
}
