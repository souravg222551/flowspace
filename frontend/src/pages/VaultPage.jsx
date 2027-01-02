import { useEffect, useState } from 'react';
import { Check, Code, Copy, FileText, Film, Image, Link2, Pin, Trash2, Upload } from 'lucide-react';
import Alert from '../components/Alert';
import Modal from '../components/Modal';
import NeedWorkspace from '../components/NeedWorkspace';
import { deleteResource, getResources, saveLink, saveSnippet, updateResource, uploadFile } from '../api/resources';
import { useWorkspace } from '../context/useWorkspace';
import { errorText } from '../utils/format';

const TYPES = [
  { id: 'all', label: 'Everything' },
  { id: 'file', label: 'Files' },
  { id: 'link', label: 'Links' },
  { id: 'snippet', label: 'Code' },
];
const LANGUAGES = ['javascript', 'typescript', 'python', 'html', 'css', 'sql', 'bash', 'json', 'text'];
const MAX_BYTES = 4 * 1024 * 1024;
const FILE_TYPES = '.jpg,.jpeg,.png,.gif,.pdf,.doc,.docx,.txt,.mp4,.webm';

const formatSize = (bytes) => (bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`);

// Only open web links. A saved address could also be a script.
const isWebLink = (url) => /^https?:\/\//i.test(url || '');

const ICONS = { link: Link2, snippet: Code, image: Image, video: Film };

function Item({ item, onPin, onDelete }) {
  const [copied, setCopied] = useState(false);
  const Icon = ICONS[item.type] || ICONS[item.fileType] || FileText;
  const address = item.type === 'file' ? item.fileUrl : item.url;
  const details = {
    file: [item.fileType?.toUpperCase(), item.fileSize && formatSize(item.fileSize)],
    link: [item.url?.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')],
    snippet: [item.language],
  }[item.type];

  const copy = async () => {
    await navigator.clipboard.writeText(item.type === 'snippet' ? item.content : address);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <li className="p-4">
      <div className="flex items-start gap-3">
        <Icon size={22} className="mt-0.5 shrink-0 text-pen" />
        <div className="min-w-0 flex-1">
          {isWebLink(address)
            ? <a href={address} target="_blank" rel="noreferrer" className="font-semibold break-words hover:text-pen hover:underline">{item.name}</a>
            : <span className="font-semibold break-words">{item.name}</span>}
          <p className="truncate text-sm text-muted">{[...details, item.folder !== 'General' && `in ${item.folder}`, ...(item.tags || []).filter(Boolean).map((t) => `#${t}`)].filter(Boolean).join(', ')}</p>
        </div>
        <div className="-my-1.5 flex">
          <button onClick={copy} className="btn-icon" aria-label={`Copy ${item.name}`} title="Copy">{copied ? <Check size={18} className="text-ok" /> : <Copy size={18} />}</button>
          <button onClick={() => onPin(item)} className="btn-icon" aria-label={`${item.isPinned ? 'Unpin' : 'Pin'} ${item.name}`} title={item.isPinned ? 'Unpin' : 'Pin'}><Pin size={18} className={item.isPinned ? 'fill-pen text-pen' : ''} /></button>
          <button onClick={() => onDelete(item)} className="btn-icon hover:text-danger" aria-label={`Delete ${item.name}`} title="Delete"><Trash2 size={18} /></button>
        </div>
      </div>
      {item.type === 'snippet' && <pre className="mt-3 max-h-48 overflow-auto rounded-md bg-ink p-4 text-sm text-white">{item.content}</pre>}
    </li>
  );
}

function AddForm({ type, folders, onSave }) {
  const [form, setForm] = useState({ name: '', url: '', content: '', language: 'javascript', folder: 'General', tags: '' });
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const set = (key) => (e) => setForm((all) => ({ ...all, [key]: e.target.value }));

  const chooseFile = (event) => {
    const next = event.target.files[0] || null;
    const tooBig = next?.size > MAX_BYTES;
    setError(tooBig ? 'This file is over 4 MB. Choose a smaller one.' : '');
    setFile(tooBig ? null : next);
  };

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      await onSave({ ...form, name: form.name.trim(), folder: form.folder.trim() || 'General' }, file);
    } catch (err) {
      setError(errorText(err));
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <Alert>{error}</Alert>
      {type === 'file' && (
        <label className="block font-semibold">File
          <input type="file" required accept={FILE_TYPES} onChange={chooseFile} className="field file:mr-3 file:rounded file:border-0 file:bg-pen-soft file:px-3 file:py-1 file:font-semibold file:text-pen" />
          <span className="mt-1 block text-sm font-normal text-muted">Image, PDF, Word, text or video, up to 4 MB</span>
        </label>
      )}
      {type === 'link' && <label className="block font-semibold">Web address<input type="url" required autoFocus pattern="https?://.+" title="Start with https://" value={form.url} onChange={set('url')} placeholder="https://" className="field" /></label>}
      <label className="block font-semibold">Name{type !== 'snippet' && <span className="font-normal text-muted"> (optional)</span>}
        <input required={type === 'snippet'} autoFocus={type === 'snippet'} maxLength={120} value={form.name} onChange={set('name')} className="field" />
      </label>
      {type === 'snippet' && (
        <>
          <label className="block font-semibold">Language<select value={form.language} onChange={set('language')} className="field">{LANGUAGES.map((l) => <option key={l}>{l}</option>)}</select></label>
          <label className="block font-semibold">Code<textarea required rows={6} spellCheck={false} value={form.content} onChange={set('content')} className="field font-mono text-sm" /></label>
        </>
      )}
      <div className="grid grid-cols-2 gap-4">
        <label className="font-semibold">Folder<input list="folders" maxLength={60} value={form.folder} onChange={set('folder')} className="field" /></label>
        <datalist id="folders">{folders.map((f) => <option key={f} value={f} />)}</datalist>
        <label className="font-semibold">Tags<input value={form.tags} onChange={set('tags')} placeholder="college, sql" className="field" /></label>
      </div>
      <button disabled={busy} className="btn w-full">{busy ? 'Saving...' : 'Save'}</button>
    </form>
  );
}

function Vault({ workspaceId }) {
  const [items, setItems] = useState(null);
  const [type, setType] = useState('all');
  const [folder, setFolder] = useState('');
  const [search, setSearch] = useState('');
  const [adding, setAdding] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    getResources(workspaceId).then((res) => setItems(res.data)).catch((err) => setError(errorText(err)));
  }, [workspaceId]);

  const folders = [...new Set(['General', ...(items || []).map((i) => i.folder)])].sort();
  const query = search.trim().toLowerCase();
  const shown = (items || [])
    .filter((i) => (type === 'all' || i.type === type) && (!folder || i.folder === folder))
    .filter((i) => !query || [i.name, i.url, ...(i.tags || [])].some((text) => text?.toLowerCase().includes(query)))
    .sort((a, b) => b.isPinned - a.isPinned);

  const save = async (form, file) => {
    let res;
    if (adding === 'file') {
      const body = new FormData();
      body.append('workspace', workspaceId); // text fields go before the file
      body.append('name', form.name || file.name);
      body.append('folder', form.folder);
      body.append('tags', form.tags);
      body.append('file', file);
      res = await uploadFile(body);
    } else {
      res = await (adding === 'link' ? saveLink : saveSnippet)({ ...form, workspace: workspaceId });
    }
    setItems((all) => [res.data, ...all]);
    setAdding('');
  };

  const run = async (action) => {
    setError('');
    try {
      await action();
    } catch (err) {
      setError(errorText(err));
    }
  };

  const pin = (item) => run(async () => {
    const res = await updateResource(item._id, { isPinned: !item.isPinned });
    setItems((all) => all.map((i) => (i._id === item._id ? res.data : i)));
  });

  const remove = (item) => window.confirm(`Delete "${item.name}"?`) && run(async () => {
    await deleteResource(item._id);
    setItems((all) => all.filter((i) => i._id !== item._id));
  });

  return (
    <>
      <title>Vault | FlowSpace</title>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold">Vault</h1>
        <div className="flex flex-wrap gap-2">
          <button onClick={() => setAdding('file')} className="btn"><Upload size={18} /> Upload file</button>
          <button onClick={() => setAdding('link')} className="btn-plain"><Link2 size={18} /> Save link</button>
          <button onClick={() => setAdding('snippet')} className="btn-plain"><Code size={18} /> Save code</button>
        </div>
      </div>
      {error && <div className="mt-4"><Alert>{error}</Alert></div>}

      {items?.length === 0 && <p className="mt-6 max-w-prose text-lg text-muted">Nothing here yet. Keep files, useful links and pieces of code in one place.</p>}
      {items?.length > 0 && (
        <>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <div role="group" aria-label="Type" className="flex max-w-full overflow-x-auto rounded-md border border-line bg-white p-1">
              {TYPES.map((t) => (
                <button key={t.id} onClick={() => setType(t.id)} aria-pressed={type === t.id} className={`rounded px-3 py-1.5 font-semibold ${type === t.id ? 'bg-pen text-white' : 'text-muted hover:text-pen'}`}>{t.label}</button>
              ))}
            </div>
            {folders.length > 1 && (
              <select aria-label="Folder" value={folder} onChange={(e) => setFolder(e.target.value)} className="field mt-0 w-auto">
                <option value="">All folders</option>
                {folders.map((f) => <option key={f}>{f}</option>)}
              </select>
            )}
            <input type="search" aria-label="Search the vault" placeholder="Search name or tag" value={search} onChange={(e) => setSearch(e.target.value)} className="field mt-0 min-w-48 flex-1" />
          </div>
          {shown.length > 0
            ? <ul className="panel mt-4 divide-y divide-line">{shown.map((item) => <Item key={item._id} item={item} onPin={pin} onDelete={remove} />)}</ul>
            : <p className="mt-6 text-lg text-muted">Nothing matches.</p>}
        </>
      )}

      {adding && (
        <Modal title={{ file: 'Upload file', link: 'Save link', snippet: 'Save code' }[adding]} onClose={() => setAdding('')}>
          <AddForm type={adding} folders={folders} onSave={save} />
        </Modal>
      )}
    </>
  );
}

export default function VaultPage() {
  const { loaded, workspace } = useWorkspace();
  if (!loaded) return <p className="text-muted">Loading...</p>;
  if (!workspace) return <NeedWorkspace title="Vault" text="Create a workspace first. It holds your files, projects and notes." />;
  return <Vault key={workspace._id} workspaceId={workspace._id} />;
}
