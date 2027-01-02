import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  closestCorners, DndContext, DragOverlay, KeyboardSensor, MouseSensor, TouchSensor, useDroppable, useSensor, useSensors,
} from '@dnd-kit/core';
import { arrayMove, SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { ArrowLeft, GripVertical, Loader2, Plus, Sparkles } from 'lucide-react';
import Alert from '../components/Alert';
import Modal from '../components/Modal';
import TaskForm from '../components/TaskForm';
import { generateTaskBreakdown } from '../api/ai';
import { getProject } from '../api/projects';
import { createTask, deleteTask, getTasks, updateTask } from '../api/tasks';
import { errorText, formatDate, formatMinutes, localToday } from '../utils/format';
import { COLUMNS } from '../utils/status';

function TaskCard({ task, onOpen }) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id: task._id });
  const overdue = task.status !== 'done' && task.dueDate && task.dueDate.slice(0, 10) < localToday();

  return (
    <li ref={setNodeRef} style={{ transform: CSS.Transform.toString(transform), transition }} className={`panel flex ${isDragging ? 'opacity-40' : ''}`}>
      <button ref={setActivatorNodeRef} {...attributes} {...listeners} aria-label={`Move ${task.title}`} className="flex w-9 shrink-0 cursor-grab touch-none items-center justify-center rounded-l-lg text-[#8b92ad] hover:bg-pen-soft hover:text-pen">
        <GripVertical size={18} />
      </button>
      <button onClick={() => onOpen(task)} className="min-w-0 flex-1 rounded-r-lg py-3 pr-3 text-left hover:text-pen">
        <span className={`block leading-snug font-semibold break-words ${task.status === 'done' ? 'text-muted line-through' : ''}`}>{task.title}</span>
        {task.description && <span className="mt-1 line-clamp-2 text-sm text-muted">{task.description}</span>}
        <span className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
          {task.priority === 'high' && task.status !== 'done' && <mark className="font-semibold text-ink">High priority</mark>}
          {task.dueDate && <span className={overdue ? 'font-semibold text-danger' : ''}>{overdue ? 'Was due' : task.isFixed ? 'On' : 'By'} {formatDate(task.dueDate)}</span>}
          <span>{formatMinutes(task.estimateMinutes || 30)}</span>
          {task.tags?.map((tag) => <span key={tag}>#{tag}</span>)}
        </span>
      </button>
    </li>
  );
}

function Column({ column, tasks, onAdd, onOpen }) {
  const { setNodeRef, isOver } = useDroppable({ id: column.id });
  return (
    <section aria-label={column.label} ref={setNodeRef} className={`rounded-lg p-1 ${isOver ? 'bg-pen-soft' : ''}`}>
      <div className="flex items-center gap-2 px-1">
        <span className={`size-3 rounded-full ${column.bar}`} />
        <h2 className="flex-1 text-lg font-bold">{column.label} <span className="font-normal text-muted">{tasks.length}</span></h2>
        <button onClick={() => onAdd(column.id)} aria-label={`Add a task to ${column.label}`} className="btn-icon"><Plus size={20} /></button>
      </div>
      <SortableContext items={tasks.map((t) => t._id)} strategy={verticalListSortingStrategy}>
        <ul className="mt-1 min-h-16 space-y-2">
          {tasks.map((task) => <TaskCard key={task._id} task={task} onOpen={onOpen} />)}
        </ul>
      </SortableContext>
    </section>
  );
}

function BreakdownForm({ onCreate }) {
  const [goal, setGoal] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      await onCreate(goal.trim());
    } catch (err) {
      setError(errorText(err));
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <p className="text-muted">Describe a goal. AI adds 5 tasks for it to this project.</p>
      <Alert>{error}</Alert>
      <label className="block font-semibold">Your goal<textarea autoFocus required rows={3} maxLength={2000} value={goal} onChange={(e) => setGoal(e.target.value)} placeholder="Build a login page with email and Google sign-in" className="field" /></label>
      <button disabled={busy || !goal.trim()} className="btn w-full">{busy ? <Loader2 size={18} className="animate-spin" /> : <Sparkles size={18} />}{busy ? 'Making tasks...' : 'Make 5 tasks'}</button>
    </form>
  );
}

function Board({ projectId }) {
  const [project, setProject] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [error, setError] = useState('');
  const [dragging, setDragging] = useState(null);
  const [openTask, setOpenTask] = useState(null);
  const [showBreakdown, setShowBreakdown] = useState(false);

  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 150, tolerance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  useEffect(() => {
    Promise.all([getProject(projectId), getTasks(projectId)])
      .then(([projectRes, tasksRes]) => {
        setProject(projectRes.data);
        setTasks(tasksRes.data);
      })
      .catch((err) => setError(errorText(err)));
  }, [projectId]);

  const inColumn = (status) => tasks.filter((t) => t.status === status).sort((a, b) => a.order - b.order);

  const handleDragEnd = async ({ active, over }) => {
    setDragging(null);
    const task = tasks.find((t) => t._id === active.id);
    if (!task || !over || active.id === over.id) return;

    const overTask = tasks.find((t) => t._id === over.id);
    const status = overTask ? overTask.status : over.id;
    const before = tasks;

    // Put the task in its new place, then number that column again.
    let column = inColumn(status);
    if (status === task.status) {
      if (!overTask) return;
      column = arrayMove(column, column.findIndex((t) => t._id === task._id), column.findIndex((t) => t._id === over.id));
    } else {
      const place = overTask ? column.findIndex((t) => t._id === over.id) : column.length;
      column = column.toSpliced(place, 0, { ...task, status });
    }
    const numbered = column.map((t, order) => ({ ...t, order }));
    const changed = numbered.filter((t) => {
      const old = before.find((b) => b._id === t._id);
      return old.order !== t.order || old.status !== t.status;
    });

    setError('');
    setTasks((all) => all.map((t) => numbered.find((n) => n._id === t._id) || t));
    try {
      await Promise.all(changed.map((t) => updateTask(t._id, { status: t.status, order: t.order })));
    } catch (err) {
      setTasks(before);
      setError(errorText(err));
    }
  };

  const saveTask = async (values) => {
    if (openTask._id) {
      const res = await updateTask(openTask._id, values);
      setTasks((all) => all.map((t) => (t._id === res.data._id ? res.data : t)));
    } else {
      const res = await createTask({ ...values, project: projectId });
      setTasks((all) => [...all, res.data]);
    }
    setOpenTask(null);
  };

  const removeTask = async () => {
    await deleteTask(openTask._id);
    setTasks((all) => all.filter((t) => t._id !== openTask._id));
    setOpenTask(null);
  };

  const breakDown = async (goal) => {
    const { data } = await generateTaskBreakdown(goal);
    // One at a time, so the tasks keep their order on the board.
    for (const task of data.tasks) {
      const res = await createTask({ ...task, project: projectId, status: 'todo' });
      setTasks((all) => [...all, res.data]);
    }
    setShowBreakdown(false);
  };

  return (
    <>
      <title>{`${project?.name || 'Project'} | FlowSpace`}</title>
      <Link to="/projects" className="-ml-2 inline-flex items-center gap-2 rounded-md px-2 py-2 font-semibold text-pen"><ArrowLeft size={18} /> Projects</Link>
      {project && (
        <div className="mt-1 flex flex-wrap items-center justify-between gap-3">
          <h1 className="flex min-w-0 items-center gap-3 text-3xl font-bold">
            <span className="size-4 shrink-0 rounded-full" style={{ backgroundColor: project.color }} />
            <span className="min-w-0 break-words">{project.name}</span>
          </h1>
          <div className="flex flex-wrap gap-3">
            <button onClick={() => setShowBreakdown(true)} className="btn-plain"><Sparkles size={18} /> Break down a goal</button>
            <button onClick={() => setOpenTask({ status: 'todo' })} className="btn"><Plus size={18} /> Add task</button>
          </div>
        </div>
      )}
      {error && <div className="mt-4"><Alert>{error}</Alert></div>}
      {!project && !error && <p className="mt-4 text-muted">Loading...</p>}

      {project && (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCorners}
          onDragStart={({ active }) => setDragging(tasks.find((t) => t._id === active.id))}
          onDragCancel={() => setDragging(null)}
          onDragEnd={handleDragEnd}
        >
          <div className="mt-6 grid grid-cols-[minmax(0,1fr)] items-start gap-6 md:grid-cols-3 md:gap-4">
            {COLUMNS.map((column) => (
              <Column key={column.id} column={column} tasks={inColumn(column.id)} onAdd={(status) => setOpenTask({ status })} onOpen={setOpenTask} />
            ))}
          </div>
          <DragOverlay>{dragging && <div className="panel border-pen py-3 pr-3 pl-9 font-semibold shadow-lg">{dragging.title}</div>}</DragOverlay>
        </DndContext>
      )}

      {openTask && (
        <Modal title={openTask._id ? 'Edit task' : 'Add task'} onClose={() => setOpenTask(null)}>
          <TaskForm task={openTask} onSave={saveTask} onDelete={removeTask} />
        </Modal>
      )}
      {showBreakdown && (
        <Modal title="Break down a goal" onClose={() => setShowBreakdown(false)}>
          <BreakdownForm onCreate={breakDown} />
        </Modal>
      )}
    </>
  );
}

// The key starts a fresh board when people move from one project to another.
export default function ProjectBoard() {
  const { projectId } = useParams();
  return <Board key={projectId} projectId={projectId} />;
}
