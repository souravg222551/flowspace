import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  DndContext, DragOverlay, PointerSensor, useSensor, useSensors, closestCorners,
  useDroppable,
} from '@dnd-kit/core';
import {
  SortableContext, verticalListSortingStrategy, useSortable, arrayMove,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Plus, ArrowLeft, X, Sparkles, Loader2 } from 'lucide-react';
import { getTasks, createTask, updateTask, deleteTask } from '../api/tasks';
import { getProject, getProjects } from '../api/projects';
import Modal from '../components/Modal';
import Sidebar from '../components/Sidebar';
import { getWorkspaces } from '../api/workspaces';
import { generateTaskBreakdown } from '../api/ai';

const COLUMNS = [
  { id: 'todo', label: 'To Do', color: 'bg-slate-500' },
  { id: 'in-progress', label: 'In Progress', color: 'bg-indigo-500' },
  { id: 'done', label: 'Done', color: 'bg-emerald-500' },
];

const PRIORITY_STYLES = {
  low: 'bg-slate-700 text-slate-300',
  medium: 'bg-amber-900/50 text-amber-400',
  high: 'bg-red-900/50 text-red-400',
};

function TaskCard({ task, onDelete, onClick }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: task._id,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      onClick={() => onClick(task)}
      className="bg-slate-800 border border-slate-700 hover:border-slate-500 rounded-xl p-3.5 cursor-grab active:cursor-grabbing group transition-all"
    >
      <div className="flex items-start justify-between gap-2">
        <p className="text-white text-sm font-medium leading-snug">{task.title}</p>
        <button
          onClick={(e) => { e.stopPropagation(); onDelete(task._id); }}
          className="opacity-0 group-hover:opacity-100 text-slate-600 hover:text-red-400 transition-all flex-shrink-0 mt-0.5"
        >
          <X size={14} />
        </button>
      </div>
      {task.description && (
        <p className="text-slate-500 text-xs mt-1.5 line-clamp-2">{task.description}</p>
      )}
      <div className="flex items-center gap-2 mt-3 flex-wrap">
        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${PRIORITY_STYLES[task.priority]}`}>
          {task.priority}
        </span>
        {task.dueDate && (
          <span className="text-xs text-slate-500">
            {new Date(task.dueDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
          </span>
        )}
        {task.tags?.map((tag) => (
          <span key={tag} className="text-xs bg-slate-700 text-slate-400 px-2 py-0.5 rounded-full">
            {tag}
          </span>
        ))}
      </div>
    </div>
  );
}

// Droppable column wrapper — this is the key fix for drag-drop
function DroppableColumn({ id, children }) {
  const { setNodeRef, isOver } = useDroppable({ id });
  return (
    <div
      ref={setNodeRef}
      className={`flex-1 min-h-32 rounded-xl transition-colors ${isOver ? 'bg-slate-800/50' : ''}`}
    >
      {children}
    </div>
  );
}

function Column({ column, tasks, onAddTask, onDeleteTask, onClickTask }) {
  return (
    <div className="flex flex-col w-72 flex-shrink-0">
      <div className="flex items-center justify-between mb-3 px-1">
        <div className="flex items-center gap-2">
          <div className={`w-2 h-2 rounded-full ${column.color}`} />
          <span className="text-white font-semibold text-sm">{column.label}</span>
          <span className="text-slate-500 text-xs bg-slate-800 px-1.5 py-0.5 rounded-full">
            {tasks.length}
          </span>
        </div>
        <button onClick={() => onAddTask(column.id)} className="text-slate-500 hover:text-white transition-colors">
          <Plus size={16} />
        </button>
      </div>

      <DroppableColumn id={column.id}>
        <div className="space-y-2.5">
          <SortableContext items={tasks.map((t) => t._id)} strategy={verticalListSortingStrategy}>
            {tasks.map((task) => (
              <TaskCard
                key={task._id}
                task={task}
                onDelete={onDeleteTask}
                onClick={onClickTask}
              />
            ))}
          </SortableContext>
        </div>
      </DroppableColumn>

      <button
        onClick={() => onAddTask(column.id)}
        className="mt-3 w-full flex items-center gap-2 px-3 py-2 rounded-lg text-slate-500 hover:text-white hover:bg-slate-800 text-sm transition-colors"
      >
        <Plus size={14} />
        Add task
      </button>
    </div>
  );
}

function ProjectBoard() {
  const { projectId } = useParams();
  const navigate = useNavigate();

  const [project, setProject] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [workspaces, setWorkspaces] = useState([]);
  const [allProjects, setAllProjects] = useState([]);
  const [selectedWorkspace, setSelectedWorkspace] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTask, setActiveTask] = useState(null);

  const [showTaskModal, setShowTaskModal] = useState(false);
  const [taskModalStatus, setTaskModalStatus] = useState('todo');
  const [taskForm, setTaskForm] = useState({ title: '', description: '', priority: 'medium', dueDate: '', tags: '' });
  const [submitting, setSubmitting] = useState(false);

  const [aiGoal, setAiGoal] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [showAiModal, setShowAiModal] = useState(false);
  const [aiError, setAiError] = useState('');

  const [selectedTask, setSelectedTask] = useState(null);

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }));

  useEffect(() => {
    Promise.all([
      getProject(projectId),
      getTasks(projectId),
      getWorkspaces(),
    ]).then(([projectRes, tasksRes, wsRes]) => {
      setProject(projectRes.data);
      setTasks(tasksRes.data);
      setWorkspaces(wsRes.data);
      if (wsRes.data.length > 0) {
        setSelectedWorkspace(wsRes.data[0]);
        getProjects(wsRes.data[0]._id).then((r) => setAllProjects(r.data));
      }
    }).catch(console.error)
      .finally(() => setLoading(false));
  }, [projectId]);

  const getColumnTasks = (status) =>
    tasks.filter((t) => t.status === status).sort((a, b) => a.order - b.order);

  const handleDragStart = (event) => {
    setActiveTask(tasks.find((t) => t._id === event.active.id));
  };

  const handleDragEnd = async (event) => {
    const { active, over } = event;
    setActiveTask(null);
    if (!over) return;

    const draggedTask = tasks.find((t) => t._id === active.id);
    if (!draggedTask) return;

    // Check if dropped on a column directly or on another task
    const overTask = tasks.find((t) => t._id === over.id);
    const newStatus = overTask ? overTask.status : over.id;

    // Validate the new status is a real column
    const validStatuses = COLUMNS.map((c) => c.id);
    if (!validStatuses.includes(newStatus)) return;

    if (draggedTask.status !== newStatus) {
      // Moving to different column
      setTasks((prev) =>
        prev.map((t) => t._id === draggedTask._id ? { ...t, status: newStatus } : t)
      );
      try {
        await updateTask(draggedTask._id, { status: newStatus });
      } catch (err) {
        console.error('Failed to update task status:', err);
        // Revert on failure
        setTasks((prev) =>
          prev.map((t) => t._id === draggedTask._id ? { ...t, status: draggedTask.status } : t)
        );
      }
    } else if (overTask && active.id !== over.id) {
      // Reordering within same column
      const columnTasks = getColumnTasks(draggedTask.status);
      const oldIndex = columnTasks.findIndex((t) => t._id === active.id);
      const newIndex = columnTasks.findIndex((t) => t._id === over.id);
      const reordered = arrayMove(columnTasks, oldIndex, newIndex);

      setTasks((prev) => [
        ...prev.filter((t) => t.status !== draggedTask.status),
        ...reordered.map((t, i) => ({ ...t, order: i })),
      ]);

      try {
        await Promise.all(reordered.map((t, i) => updateTask(t._id, { order: i })));
      } catch (err) {
        console.error('Failed to reorder tasks:', err);
      }
    }
  };

  const handleAddTask = (status) => {
    setTaskModalStatus(status);
    setTaskForm({ title: '', description: '', priority: 'medium', dueDate: '', tags: '' });
    setShowTaskModal(true);
  };

  const handleCreateTask = async () => {
    if (!taskForm.title.trim()) return;
    setSubmitting(true);
    try {
      const payload = {
        title: taskForm.title.trim(),
        description: taskForm.description.trim(),
        project: projectId,
        status: taskModalStatus,
        priority: taskForm.priority,
        dueDate: taskForm.dueDate || null,
        tags: taskForm.tags ? taskForm.tags.split(',').map((t) => t.trim()).filter(Boolean) : [],
      };
      const res = await createTask(payload);
      setTasks((prev) => [...prev, res.data]);
      setShowTaskModal(false);
    } catch (err) {
      console.error('Task creation error:', err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteTask = async (taskId) => {
    setTasks((prev) => prev.filter((t) => t._id !== taskId));
    try {
      await deleteTask(taskId);
    } catch (err) {
      console.error(err);
    }
  };

  const handleAiBreakdown = async () => {
    if (!aiGoal.trim()) return;
    setAiLoading(true);
    setAiError('');
    try {
      const response = await generateTaskBreakdown(aiGoal.trim());
      const generatedTasks = response.data.tasks;
      const created = await Promise.all(
        generatedTasks.map((task, index) =>
          createTask({
            title: task.title,
            description: task.description || '',
            project: projectId,
            status: 'todo',
            priority: ['low', 'medium', 'high'].includes(task.priority) ? task.priority : 'medium',
            order: tasks.length + index,
          })
        )
      );

      setTasks((previous) => [...previous, ...created.map((result) => result.data)]);
      setShowAiModal(false);
      setAiGoal('');
    } catch (error) {
      console.error('AI breakdown failed:', error);
      setAiError(error.response?.data?.message || error.message || 'Failed to generate tasks. Please try again.');
    } finally {
      setAiLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center text-white">
        Loading...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-white flex">
      <Sidebar
        workspaces={workspaces}
        projects={allProjects}
        selectedWorkspace={selectedWorkspace}
        onSelectWorkspace={(ws) => { setSelectedWorkspace(ws); navigate('/dashboard'); }}
        onCreateWorkspace={() => navigate('/dashboard')}
        onCreateProject={() => navigate('/dashboard')}
      />

      <div className="ml-64 flex-1 flex flex-col min-h-screen">
        <div className="px-8 py-5 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button onClick={() => navigate('/dashboard')} className="text-slate-400 hover:text-white transition-colors">
              <ArrowLeft size={20} />
            </button>
            <div className="flex items-center gap-3">
              <div
                className="w-8 h-8 rounded-lg flex items-center justify-center"
                style={{ backgroundColor: (project?.color || '#6366f1') + '30' }}
              >
                <div className="w-3 h-3 rounded-full" style={{ backgroundColor: project?.color || '#6366f1' }} />
              </div>
              <h1 className="text-xl font-bold text-white">{project?.name}</h1>
            </div>
          </div>

          <button
            onClick={() => setShowAiModal(true)}
            className="flex items-center gap-2 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white text-sm font-medium px-4 py-2 rounded-lg transition-all shadow-lg shadow-indigo-500/20"
          >
            <Sparkles size={15} />
            AI Breakdown
          </button>
        </div>

        <div className="flex-1 overflow-x-auto px-8 py-6">
          <DndContext
            sensors={sensors}
            collisionDetection={closestCorners}
            onDragStart={handleDragStart}
            onDragEnd={handleDragEnd}
          >
            <div className="flex gap-5 min-w-max">
              {COLUMNS.map((column) => (
                <Column
                  key={column.id}
                  column={column}
                  tasks={getColumnTasks(column.id)}
                  onAddTask={handleAddTask}
                  onDeleteTask={handleDeleteTask}
                  onClickTask={setSelectedTask}
                />
              ))}
            </div>

            <DragOverlay>
              {activeTask && (
                <div className="bg-slate-800 border border-indigo-500 rounded-xl p-3.5 shadow-2xl shadow-indigo-500/20 w-72 opacity-95">
                  <p className="text-white text-sm font-medium">{activeTask.title}</p>
                </div>
              )}
            </DragOverlay>
          </DndContext>
        </div>
      </div>

      {showTaskModal && (
        <Modal title="Add Task" onClose={() => setShowTaskModal(false)}>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1.5">Title</label>
              <input
                autoFocus
                type="text"
                value={taskForm.title}
                onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })}
                onKeyDown={(e) => e.key === 'Enter' && handleCreateTask()}
                placeholder="What needs to be done?"
                className="w-full bg-slate-800 border border-slate-700 rounded-lg px-4 py-2.5 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1.5">Description</label>
              <textarea
                value={taskForm.description}
                onChange={(e) => setTaskForm({ ...taskForm, description: e.target.value })}
                placeholder="Optional details..."
                rows={2}
                className="w-full bg-slate-800 border border-slate-700 rounded-lg px-4 py-2.5 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1.5">Priority</label>
                <select
                  value={taskForm.priority}
                  onChange={(e) => setTaskForm({ ...taskForm, priority: e.target.value })}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2.5 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1.5">Due Date</label>
                <input
                  type="date"
                  value={taskForm.dueDate}
                  onChange={(e) => setTaskForm({ ...taskForm, dueDate: e.target.value })}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2.5 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1.5">
                Tags <span className="text-slate-500 font-normal">(comma separated)</span>
              </label>
              <input
                type="text"
                value={taskForm.tags}
                onChange={(e) => setTaskForm({ ...taskForm, tags: e.target.value })}
                placeholder="e.g. frontend, bug, urgent"
                className="w-full bg-slate-800 border border-slate-700 rounded-lg px-4 py-2.5 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <button
              onClick={handleCreateTask}
              disabled={submitting || !taskForm.title.trim()}
              className="w-full bg-indigo-600 hover:bg-indigo-500 disabled:bg-indigo-900 disabled:cursor-not-allowed text-white font-medium rounded-lg py-2.5 transition-colors"
            >
              {submitting ? 'Adding...' : 'Add Task'}
            </button>
          </div>
        </Modal>
      )}

      {showAiModal && (
        <Modal title="✨ AI Task Breakdown" onClose={() => { setShowAiModal(false); setAiError(''); }}>
          <div className="space-y-4">
            <p className="text-slate-400 text-sm">
              Describe your goal and AI will break it into 5 actionable tasks on your board.
            </p>
            {aiError && (
              <div className="bg-red-500/10 border border-red-500/30 text-red-400 text-sm rounded-lg px-4 py-3">
                {aiError}
              </div>
            )}
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1.5">Your goal</label>
              <textarea
                autoFocus
                value={aiGoal}
                onChange={(e) => setAiGoal(e.target.value)}
                placeholder="e.g. Build a user authentication system with email and Google OAuth"
                rows={3}
                className="w-full bg-slate-800 border border-slate-700 rounded-lg px-4 py-2.5 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
              />
            </div>
            <button
              onClick={handleAiBreakdown}
              disabled={aiLoading || !aiGoal.trim()}
              className="w-full bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 disabled:opacity-50 disabled:cursor-not-allowed text-white font-medium rounded-lg py-2.5 transition-all flex items-center justify-center gap-2"
            >
              {aiLoading ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  Generating tasks...
                </>
              ) : (
                <>
                  <Sparkles size={16} />
                  Generate Tasks
                </>
              )}
            </button>
          </div>
        </Modal>
      )}

      {selectedTask && (
        <Modal title="Task Details" onClose={() => setSelectedTask(null)}>
          <div className="space-y-3">
            <h3 className="text-white font-semibold text-lg">{selectedTask.title}</h3>
            {selectedTask.description && (
              <p className="text-slate-400 text-sm">{selectedTask.description}</p>
            )}
            <div className="flex gap-2 flex-wrap pt-1">
              <span className={`text-xs px-2 py-1 rounded-full font-medium ${PRIORITY_STYLES[selectedTask.priority]}`}>
                {selectedTask.priority} priority
              </span>
              <span className="text-xs px-2 py-1 rounded-full bg-slate-700 text-slate-300">
                {COLUMNS.find((c) => c.id === selectedTask.status)?.label}
              </span>
              {selectedTask.dueDate && (
                <span className="text-xs px-2 py-1 rounded-full bg-slate-700 text-slate-300">
                  Due {new Date(selectedTask.dueDate).toLocaleDateString()}
                </span>
              )}
            </div>
            {selectedTask.tags?.length > 0 && (
              <div className="flex gap-1.5 flex-wrap">
                {selectedTask.tags.map((tag) => (
                  <span key={tag} className="text-xs bg-indigo-900/50 text-indigo-400 px-2 py-0.5 rounded-full">
                    #{tag}
                  </span>
                ))}
              </div>
            )}
          </div>
        </Modal>
      )}
    </div>
  );
}

export default ProjectBoard;