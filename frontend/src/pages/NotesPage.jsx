import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Placeholder from '@tiptap/extension-placeholder';
import Underline from '@tiptap/extension-underline';
import Highlight from '@tiptap/extension-highlight';
import CharacterCount from '@tiptap/extension-character-count';
import {
  Plus, Trash2, Pin, PinOff, Bold, Italic, Underline as UnderlineIcon,
  Heading1, Heading2, List, ListOrdered, Code, Highlighter,
  FileText, Search, ArrowLeft,
} from 'lucide-react';
import Sidebar from '../components/Sidebar';
import { getNotes, createNote, updateNote, deleteNote } from '../api/notes';
import { getWorkspaces } from '../api/workspaces';
import { getProjects } from '../api/projects';

const COVER_COLORS = [
  '#6366f1', '#8b5cf6', '#ec4899', '#f59e0b',
  '#10b981', '#3b82f6', '#ef4444', '#14b8a6',
];

const EMOJIS = ['📝', '💡', '🎯', '🚀', '📌', '🔥', '⭐', '💎', '🧠', '📚'];

function ToolbarButton({ onClick, active, children, title }) {
  return (
    <button
      onMouseDown={(e) => { e.preventDefault(); onClick(); }}
      title={title}
      className={`p-1.5 rounded-md transition-colors ${
        active
          ? 'bg-indigo-100 text-indigo-600'
          : 'text-slate-500 hover:text-slate-700 hover:bg-slate-100'
      }`}
    >
      {children}
    </button>
  );
}

function EditorToolbar({ editor }) {
  if (!editor) return null;
  return (
    <div className="flex items-center gap-0.5 px-4 py-2 border-b border-slate-100 flex-wrap bg-white">
      <ToolbarButton onClick={() => editor.chain().focus().toggleBold().run()} active={editor.isActive('bold')} title="Bold"><Bold size={15} /></ToolbarButton>
      <ToolbarButton onClick={() => editor.chain().focus().toggleItalic().run()} active={editor.isActive('italic')} title="Italic"><Italic size={15} /></ToolbarButton>
      <ToolbarButton onClick={() => editor.chain().focus().toggleUnderline().run()} active={editor.isActive('underline')} title="Underline"><UnderlineIcon size={15} /></ToolbarButton>
      <ToolbarButton onClick={() => editor.chain().focus().toggleHighlight().run()} active={editor.isActive('highlight')} title="Highlight"><Highlighter size={15} /></ToolbarButton>
      <div className="w-px h-5 bg-slate-200 mx-1" />
      <ToolbarButton onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()} active={editor.isActive('heading', { level: 1 })} title="Heading 1"><Heading1 size={15} /></ToolbarButton>
      <ToolbarButton onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()} active={editor.isActive('heading', { level: 2 })} title="Heading 2"><Heading2 size={15} /></ToolbarButton>
      <div className="w-px h-5 bg-slate-200 mx-1" />
      <ToolbarButton onClick={() => editor.chain().focus().toggleBulletList().run()} active={editor.isActive('bulletList')} title="Bullet List"><List size={15} /></ToolbarButton>
      <ToolbarButton onClick={() => editor.chain().focus().toggleOrderedList().run()} active={editor.isActive('orderedList')} title="Numbered List"><ListOrdered size={15} /></ToolbarButton>
      <ToolbarButton onClick={() => editor.chain().focus().toggleCodeBlock().run()} active={editor.isActive('codeBlock')} title="Code Block"><Code size={15} /></ToolbarButton>
    </div>
  );
}

export default function NotesPage() {
  const [workspaces, setWorkspaces] = useState([]);
  const [allProjects, setAllProjects] = useState([]);
  const [selectedWorkspace, setSelectedWorkspace] = useState(null);
  const [notes, setNotes] = useState([]);
  const [selectedNote, setSelectedNote] = useState(null);
  const [title, setTitle] = useState('');
  const [search, setSearch] = useState('');
  const [saving, setSaving] = useState(false);
  const [lastSaved, setLastSaved] = useState(null);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [showColorPicker, setShowColorPicker] = useState(false);
  const navigate = useNavigate();
  const saveTimerRef = useRef(null);
  const selectedNoteRef = useRef(null);

  // Keep ref in sync so the debounced save always has current note
  useEffect(() => {
    selectedNoteRef.current = selectedNote;
  }, [selectedNote]);

  const editor = useEditor({
    extensions: [
      StarterKit,
      Underline,
      Highlight,
      CharacterCount,
      Placeholder.configure({
        placeholder: 'Start writing your note...',
      }),
    ],
    content: {},
    editorProps: {
      attributes: {
        class: 'prose prose-slate max-w-none focus:outline-none min-h-96 px-8 py-6 text-slate-700',
      },
    },
    onUpdate: ({ editor }) => {
      const note = selectedNoteRef.current;
      if (!note) return;
      // Debounce via ref timer
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
      saveTimerRef.current = setTimeout(async () => {
        setSaving(true);
        try {
          await updateNote(note._id, { content: editor.getJSON() });
          setLastSaved(new Date());
        } catch (err) {
          console.error(err);
        } finally {
          setSaving(false);
        }
      }, 1000);
    },
  });

  useEffect(() => {
    getWorkspaces().then((res) => {
      setWorkspaces(res.data);
      if (res.data.length > 0) setSelectedWorkspace(res.data[0]);
    });
  }, []);

  useEffect(() => {
    if (!selectedWorkspace) return;
    getNotes(selectedWorkspace._id).then((res) => setNotes(res.data));
    getProjects(selectedWorkspace._id).then((res) => setAllProjects(res.data));
  }, [selectedWorkspace]);

  const handleSelectNote = (note) => {
    setSelectedNote(note);
    setTitle(note.title);
    if (editor) editor.commands.setContent(note.content || {});
    setLastSaved(new Date(note.updatedAt));
    setShowEmojiPicker(false);
    setShowColorPicker(false);
  };

  const handleCreateNote = async () => {
    if (!selectedWorkspace) return;
    try {
      const res = await createNote({ workspace: selectedWorkspace._id });
      setNotes((prev) => [res.data, ...prev]);
      handleSelectNote(res.data);
    } catch (err) { console.error(err); }
  };

  const handleTitleChange = async (e) => {
    const newTitle = e.target.value;
    setTitle(newTitle);
    if (!selectedNote) return;
    try {
      await updateNote(selectedNote._id, { title: newTitle });
      setNotes((prev) => prev.map((n) => n._id === selectedNote._id ? { ...n, title: newTitle } : n));
      setLastSaved(new Date());
    } catch (err) { console.error(err); }
  };

  const handleDelete = async (noteId, e) => {
    e.stopPropagation();
    if (!window.confirm('Delete this note?')) return;
    try {
      await deleteNote(noteId);
      setNotes((prev) => prev.filter((n) => n._id !== noteId));
      if (selectedNote?._id === noteId) {
        setSelectedNote(null);
        setTitle('');
        if (editor) editor.commands.setContent({});
      }
    } catch (err) { console.error(err); }
  };

  const handlePin = async (note, e) => {
    e.stopPropagation();
    try {
      const res = await updateNote(note._id, { isPinned: !note.isPinned });
      setNotes((prev) =>
        prev.map((n) => n._id === note._id ? res.data : n)
          .sort((a, b) => b.isPinned - a.isPinned)
      );
    } catch (err) { console.error(err); }
  };

  const handleEmojiChange = async (emoji) => {
    if (!selectedNote) return;
    setShowEmojiPicker(false);
    try {
      const res = await updateNote(selectedNote._id, { emoji });
      setSelectedNote(res.data);
      setNotes((prev) => prev.map((n) => n._id === res.data._id ? res.data : n));
    } catch (err) { console.error(err); }
  };

  const handleColorChange = async (color) => {
    if (!selectedNote) return;
    setShowColorPicker(false);
    try {
      const res = await updateNote(selectedNote._id, { coverColor: color });
      setSelectedNote(res.data);
      setNotes((prev) => prev.map((n) => n._id === res.data._id ? res.data : n));
    } catch (err) { console.error(err); }
  };

  const filteredNotes = notes.filter((n) =>
    n.title.toLowerCase().includes(search.toLowerCase())
  );

  const wordCount = editor?.storage?.characterCount?.words() || 0;

  return (
    <div className="min-h-screen bg-white flex">
      <Sidebar
        workspaces={workspaces}
        projects={allProjects}
        selectedWorkspace={selectedWorkspace}
        onSelectWorkspace={(ws) => { setSelectedWorkspace(ws); setNotes([]); setSelectedNote(null); }}
        onCreateWorkspace={() => navigate('/dashboard')}
        onCreateProject={() => navigate('/dashboard')}
      />

      {/* Notes list panel */}
      <div className="ml-64 w-64 border-r border-slate-100 flex flex-col h-screen sticky top-0 bg-white">
        <div className="px-4 py-4 border-b border-slate-100">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <button onClick={() => navigate('/dashboard')} className="text-slate-400 hover:text-slate-600 transition-colors">
                <ArrowLeft size={16} />
              </button>
              <h2 className="text-sm font-semibold text-slate-700">Notes</h2>
              <span className="text-xs text-slate-400 bg-slate-100 px-1.5 py-0.5 rounded-full">{notes.length}</span>
            </div>
            <button
              onClick={handleCreateNote}
              className="w-7 h-7 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg flex items-center justify-center transition-colors"
            >
              <Plus size={14} />
            </button>
          </div>
          <div className="relative">
            <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search notes..."
              className="w-full pl-7 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-600 placeholder-slate-400"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto py-2">
          {filteredNotes.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-40 text-center px-4">
              <FileText size={24} className="text-slate-300 mb-2" />
              <p className="text-xs text-slate-400">{search ? 'No notes found' : 'No notes yet'}</p>
              {!search && (
                <button onClick={handleCreateNote} className="mt-2 text-xs text-indigo-500 hover:text-indigo-600 font-medium">
                  Create your first note
                </button>
              )}
            </div>
          ) : (
            filteredNotes.map((note) => (
              <div
                key={note._id}
                onClick={() => handleSelectNote(note)}
                className={`group flex items-start gap-2 px-3 py-2.5 mx-2 rounded-lg cursor-pointer transition-colors ${
                  selectedNote?._id === note._id ? 'bg-indigo-50' : 'hover:bg-slate-50'
                }`}
              >
                <span className="text-base flex-shrink-0 mt-0.5">{note.emoji}</span>
                <div className="flex-1 min-w-0">
                  <p className={`text-xs font-medium truncate ${selectedNote?._id === note._id ? 'text-indigo-700' : 'text-slate-700'}`}>
                    {note.title || 'Untitled'}
                  </p>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {new Date(note.updatedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                  </p>
                </div>
                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button onClick={(e) => handlePin(note, e)} className="text-slate-400 hover:text-indigo-500" title={note.isPinned ? 'Unpin' : 'Pin'}>
                    {note.isPinned ? <PinOff size={12} /> : <Pin size={12} />}
                  </button>
                  <button onClick={(e) => handleDelete(note._id, e)} className="text-slate-400 hover:text-red-500">
                    <Trash2 size={12} />
                  </button>
                </div>
                {note.isPinned && <Pin size={10} className="text-indigo-400 flex-shrink-0 mt-1" />}
              </div>
            ))
          )}
        </div>
      </div>

      {/* Editor */}
      <div className="flex-1 flex flex-col h-screen overflow-hidden">
        {selectedNote ? (
          <>
            <div className="h-2 w-full flex-shrink-0" style={{ backgroundColor: selectedNote.coverColor }} />
            <div className="px-8 pt-6 pb-2 border-b border-slate-100 flex-shrink-0 bg-white">
              <div className="flex items-center gap-3 mb-3">
                <div className="relative">
                  <button
                    onClick={() => { setShowEmojiPicker(!showEmojiPicker); setShowColorPicker(false); }}
                    className="text-3xl hover:bg-slate-100 rounded-lg p-1 transition-colors"
                  >
                    {selectedNote.emoji}
                  </button>
                  {showEmojiPicker && (
                    <div className="absolute top-12 left-0 bg-white border border-slate-200 rounded-xl shadow-lg p-3 z-10 flex flex-wrap gap-2 w-48">
                      {EMOJIS.map((e) => (
                        <button key={e} onClick={() => handleEmojiChange(e)} className="text-xl hover:bg-slate-100 rounded-lg p-1">{e}</button>
                      ))}
                    </div>
                  )}
                </div>
                <div className="relative">
                  <button
                    onClick={() => { setShowColorPicker(!showColorPicker); setShowEmojiPicker(false); }}
                    className="w-5 h-5 rounded-full border-2 border-white shadow-sm hover:scale-110 transition-transform"
                    style={{ backgroundColor: selectedNote.coverColor }}
                    title="Change color"
                  />
                  {showColorPicker && (
                    <div className="absolute top-8 left-0 bg-white border border-slate-200 rounded-xl shadow-lg p-3 z-10 flex flex-wrap gap-2 w-40">
                      {COVER_COLORS.map((c) => (
                        <button
                          key={c}
                          onClick={() => handleColorChange(c)}
                          className={`w-7 h-7 rounded-full hover:scale-110 transition-transform ${selectedNote.coverColor === c ? 'ring-2 ring-offset-2 ring-slate-400' : ''}`}
                          style={{ backgroundColor: c }}
                        />
                      ))}
                    </div>
                  )}
                </div>
              </div>
              <input
                type="text"
                value={title}
                onChange={handleTitleChange}
                placeholder="Untitled"
                className="w-full text-3xl font-bold text-slate-800 placeholder-slate-300 focus:outline-none bg-transparent"
              />
              <div className="flex items-center gap-3 mt-2 text-xs text-slate-400">
                <span>{saving ? 'Saving...' : lastSaved ? `Saved ${lastSaved.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}` : ''}</span>
                {wordCount > 0 && <><span>·</span><span>{wordCount} words</span></>}
              </div>
            </div>
            <EditorToolbar editor={editor} />
            <div className="flex-1 overflow-y-auto bg-white" onClick={() => editor?.commands.focus()}>
              <EditorContent editor={editor} />
            </div>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-center p-8">
            <div className="w-20 h-20 bg-indigo-50 rounded-2xl flex items-center justify-center mb-4">
              <FileText size={36} className="text-indigo-300" />
            </div>
            <h3 className="text-lg font-semibold text-slate-700 mb-2">
              {notes.length === 0 ? 'No notes yet' : 'Select a note'}
            </h3>
            <p className="text-slate-400 text-sm mb-6 max-w-sm">
              {notes.length === 0
                ? 'Create your first note to capture ideas, plans, and anything worth remembering.'
                : 'Pick a note from the list to start reading or editing.'}
            </p>
            {notes.length === 0 && (
              <button
                onClick={handleCreateNote}
                className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium px-5 py-2.5 rounded-lg transition-colors"
              >
                <Plus size={16} />
                Create Note
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}