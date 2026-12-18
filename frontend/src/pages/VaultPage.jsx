import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Plus, Search, Folder, Link, Code, FileText,
  File, Image, Film, Trash2, Pin, PinOff,
  Upload, X, ArrowLeft, ExternalLink, Copy,
  Check, FolderPlus,
} from 'lucide-react';
import Sidebar from '../components/Sidebar';
import Modal from '../components/Modal';
import {
  getResources, getFolders, uploadFile,
  saveLink, saveSnippet, updateResource, deleteResource,
} from '../api/resources';
import { getWorkspaces } from '../api/workspaces';
import { getProjects } from '../api/projects';

const FILE_ICONS = {
  pdf: { icon: FileText, color: '#ef4444', bg: '#fef2f2' },
  image: { icon: Image, color: '#8b5cf6', bg: '#f5f3ff' },
  video: { icon: Film, color: '#f59e0b', bg: '#fffbeb' },
  doc: { icon: FileText, color: '#3b82f6', bg: '#eff6ff' },
  txt: { icon: FileText, color: '#64748b', bg: '#f8fafc' },
  file: { icon: File, color: '#64748b', bg: '#f8fafc' },
};

const LANGUAGES = ['javascript', 'python', 'html', 'css', 'sql', 'bash', 'json', 'typescript', 'text'];

const SNIPPET_COLORS = ['#6366f1', '#8b5cf6', '#ec4899', '#f59e0b', '#10b981', '#3b82f6'];

function FileCard({ resource, onDelete, onPin, onCopy }) {
  const [copied, setCopied] = useState(false);
  const fileInfo = FILE_ICONS[resource.fileType] || FILE_ICONS.file;
  const Icon = fileInfo.icon;

  const formatSize = (bytes) => {
    if (!bytes) return '';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(resource.fileUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-4 hover:border-slate-300 hover:shadow-md transition-all group">
      <div className="flex items-start justify-between mb-3">
        <div
          className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
          style={{ backgroundColor: fileInfo.bg }}
        >
          <Icon size={18} style={{ color: fileInfo.color }} />
        </div>
        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          <button onClick={() => onPin(resource)} className="p-1.5 text-slate-400 hover:text-indigo-500 rounded-lg hover:bg-slate-50" title={resource.isPinned ? 'Unpin' : 'Pin'}>
            {resource.isPinned ? <PinOff size={14} /> : <Pin size={14} />}
          </button>
          <button onClick={handleCopy} className="p-1.5 text-slate-400 hover:text-indigo-500 rounded-lg hover:bg-slate-50" title="Copy URL">
            {copied ? <Check size={14} className="text-green-500" /> : <Copy size={14} />}
          </button>
          <a href={resource.fileUrl} target="_blank" rel="noreferrer" className="p-1.5 text-slate-400 hover:text-indigo-500 rounded-lg hover:bg-slate-50" title="Open">
            <ExternalLink size={14} />
          </a>
          <button onClick={() => onDelete(resource._id)} className="p-1.5 text-slate-400 hover:text-red-500 rounded-lg hover:bg-slate-50">
            <Trash2 size={14} />
          </button>
        </div>
      </div>

      <h3 className="text-sm font-semibold text-slate-700 truncate mb-1">{resource.name}</h3>
      <div className="flex items-center gap-2 flex-wrap">
        <span className="text-xs text-slate-400 uppercase font-medium">{resource.fileType}</span>
        {resource.fileSize && <span className="text-xs text-slate-400">{formatSize(resource.fileSize)}</span>}
        {resource.isPinned && <Pin size={10} className="text-indigo-400" />}
      </div>
      {resource.tags?.length > 0 && (
        <div className="flex gap-1 flex-wrap mt-2">
          {resource.tags.map((tag) => (
            <span key={tag} className="text-xs bg-slate-100 text-slate-500 px-2 py-0.5 rounded-full">{tag}</span>
          ))}
        </div>
      )}
    </div>
  );
}

function LinkCard({ resource, onDelete, onPin }) {
  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-4 hover:border-slate-300 hover:shadow-md transition-all group">
      <div className="flex items-start justify-between mb-3">
        <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center flex-shrink-0 overflow-hidden">
          {resource.favicon
            ? <img src={resource.favicon} alt="" className="w-6 h-6" onError={(e) => { e.target.style.display = 'none'; }} />
            : <Link size={18} className="text-blue-500" />}
        </div>
        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          <button onClick={() => onPin(resource)} className="p-1.5 text-slate-400 hover:text-indigo-500 rounded-lg hover:bg-slate-50">
            {resource.isPinned ? <PinOff size={14} /> : <Pin size={14} />}
          </button>
          <a href={resource.url} target="_blank" rel="noreferrer" className="p-1.5 text-slate-400 hover:text-indigo-500 rounded-lg hover:bg-slate-50">
            <ExternalLink size={14} />
          </a>
          <button onClick={() => onDelete(resource._id)} className="p-1.5 text-slate-400 hover:text-red-500 rounded-lg hover:bg-slate-50">
            <Trash2 size={14} />
          </button>
        </div>
      </div>

      <h3 className="text-sm font-semibold text-slate-700 truncate mb-1">{resource.name}</h3>
      <p className="text-xs text-slate-400 truncate mb-2">{resource.url}</p>
      {resource.tags?.length > 0 && (
        <div className="flex gap-1 flex-wrap">
          {resource.tags.map((tag) => (
            <span key={tag} className="text-xs bg-slate-100 text-slate-500 px-2 py-0.5 rounded-full">{tag}</span>
          ))}
        </div>
      )}
    </div>
  );
}

function SnippetCard({ resource, onDelete, onPin }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(resource.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-4 hover:border-slate-300 hover:shadow-md transition-all group col-span-1 sm:col-span-2">
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ backgroundColor: resource.color + '20' }}>
            <Code size={15} style={{ color: resource.color }} />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-slate-700">{resource.name}</h3>
            {resource.language && (
              <span className="text-xs text-slate-400 uppercase font-medium">{resource.language}</span>
            )}
          </div>
        </div>
        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          <button onClick={() => onPin(resource)} className="p-1.5 text-slate-400 hover:text-indigo-500 rounded-lg hover:bg-slate-50">
            {resource.isPinned ? <PinOff size={14} /> : <Pin size={14} />}
          </button>
          <button onClick={handleCopy} className="p-1.5 text-slate-400 hover:text-indigo-500 rounded-lg hover:bg-slate-50">
            {copied ? <Check size={14} className="text-green-500" /> : <Copy size={14} />}
          </button>
          <button onClick={() => onDelete(resource._id)} className="p-1.5 text-slate-400 hover:text-red-500 rounded-lg hover:bg-slate-50">
            <Trash2 size={14} />
          </button>
        </div>
      </div>

      <pre className="bg-slate-900 text-slate-100 rounded-xl p-4 text-xs overflow-x-auto max-h-40 font-mono">
        {resource.content}
      </pre>

      {resource.tags?.length > 0 && (
        <div className="flex gap-1 flex-wrap mt-2">
          {resource.tags.map((tag) => (
            <span key={tag} className="text-xs bg-slate-100 text-slate-500 px-2 py-0.5 rounded-full">{tag}</span>
          ))}
        </div>
      )}
    </div>
  );
}

export default function VaultPage() {
  const [workspaces, setWorkspaces] = useState([]);
  const [allProjects, setAllProjects] = useState([]);
  const [selectedWorkspace, setSelectedWorkspace] = useState(null);
  const [resources, setResources] = useState([]);
  const [folders, setFolders] = useState(['General']);
  const [selectedFolder, setSelectedFolder] = useState('All');
  const [selectedType, setSelectedType] = useState('all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);

  // Modals
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [showLinkModal, setShowLinkModal] = useState(false);
  const [showSnippetModal, setShowSnippetModal] = useState(false);
  const [showFolderModal, setShowFolderModal] = useState(false);
  const [showAddMenu, setShowAddMenu] = useState(false);

  // Forms
  const [uploadForm, setUploadForm] = useState({ name: '', folder: 'General', tags: '' });
  const [uploadFile_state, setUploadFile_state] = useState(null);
  const [linkForm, setLinkForm] = useState({ name: '', url: '', folder: 'General', tags: '' });
  const [snippetForm, setSnippetForm] = useState({ name: '', content: '', language: 'javascript', folder: 'General', tags: '', color: '#6366f1' });
  const [newFolder, setNewFolder] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [dragOver, setDragOver] = useState(false);

  const fileInputRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    getWorkspaces().then((res) => {
      setWorkspaces(res.data);
      if (res.data.length > 0) setSelectedWorkspace(res.data[0]);
    });
  }, []);

  useEffect(() => {
    if (!selectedWorkspace) return;
    loadResources();
    getFolders(selectedWorkspace._id).then((res) => {
      setFolders(['General', ...res.data.filter((f) => f !== 'General')]);
    });
    getProjects(selectedWorkspace._id).then((res) => setAllProjects(res.data));
  }, [selectedWorkspace]);

  const loadResources = async () => {
    if (!selectedWorkspace) return;
    setLoading(true);
    try {
      const params = {};
      if (selectedFolder !== 'All') params.folder = selectedFolder;
      if (selectedType !== 'all') params.type = selectedType;
      const res = await getResources(selectedWorkspace._id, params);
      setResources(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadResources();
  }, [selectedFolder, selectedType]);

  const handleFileUpload = async () => {
    if (!uploadFile_state) return;
    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('file', uploadFile_state);
      formData.append('workspace', selectedWorkspace._id);
      formData.append('folder', uploadForm.folder);
      formData.append('tags', uploadForm.tags);
      if (uploadForm.name) formData.append('name', uploadForm.name);

      const res = await uploadFile(formData);
      setResources((prev) => [res.data, ...prev]);
      setShowUploadModal(false);
      setUploadFile_state(null);
      setUploadForm({ name: '', folder: 'General', tags: '' });
    } catch (err) {
      console.error(err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveLink = async () => {
    if (!linkForm.url) return;
    setSubmitting(true);
    try {
      const res = await saveLink({ ...linkForm, workspace: selectedWorkspace._id });
      setResources((prev) => [res.data, ...prev]);
      setShowLinkModal(false);
      setLinkForm({ name: '', url: '', folder: 'General', tags: '' });
    } catch (err) {
      console.error(err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveSnippet = async () => {
    if (!snippetForm.name || !snippetForm.content) return;
    setSubmitting(true);
    try {
      const res = await saveSnippet({ ...snippetForm, workspace: selectedWorkspace._id });
      setResources((prev) => [res.data, ...prev]);
      setShowSnippetModal(false);
      setSnippetForm({ name: '', content: '', language: 'javascript', folder: 'General', tags: '', color: '#6366f1' });
    } catch (err) {
      console.error(err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this resource?')) return;
    try {
      await deleteResource(id);
      setResources((prev) => prev.filter((r) => r._id !== id));
    } catch (err) {
      console.error(err);
    }
  };

  const handlePin = async (resource) => {
    try {
      const res = await updateResource(resource._id, { isPinned: !resource.isPinned });
      setResources((prev) =>
        prev.map((r) => r._id === resource._id ? res.data : r)
          .sort((a, b) => b.isPinned - a.isPinned)
      );
    } catch (err) {
      console.error(err);
    }
  };

  const handleAddFolder = () => {
    if (!newFolder.trim()) return;
    setFolders((prev) => [...prev, newFolder.trim()]);
    setNewFolder('');
    setShowFolderModal(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) {
      setUploadFile_state(file);
      setUploadForm((prev) => ({ ...prev, name: file.name }));
      setShowUploadModal(true);
    }
  };

  const filteredResources = resources.filter((r) =>
    r.name.toLowerCase().includes(search.toLowerCase()) ||
    r.tags?.some((t) => t.toLowerCase().includes(search.toLowerCase()))
  );

  const stats = {
    files: resources.filter((r) => r.type === 'file').length,
    links: resources.filter((r) => r.type === 'link').length,
    snippets: resources.filter((r) => r.type === 'snippet').length,
  };

  return (
    <div className="min-h-screen bg-slate-50 flex">
      <Sidebar
        workspaces={workspaces}
        projects={allProjects}
        selectedWorkspace={selectedWorkspace}
        onSelectWorkspace={(ws) => { setSelectedWorkspace(ws); setResources([]); }}
        onCreateWorkspace={() => navigate('/dashboard')}
        onCreateProject={() => navigate('/dashboard')}
      />

      <div className="ml-64 flex-1 flex">
        {/* Left panel — folders + filters */}
        <div className="w-56 bg-white border-r border-slate-100 flex flex-col h-screen sticky top-0">
          <div className="px-4 py-4 border-b border-slate-100">
            <div className="flex items-center gap-2 mb-1">
              <button onClick={() => navigate('/dashboard')} className="text-slate-400 hover:text-slate-600">
                <ArrowLeft size={16} />
              </button>
              <h2 className="text-sm font-bold text-slate-700">Vault</h2>
            </div>
            <p className="text-xs text-slate-400 ml-6">{resources.length} resources</p>
          </div>

          <div className="flex-1 overflow-y-auto py-3 px-3">
            {/* Type filters */}
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider px-2 mb-2">Type</p>
            {[
              { id: 'all', label: 'All Resources', count: resources.length },
              { id: 'file', label: 'Files', count: stats.files },
              { id: 'link', label: 'Links', count: stats.links },
              { id: 'snippet', label: 'Snippets', count: stats.snippets },
            ].map((t) => (
              <button
                key={t.id}
                onClick={() => setSelectedType(t.id)}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm mb-0.5 transition-colors ${
                  selectedType === t.id
                    ? 'bg-indigo-50 text-indigo-600 font-medium'
                    : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                <span>{t.label}</span>
                <span className={`text-xs px-1.5 py-0.5 rounded-full ${selectedType === t.id ? 'bg-indigo-100 text-indigo-600' : 'bg-slate-100 text-slate-400'}`}>
                  {t.count}
                </span>
              </button>
            ))}

            {/* Folders */}
            <div className="flex items-center justify-between px-2 mt-4 mb-2">
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Folders</p>
              <button onClick={() => setShowFolderModal(true)} className="text-slate-400 hover:text-indigo-500 transition-colors">
                <FolderPlus size={14} />
              </button>
            </div>
            <button
              onClick={() => setSelectedFolder('All')}
              className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm mb-0.5 transition-colors ${
                selectedFolder === 'All' ? 'bg-indigo-50 text-indigo-600 font-medium' : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              <Folder size={14} />
              All Folders
            </button>
            {folders.map((folder) => (
              <button
                key={folder}
                onClick={() => setSelectedFolder(folder)}
                className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm mb-0.5 transition-colors ${
                  selectedFolder === folder ? 'bg-indigo-50 text-indigo-600 font-medium' : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                <Folder size={14} />
                {folder}
              </button>
            ))}
          </div>
        </div>

        {/* Main content */}
        <div className="flex-1 p-6 overflow-y-auto"
          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={handleDrop}
        >
          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <div className="relative flex-1 max-w-sm">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search resources..."
                className="w-full pl-9 pr-4 py-2 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-700 placeholder-slate-400"
              />
            </div>

            {/* Add menu */}
            <div className="relative ml-4">
              <button
                onClick={() => setShowAddMenu(!showAddMenu)}
                className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium px-4 py-2 rounded-xl transition-colors"
              >
                <Plus size={16} />
                Add Resource
              </button>
              {showAddMenu && (
                <div className="absolute right-0 top-11 bg-white border border-slate-200 rounded-xl shadow-lg py-1 z-10 w-44">
                  <button onClick={() => { setShowAddMenu(false); setShowUploadModal(true); }} className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50">
                    <Upload size={15} className="text-slate-400" /> Upload File
                  </button>
                  <button onClick={() => { setShowAddMenu(false); setShowLinkModal(true); }} className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50">
                    <Link size={15} className="text-slate-400" /> Save Link
                  </button>
                  <button onClick={() => { setShowAddMenu(false); setShowSnippetModal(true); }} className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50">
                    <Code size={15} className="text-slate-400" /> Add Snippet
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Drag drop zone hint */}
          {dragOver && (
            <div className="border-2 border-dashed border-indigo-400 bg-indigo-50 rounded-2xl p-12 text-center mb-6">
              <Upload size={32} className="text-indigo-400 mx-auto mb-2" />
              <p className="text-indigo-600 font-medium">Drop your file here</p>
            </div>
          )}

          {/* Empty state */}
          {!loading && filteredResources.length === 0 && !dragOver && (
            <div className="flex flex-col items-center justify-center h-64 text-center">
              <div
                className="w-20 h-20 rounded-2xl flex items-center justify-center mb-4 border-2 border-dashed border-slate-200"
                onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
              >
                <Upload size={28} className="text-slate-300" />
              </div>
              <h3 className="text-slate-700 font-semibold mb-1">No resources yet</h3>
              <p className="text-slate-400 text-sm mb-4">Upload files, save links, or add code snippets</p>
              <p className="text-slate-300 text-xs">You can also drag & drop files anywhere on this page</p>
            </div>
          )}

          {/* Resources grid */}
          {filteredResources.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredResources.map((resource) => {
                if (resource.type === 'file') return <FileCard key={resource._id} resource={resource} onDelete={handleDelete} onPin={handlePin} />;
                if (resource.type === 'link') return <LinkCard key={resource._id} resource={resource} onDelete={handleDelete} onPin={handlePin} />;
                if (resource.type === 'snippet') return <SnippetCard key={resource._id} resource={resource} onDelete={handleDelete} onPin={handlePin} />;
                return null;
              })}
            </div>
          )}
        </div>
      </div>

      {/* Upload Modal */}
      {showUploadModal && (
        <Modal title="Upload File" onClose={() => { setShowUploadModal(false); setUploadFile_state(null); }}>
          <div className="space-y-4">
            {!uploadFile_state ? (
              <div
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-slate-200 rounded-xl p-8 text-center cursor-pointer hover:border-indigo-400 hover:bg-indigo-50 transition-colors"
              >
                <Upload size={28} className="text-slate-300 mx-auto mb-2" />
                <p className="text-sm font-medium text-slate-600">Click to select a file</p>
                <p className="text-xs text-slate-400 mt-1">PDF, images, docs, videos up to 4MB</p>
                <input ref={fileInputRef} type="file" className="hidden" onChange={(e) => {
                  const f = e.target.files[0];
                  if (f) { setUploadFile_state(f); setUploadForm((p) => ({ ...p, name: f.name })); }
                }} />
              </div>
            ) : (
              <div className="flex items-center gap-3 bg-indigo-50 border border-indigo-200 rounded-xl px-4 py-3">
                <File size={18} className="text-indigo-500 flex-shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-slate-700 truncate">{uploadFile_state.name}</p>
                  <p className="text-xs text-slate-400">{(uploadFile_state.size / 1024).toFixed(1)} KB</p>
                </div>
                <button onClick={() => setUploadFile_state(null)} className="text-slate-400 hover:text-red-500">
                  <X size={16} />
                </button>
              </div>
            )}
            <div>
              <label className="block text-sm font-medium text-slate-600 mb-1.5">Display name</label>
              <input type="text" value={uploadForm.name} onChange={(e) => setUploadForm({ ...uploadForm, name: e.target.value })}
                placeholder="Optional custom name" className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-slate-600 mb-1.5">Folder</label>
                <select value={uploadForm.folder} onChange={(e) => setUploadForm({ ...uploadForm, folder: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500">
                  {folders.map((f) => <option key={f} value={f}>{f}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-600 mb-1.5">Tags</label>
                <input type="text" value={uploadForm.tags} onChange={(e) => setUploadForm({ ...uploadForm, tags: e.target.value })}
                  placeholder="lecture, notes" className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500" />
              </div>
            </div>
            <button onClick={handleFileUpload} disabled={!uploadFile_state || submitting}
              className="w-full bg-indigo-600 hover:bg-indigo-500 disabled:bg-indigo-300 text-white font-medium rounded-xl py-2.5 text-sm transition-colors">
              {submitting ? 'Uploading...' : 'Upload File'}
            </button>
          </div>
        </Modal>
      )}

      {/* Link Modal */}
      {showLinkModal && (
        <Modal title="Save Link" onClose={() => setShowLinkModal(false)}>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-600 mb-1.5">URL</label>
              <input autoFocus type="url" value={linkForm.url} onChange={(e) => setLinkForm({ ...linkForm, url: e.target.value })}
                placeholder="https://..." className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-600 mb-1.5">Name</label>
              <input type="text" value={linkForm.name} onChange={(e) => setLinkForm({ ...linkForm, name: e.target.value })}
                placeholder="e.g. React Docs, YouTube Tutorial" className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-slate-600 mb-1.5">Folder</label>
                <select value={linkForm.folder} onChange={(e) => setLinkForm({ ...linkForm, folder: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500">
                  {folders.map((f) => <option key={f} value={f}>{f}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-600 mb-1.5">Tags</label>
                <input type="text" value={linkForm.tags} onChange={(e) => setLinkForm({ ...linkForm, tags: e.target.value })}
                  placeholder="reference, tutorial" className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500" />
              </div>
            </div>
            <button onClick={handleSaveLink} disabled={!linkForm.url || submitting}
              className="w-full bg-indigo-600 hover:bg-indigo-500 disabled:bg-indigo-300 text-white font-medium rounded-xl py-2.5 text-sm transition-colors">
              {submitting ? 'Saving...' : 'Save Link'}
            </button>
          </div>
        </Modal>
      )}

      {/* Snippet Modal */}
      {showSnippetModal && (
        <Modal title="Add Snippet" onClose={() => setShowSnippetModal(false)}>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-600 mb-1.5">Name</label>
              <input autoFocus type="text" value={snippetForm.name} onChange={(e) => setSnippetForm({ ...snippetForm, name: e.target.value })}
                placeholder="e.g. JWT middleware, Login query" className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-slate-600 mb-1.5">Language</label>
                <select value={snippetForm.language} onChange={(e) => setSnippetForm({ ...snippetForm, language: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500">
                  {LANGUAGES.map((l) => <option key={l} value={l}>{l}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-600 mb-1.5">Color</label>
                <div className="flex gap-1.5 mt-1">
                  {SNIPPET_COLORS.map((c) => (
                    <button key={c} onClick={() => setSnippetForm({ ...snippetForm, color: c })}
                      className={`w-6 h-6 rounded-full transition-transform hover:scale-110 ${snippetForm.color === c ? 'ring-2 ring-offset-1 ring-slate-400 scale-110' : ''}`}
                      style={{ backgroundColor: c }} />
                  ))}
                </div>
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-600 mb-1.5">Code</label>
              <textarea value={snippetForm.content} onChange={(e) => setSnippetForm({ ...snippetForm, content: e.target.value })}
                placeholder="Paste your code here..."
                rows={6}
                className="w-full bg-slate-900 text-slate-100 border border-slate-700 rounded-lg px-3 py-2 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-slate-600 mb-1.5">Folder</label>
                <select value={snippetForm.folder} onChange={(e) => setSnippetForm({ ...snippetForm, folder: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500">
                  {folders.map((f) => <option key={f} value={f}>{f}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-600 mb-1.5">Tags</label>
                <input type="text" value={snippetForm.tags} onChange={(e) => setSnippetForm({ ...snippetForm, tags: e.target.value })}
                  placeholder="auth, api, util" className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500" />
              </div>
            </div>
            <button onClick={handleSaveSnippet} disabled={!snippetForm.name || !snippetForm.content || submitting}
              className="w-full bg-indigo-600 hover:bg-indigo-500 disabled:bg-indigo-300 text-white font-medium rounded-xl py-2.5 text-sm transition-colors">
              {submitting ? 'Saving...' : 'Save Snippet'}
            </button>
          </div>
        </Modal>
      )}

      {/* New Folder Modal */}
      {showFolderModal && (
        <Modal title="New Folder" onClose={() => setShowFolderModal(false)}>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-600 mb-1.5">Folder name</label>
              <input autoFocus type="text" value={newFolder} onChange={(e) => setNewFolder(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleAddFolder()}
                placeholder="e.g. Lectures, Projects, References"
                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500" />
            </div>
            <button onClick={handleAddFolder} disabled={!newFolder.trim()}
              className="w-full bg-indigo-600 hover:bg-indigo-500 disabled:bg-indigo-300 text-white font-medium rounded-xl py-2.5 text-sm transition-colors">
              Create Folder
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}