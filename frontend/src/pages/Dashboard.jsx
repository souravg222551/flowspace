import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, FolderKanban, Layers, CheckCircle2, Clock, AlertCircle, BarChart3 } from 'lucide-react';
import Sidebar from '../components/Sidebar';
import Modal from '../components/Modal';
import { getWorkspaces, createWorkspace } from '../api/workspaces';
import { getProjects, createProject } from '../api/projects';
import { getTasks } from '../api/tasks';
import { useAuth } from '../context/useAuth';

const PROJECT_COLORS = [
  '#6366f1', '#8b5cf6', '#ec4899', '#f59e0b',
  '#10b981', '#3b82f6', '#ef4444', '#14b8a6',
];

function StatCard({ icon: Icon, label, value, sub, accentColor }) {
  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">{label}</span>
        <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ backgroundColor: accentColor + '20' }}>
          <Icon size={16} style={{ color: accentColor }} />
        </div>
      </div>
      <div className="text-3xl font-bold text-white mb-1">{value}</div>
      <div className="text-xs text-slate-500">{sub}</div>
    </div>
  );
}

function PriorityBar({ label, count, total, color }) {
  const pct = total > 0 ? (count / total) * 100 : 0;
  return (
    <div className="flex items-center gap-3">
      <span className="text-xs text-slate-500 w-16 flex-shrink-0">{label}</span>
      <div className="flex-1 bg-slate-800 rounded-full h-1.5 overflow-hidden">
        <div
          className="h-1.5 rounded-full transition-all duration-700"
          style={{ width: `${pct}%`, backgroundColor: color }}
        />
      </div>
      <span className="text-xs text-slate-400 w-4 text-right">{count}</span>
    </div>
  );
}

export default function Dashboard() {
  const [workspaces, setWorkspaces] = useState([]);
  const [projects, setProjects] = useState([]);
  const [allTasks, setAllTasks] = useState([]);
  const [selectedWorkspace, setSelectedWorkspace] = useState(null);
  const [loading, setLoading] = useState(true);

  const [showWorkspaceModal, setShowWorkspaceModal] = useState(false);
  const [showProjectModal, setShowProjectModal] = useState(false);
  const [newWorkspaceName, setNewWorkspaceName] = useState('');
  const [newProjectName, setNewProjectName] = useState('');
  const [newProjectColor, setNewProjectColor] = useState(PROJECT_COLORS[0]);
  const [targetWorkspaceId, setTargetWorkspaceId] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const navigate = useNavigate();
  const { user } = useAuth();

  useEffect(() => {
    getWorkspaces()
      .then((res) => {
        setWorkspaces(res.data);
        if (res.data.length > 0) setSelectedWorkspace(res.data[0]);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!selectedWorkspace) return;
    getProjects(selectedWorkspace._id).then((res) => {
      setProjects(res.data);
      // fetch tasks for all projects
      Promise.all(res.data.map((p) => getTasks(p._id))).then((results) => {
        setAllTasks(results.flatMap((r) => r.data));
      });
    }).catch(console.error);
  }, [selectedWorkspace]);

  const handleCreateWorkspace = async () => {
    if (!newWorkspaceName.trim()) return;
    setSubmitting(true);
    try {
      const res = await createWorkspace({ name: newWorkspaceName.trim() });
      setWorkspaces((prev) => [res.data, ...prev]);
      setSelectedWorkspace(res.data);
      setNewWorkspaceName('');
      setShowWorkspaceModal(false);
    } catch (err) { console.error(err); }
    finally { setSubmitting(false); }
  };

  const handleCreateProject = async () => {
    if (!newProjectName.trim() || !targetWorkspaceId) return;
    setSubmitting(true);
    try {
      const res = await createProject({ name: newProjectName.trim(), workspace: targetWorkspaceId, color: newProjectColor });
      setProjects((prev) => [res.data, ...prev]);
      setNewProjectName('');
      setNewProjectColor(PROJECT_COLORS[0]);
      setShowProjectModal(false);
      navigate(`/project/${res.data._id}`);
    } catch (err) { console.error(err); }
    finally { setSubmitting(false); }
  };

  const openCreateProject = (workspaceId) => {
    setTargetWorkspaceId(workspaceId);
    setShowProjectModal(true);
  };

  const currentProjects = projects.filter((p) => p.workspace === selectedWorkspace?._id);

  // Stats
  const total = allTasks.length;
  const done = allTasks.filter((t) => t.status === 'done').length;
  const inProgress = allTasks.filter((t) => t.status === 'in-progress').length;
  const highPriority = allTasks.filter((t) => t.priority === 'high').length;
  const completionPct = total > 0 ? Math.round((done / total) * 100) : 0;
  const lowCount = allTasks.filter((t) => t.priority === 'low').length;
  const mediumCount = allTasks.filter((t) => t.priority === 'medium').length;
  const recentTasks = [...allTasks].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 5);

  const PRIORITY_COLORS = { high: '#ef4444', medium: '#f59e0b', low: '#6366f1' };
  const STATUS_COLORS = { todo: '#64748b', 'in-progress': '#6366f1', done: '#10b981' };

  const getFirstName = (name) => name?.split(' ')[0] || 'there';

  const circumference = 2 * Math.PI * 48;
  const doneOffset = circumference - (completionPct / 100) * circumference;

  return (
    <div className="min-h-screen bg-slate-950 text-white flex">
      <Sidebar
        workspaces={workspaces}
        projects={projects}
        selectedWorkspace={selectedWorkspace}
        onSelectWorkspace={(ws) => { setSelectedWorkspace(ws); setProjects([]); setAllTasks([]); }}
        onCreateWorkspace={() => setShowWorkspaceModal(true)}
        onCreateProject={openCreateProject}
      />

      <div className="ml-64 flex-1 p-8">
        {loading ? (
          <div className="flex items-center justify-center h-64 text-slate-500">Loading...</div>
        ) : (
          <>
            {/* Greeting */}
            <div className="mb-8">
              <h2 className="text-2xl font-bold text-white">
                Good {new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 17 ? 'afternoon' : 'evening'}, {getFirstName(user?.name)} 👋
              </h2>
              <p className="text-slate-500 text-sm mt-1">
                {selectedWorkspace ? `${currentProjects.length} project${currentProjects.length !== 1 ? 's' : ''} · ${total} tasks in ${selectedWorkspace.name}` : 'Create a workspace to get started'}
              </p>
            </div>

            {/* Stats */}
            {total > 0 && (
              <>
                <div className="grid grid-cols-4 gap-4 mb-6">
                  <StatCard icon={BarChart3} label="Total Tasks" value={total} sub={`across ${currentProjects.length} projects`} accentColor="#6366f1" />
                  <StatCard icon={CheckCircle2} label="Completed" value={done} sub={`${completionPct}% completion rate`} accentColor="#10b981" />
                  <StatCard icon={Clock} label="In Progress" value={inProgress} sub="actively being worked on" accentColor="#f59e0b" />
                  <StatCard icon={AlertCircle} label="High Priority" value={highPriority} sub="need immediate attention" accentColor="#ef4444" />
                </div>

                {/* Charts row */}
                <div className="grid grid-cols-3 gap-4 mb-6">
                  {/* Priority breakdown */}
                  <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
                    <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-4">By Priority</h3>
                    <div className="space-y-3">
                      <PriorityBar label="High" count={highPriority} total={total} color="#ef4444" />
                      <PriorityBar label="Medium" count={mediumCount} total={total} color="#f59e0b" />
                      <PriorityBar label="Low" count={lowCount} total={total} color="#6366f1" />
                    </div>
                  </div>

                  {/* Status breakdown */}
                  <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
                    <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-4">By Status</h3>
                    <div className="space-y-3">
                      <PriorityBar label="To Do" count={allTasks.filter(t => t.status === 'todo').length} total={total} color="#64748b" />
                      <PriorityBar label="In Progress" count={inProgress} total={total} color="#6366f1" />
                      <PriorityBar label="Done" count={done} total={total} color="#10b981" />
                    </div>
                  </div>

                  {/* Completion ring */}
                  <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 flex flex-col items-center justify-center">
                    <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-4 self-start">Completion</h3>
                    <div className="relative">
                      <svg width="100" height="100" viewBox="0 0 120 120">
                        <circle cx="60" cy="60" r="48" fill="none" stroke="#1e293b" strokeWidth="10" />
                        <circle
                          cx="60" cy="60" r="48" fill="none"
                          stroke="#10b981" strokeWidth="10"
                          strokeDasharray={circumference}
                          strokeDashoffset={doneOffset}
                          strokeLinecap="round"
                          transform="rotate(-90 60 60)"
                          style={{ transition: 'stroke-dashoffset 1s ease' }}
                        />
                      </svg>
                      <div className="absolute inset-0 flex flex-col items-center justify-center">
                        <span className="text-2xl font-bold text-white">{completionPct}%</span>
                        <span className="text-xs text-slate-500">done</span>
                      </div>
                    </div>
                    <div className="flex gap-3 mt-3">
                      {[['#10b981', 'Done'], ['#6366f1', 'Active'], ['#64748b', 'Todo']].map(([color, label]) => (
                        <div key={label} className="flex items-center gap-1">
                          <div className="w-2 h-2 rounded-full" style={{ backgroundColor: color }} />
                          <span className="text-xs text-slate-500">{label}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Recent tasks */}
                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 mb-6">
                  <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-4">Recent Tasks</h3>
                  <div className="space-y-0">
                    {recentTasks.map((task, i) => (
                      <div key={task._id} className={`flex items-center gap-3 py-3 ${i < recentTasks.length - 1 ? 'border-b border-slate-800' : ''}`}>
                        <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: STATUS_COLORS[task.status] }} />
                        <span className="text-sm text-slate-200 flex-1 truncate">{task.title}</span>
                        <span
                          className="text-xs font-medium px-2 py-0.5 rounded-full flex-shrink-0"
                          style={{
                            backgroundColor: PRIORITY_COLORS[task.priority] + '20',
                            color: PRIORITY_COLORS[task.priority],
                          }}
                        >
                          {task.priority}
                        </span>
                        <span className="text-xs text-slate-600 flex-shrink-0">
                          {new Date(task.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}

            {/* Header row */}
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wider">
                {selectedWorkspace ? `Projects in ${selectedWorkspace.name}` : 'Projects'}
              </h3>
              {selectedWorkspace && (
                <button
                  onClick={() => openCreateProject(selectedWorkspace._id)}
                  className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"
                >
                  <Plus size={15} />
                  New Project
                </button>
              )}
            </div>

            {/* Empty state */}
            {workspaces.length === 0 && (
              <div className="flex flex-col items-center justify-center h-64 text-center">
                <div className="w-16 h-16 bg-slate-800 rounded-2xl flex items-center justify-center mb-4">
                  <Layers size={28} className="text-slate-500" />
                </div>
                <h3 className="text-white font-semibold text-lg mb-2">No workspaces yet</h3>
                <p className="text-slate-500 text-sm mb-6 max-w-sm">Workspaces help you organize projects by team, client, or area of work.</p>
                <button
                  onClick={() => setShowWorkspaceModal(true)}
                  className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium px-5 py-2.5 rounded-lg transition-colors"
                >
                  <Plus size={16} />
                  Create Workspace
                </button>
              </div>
            )}

            {/* Projects grid */}
            {selectedWorkspace && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {currentProjects.map((project) => {
                  const pTasks = allTasks.filter((t) => t.project === project._id);
                  const pDone = pTasks.filter((t) => t.status === 'done').length;
                  const pPct = pTasks.length > 0 ? Math.round((pDone / pTasks.length) * 100) : 0;
                  return (
                    <button
                      key={project._id}
                      onClick={() => navigate(`/project/${project._id}`)}
                      className="bg-slate-900 border border-slate-800 hover:border-slate-600 rounded-2xl p-5 text-left transition-all hover:shadow-lg hover:-translate-y-0.5 group"
                    >
                      <div className="flex items-start justify-between mb-4">
                        <div
                          className="w-10 h-10 rounded-xl flex items-center justify-center"
                          style={{ backgroundColor: project.color + '20', border: `1px solid ${project.color}40` }}
                        >
                          <FolderKanban size={18} style={{ color: project.color }} />
                        </div>
                        <span className="text-xs text-slate-600">{pTasks.length} tasks</span>
                      </div>
                      <h3 className="text-white font-semibold text-sm group-hover:text-indigo-300 transition-colors mb-1">
                        {project.name}
                      </h3>
                      {pTasks.length > 0 && (
                        <div className="mt-3">
                          <div className="flex justify-between mb-1">
                            <span className="text-xs text-slate-600">Progress</span>
                            <span className="text-xs text-slate-400">{pPct}%</span>
                          </div>
                          <div className="w-full bg-slate-800 rounded-full h-1">
                            <div
                              className="h-1 rounded-full"
                              style={{ width: `${pPct}%`, backgroundColor: project.color }}
                            />
                          </div>
                        </div>
                      )}
                    </button>
                  );
                })}

                <button
                  onClick={() => openCreateProject(selectedWorkspace._id)}
                  className="bg-slate-900/50 border border-slate-800 border-dashed hover:border-indigo-500 rounded-2xl p-5 flex flex-col items-center justify-center gap-2 text-slate-600 hover:text-indigo-400 transition-all min-h-32"
                >
                  <Plus size={20} />
                  <span className="text-sm font-medium">New Project</span>
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {showWorkspaceModal && (
        <Modal title="Create Workspace" onClose={() => setShowWorkspaceModal(false)}>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1.5">Workspace name</label>
              <input
                autoFocus type="text" value={newWorkspaceName}
                onChange={(e) => setNewWorkspaceName(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleCreateWorkspace()}
                placeholder="e.g. My Startup, Personal Projects..."
                className="w-full bg-slate-800 border border-slate-700 rounded-lg px-4 py-2.5 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <button
              onClick={handleCreateWorkspace}
              disabled={submitting || !newWorkspaceName.trim()}
              className="w-full bg-indigo-600 hover:bg-indigo-500 disabled:bg-indigo-900 disabled:cursor-not-allowed text-white font-medium rounded-lg py-2.5 transition-colors"
            >
              {submitting ? 'Creating...' : 'Create Workspace'}
            </button>
          </div>
        </Modal>
      )}

      {showProjectModal && (
        <Modal title="Create Project" onClose={() => setShowProjectModal(false)}>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1.5">Project name</label>
              <input
                autoFocus type="text" value={newProjectName}
                onChange={(e) => setNewProjectName(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleCreateProject()}
                placeholder="e.g. Website Redesign, Mobile App..."
                className="w-full bg-slate-800 border border-slate-700 rounded-lg px-4 py-2.5 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">Color</label>
              <div className="flex gap-2 flex-wrap">
                {PROJECT_COLORS.map((color) => (
                  <button
                    key={color}
                    onClick={() => setNewProjectColor(color)}
                    className={`w-7 h-7 rounded-full transition-transform hover:scale-110 ${newProjectColor === color ? 'ring-2 ring-white ring-offset-2 ring-offset-slate-900 scale-110' : ''}`}
                    style={{ backgroundColor: color }}
                  />
                ))}
              </div>
            </div>
            <button
              onClick={handleCreateProject}
              disabled={submitting || !newProjectName.trim()}
              className="w-full bg-indigo-600 hover:bg-indigo-500 disabled:bg-indigo-900 disabled:cursor-not-allowed text-white font-medium rounded-lg py-2.5 transition-colors"
            >
              {submitting ? 'Creating...' : 'Create Project'}
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}