import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus } from 'lucide-react';
import Alert from '../components/Alert';
import NeedWorkspace from '../components/NeedWorkspace';
import { getTasks } from '../api/tasks';
import { useWorkspace } from '../context/useWorkspace';
import { errorText, formatDate, localToday, plural } from '../utils/format';
import { COLUMNS } from '../utils/status';

function StatusBar({ tasks }) {
  const counts = COLUMNS.map((column) => ({ ...column, count: tasks.filter((t) => t.status === column.id).length }));
  return (
    <>
      <div className="flex h-3 gap-0.5 overflow-hidden rounded-full bg-paper" aria-hidden="true">
        {counts.filter((c) => c.count > 0).map((c) => <div key={c.id} className={c.bar} style={{ flexGrow: c.count }} />)}
      </div>
      <p className="mt-2 flex flex-wrap gap-x-4 text-sm text-muted">
        {counts.map((c) => (
          <span key={c.id} className="flex items-center gap-1.5"><span className={`size-2.5 rounded-full ${c.bar}`} />{c.count} {c.label.toLowerCase()}</span>
        ))}
      </p>
    </>
  );
}

export default function ProjectsPage() {
  const { loaded, workspace, projects, newProject } = useWorkspace();
  const [tasks, setTasks] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!projects) return undefined;
    let current = true;
    Promise.all(projects.map((p) => getTasks(p._id)))
      .then((results) => current && setTasks(results.flatMap((r) => r.data)))
      .catch((err) => current && setError(errorText(err)));
    return () => { current = false; };
  }, [projects]);

  if (loaded && !workspace) {
    return <NeedWorkspace title="Start with a workspace" text="A workspace holds your projects, notes and files. Make one for college, one for work, or just one for everything." />;
  }
  if (!projects) return <p className="text-muted">Loading...</p>;

  const ids = new Set(projects.map((p) => p._id));
  const shown = (tasks || []).filter((t) => ids.has(t.project));
  const today = localToday();
  const dueNext = shown
    .filter((t) => t.status !== 'done' && t.dueDate)
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
    .slice(0, 6);

  return (
    <>
      <title>Projects | FlowSpace</title>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold">Projects</h1>
        <button onClick={newProject} className="btn"><Plus size={18} /> New project</button>
      </div>
      {error && <div className="mt-4"><Alert>{error}</Alert></div>}

      <div className="mt-6 grid grid-cols-[minmax(0,1fr)] items-start gap-8 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        {projects.length === 0 ? (
          <p className="text-lg text-muted">No projects in {workspace.name} yet. Create one, or paste a message in Plan and your tasks go to an Inbox project.</p>
        ) : (
          <ul className="panel divide-y divide-line">
            {projects.map((project) => {
              const own = shown.filter((t) => t.project === project._id);
              return (
                <li key={project._id}>
                  <Link to={`/project/${project._id}`} className="group block p-5 hover:bg-paper">
                    <span className="flex items-center gap-3">
                      <span className="size-3.5 shrink-0 rounded-full" style={{ backgroundColor: project.color }} />
                      <span className="min-w-0 flex-1 truncate text-lg font-bold group-hover:text-pen">{project.name}</span>
                      {tasks && <span className="text-sm text-muted">{plural(own.length, 'task')}</span>}
                    </span>
                    {own.length > 0 && <div className="mt-3"><StatusBar tasks={own} /></div>}
                  </Link>
                </li>
              );
            })}
          </ul>
        )}

        {dueNext.length > 0 && (
          <section>
            <h2 className="text-xl font-bold">Due next</h2>
            <ul className="mt-2 divide-y divide-line">
              {dueNext.map((task) => (
                <li key={task._id} className="flex items-baseline justify-between gap-4 py-3">
                  <Link to={`/project/${task.project}`} className="min-w-0 font-semibold break-words hover:text-pen hover:underline">{task.title}</Link>
                  <span className={`shrink-0 text-sm ${task.dueDate.slice(0, 10) < today ? 'font-semibold text-danger' : 'text-muted'}`}>{formatDate(task.dueDate)}</span>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </>
  );
}
