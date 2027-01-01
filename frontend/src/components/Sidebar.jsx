import { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';

import { useAuth } from '../context/useAuth';
import { LayoutDashboard, Plus, LogOut, ChevronDown, ChevronRight, FileText, Archive, Sparkles } from 'lucide-react';

function Sidebar({ workspaces, projects, selectedWorkspace, onSelectWorkspace, onCreateWorkspace, onCreateProject }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [expandedWorkspace, setExpandedWorkspace] = useState(selectedWorkspace?._id || null);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="w-64 bg-slate-900 border-r border-slate-800 h-screen flex flex-col fixed left-0 top-0">
      {/* Logo */}
      <div className="px-5 py-4 border-b border-slate-800">
        <h1 className="text-xl font-bold text-white">Flowspace</h1>
        <p className="text-xs text-slate-500 mt-0.5">Hey, {user?.name?.split(' ')[0]} 👋</p>
      </div>

      {/* Nav */}
      <div className="flex-1 overflow-y-auto py-3 px-3">
        {/* Dashboard link */}
        <button
          onClick={() => navigate('/dashboard')}
          className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium mb-1 transition-colors ${
            location.pathname === '/dashboard'
              ? 'bg-indigo-600 text-white'
              : 'text-slate-400 hover:text-white hover:bg-slate-800'
          }`}
        >
          <LayoutDashboard size={16} />
          Dashboard
        </button>

        {/* Planner link */}
        <button
          onClick={() => navigate('/planner')}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium mb-1 transition-colors text-slate-400 hover:text-white hover:bg-slate-800"
        >
          <Sparkles size={16} />
          Planner
        </button>

        {/* Notes link */}
        <button
          onClick={() => navigate('/notes')}
          className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium mb-1 transition-colors ${
            location.pathname === '/notes'
              ? 'bg-indigo-600 text-white'
              : 'text-slate-400 hover:text-white hover:bg-slate-800'
          }`}
        >
          <FileText size={16} />
          Notes
        </button>

        <button
  onClick={() => navigate('/vault')}
  className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium mb-1 transition-colors ${
    location.pathname === '/vault'
      ? 'bg-indigo-600 text-white'
      : 'text-slate-400 hover:text-white hover:bg-slate-800'
  }`}
>
  <Archive size={16} />
  Vault
</button>

        {/* Workspaces section */}
        <div className="mt-4 mb-2 flex items-center justify-between px-3">
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Workspaces</span>
          <button
            onClick={onCreateWorkspace}
            className="text-slate-500 hover:text-white transition-colors"
            title="New workspace"
          >
            <Plus size={14} />
          </button>
        </div>

        {/* Workspace list */}
        {workspaces.map((ws) => (
          <div key={ws._id}>
            <button
              onClick={() => {
                onSelectWorkspace(ws);
                setExpandedWorkspace(expandedWorkspace === ws._id ? null : ws._id);
              }}
              className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-colors ${
                selectedWorkspace?._id === ws._id
                  ? 'text-white bg-slate-800'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
            >
              {expandedWorkspace === ws._id ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
              <span className="truncate">{ws.name}</span>
            </button>

            {expandedWorkspace === ws._id && (
              <div className="ml-4 mt-1 space-y-0.5">
                {projects
                  .filter((p) => p.workspace === ws._id)
                  .map((project) => (
                    <button
                      key={project._id}
                      onClick={() => navigate(`/project/${project._id}`)}
                      className={`w-full flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm transition-colors ${
                        location.pathname === `/project/${project._id}`
                          ? 'bg-indigo-600/20 text-indigo-400'
                          : 'text-slate-500 hover:text-white hover:bg-slate-800'
                      }`}
                    >
                      <div
                        className="w-2 h-2 rounded-full flex-shrink-0"
                        style={{ backgroundColor: project.color }}
                      />
                      <span className="truncate">{project.name}</span>
                    </button>
                  ))}

                <button
                  onClick={() => onCreateProject(ws._id)}
                  className="w-full flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm text-slate-600 hover:text-slate-400 transition-colors"
                >
                  <Plus size={12} />
                  New project
                </button>
              </div>
            )}
          </div>
        ))}

        {workspaces.length === 0 && (
          <div className="px-3 py-4 text-center">
            <p className="text-slate-600 text-xs">No workspaces yet</p>
            <button
              onClick={onCreateWorkspace}
              className="mt-2 text-indigo-400 hover:text-indigo-300 text-xs font-medium"
            >
              Create your first one
            </button>
          </div>
        )}
      </div>

      {/* User footer */}
      <div className="px-3 py-3 border-t border-slate-800">
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
        >
          <LogOut size={16} />
          Sign out
        </button>
      </div>
    </div>
  );
}

export default Sidebar;