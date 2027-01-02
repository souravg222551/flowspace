import { useCallback, useEffect, useRef, useState } from 'react';
import { EditorContent, useEditor, useEditorState } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Placeholder from '@tiptap/extension-placeholder';
import Highlight from '@tiptap/extension-highlight';
import { Bold, Code, Heading1, Heading2, Highlighter, Italic, List, ListOrdered, Underline } from 'lucide-react';
import { updateNote } from '../api/notes';
import { errorText, plural } from '../utils/format';

const EMOJIS = ['📝', '💡', '🎯', '🚀', '📌', '🔥', '⭐', '💎', '🧠', '📚'];
const SAVE_DELAY = 800;

const TOOLS = [
  { label: 'Bold', icon: Bold, active: ['bold'], run: (c) => c.toggleBold() },
  { label: 'Italic', icon: Italic, active: ['italic'], run: (c) => c.toggleItalic() },
  { label: 'Underline', icon: Underline, active: ['underline'], run: (c) => c.toggleUnderline() },
  { label: 'Highlight', icon: Highlighter, active: ['highlight'], run: (c) => c.toggleHighlight() },
  { label: 'Large heading', icon: Heading1, active: ['heading', { level: 1 }], run: (c) => c.toggleHeading({ level: 1 }) },
  { label: 'Small heading', icon: Heading2, active: ['heading', { level: 2 }], run: (c) => c.toggleHeading({ level: 2 }) },
  { label: 'Bullet list', icon: List, active: ['bulletList'], run: (c) => c.toggleBulletList() },
  { label: 'Numbered list', icon: ListOrdered, active: ['orderedList'], run: (c) => c.toggleOrderedList() },
  { label: 'Code', icon: Code, active: ['codeBlock'], run: (c) => c.toggleCodeBlock() },
];

/** Edits one note. Use the note's id as the key, so each note has its own editor and its own unsaved changes. */
export default function NoteEditor({ note, onChange }) {
  const [status, setStatus] = useState('Saved');
  const unsaved = useRef(null);
  const timer = useRef(null);

  const saveNow = useCallback(async () => {
    clearTimeout(timer.current);
    const changes = unsaved.current;
    if (!changes) return;
    unsaved.current = null;
    try {
      await updateNote(note._id, changes);
      if (!unsaved.current) setStatus('Saved');
    } catch (err) {
      unsaved.current = { ...changes, ...unsaved.current }; // keep them for the next try
      setStatus(`Not saved. ${errorText(err)}`);
    }
  }, [note._id]);

  const change = (changes) => {
    unsaved.current = { ...unsaved.current, ...changes };
    onChange(note._id, changes);
    setStatus('Saving...');
    clearTimeout(timer.current);
    timer.current = setTimeout(saveNow, SAVE_DELAY);
  };

  // Save at once when the person opens another note, another page or another app.
  useEffect(() => {
    const onHide = () => document.visibilityState === 'hidden' && saveNow();
    document.addEventListener('visibilitychange', onHide);
    return () => {
      document.removeEventListener('visibilitychange', onHide);
      saveNow();
    };
  }, [saveNow]);

  const editor = useEditor({
    extensions: [StarterKit, Highlight, Placeholder.configure({ placeholder: 'Start writing...' })],
    content: note.content?.type ? note.content : '',
    editorProps: { attributes: { 'aria-label': 'Note text' } },
    onUpdate: ({ editor: e }) => change({ content: e.getJSON() }),
  });

  const { active, words } = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      active: TOOLS.map((tool) => e.isActive(...tool.active)),
      words: e.getText().split(/\s+/).filter(Boolean).length,
    }),
  });

  return (
    <div className="panel">
      <div className="p-4 sm:px-6">
        <div className="flex items-center gap-3">
          <select aria-label="Note icon" value={note.emoji} onChange={(e) => change({ emoji: e.target.value })} className="rounded-md border border-line bg-white px-1.5 py-2 text-xl">
            {[...new Set([...EMOJIS, note.emoji])].map((emoji) => <option key={emoji}>{emoji}</option>)}
          </select>
          <input aria-label="Note title" maxLength={200} value={note.title} onChange={(e) => change({ title: e.target.value })} placeholder="Untitled" className="min-w-0 flex-1 rounded-md bg-transparent py-1 text-2xl font-bold" />
        </div>
        <p role="status" className={`mt-2 text-sm ${status.startsWith('Not') ? 'font-semibold text-danger' : 'text-muted'}`}>{status}{words > 0 && `, ${plural(words, 'word')}`}</p>
      </div>
      <div role="toolbar" aria-label="Text style" className="flex flex-wrap gap-1 border-y border-line px-3 py-1.5">
        {TOOLS.map((tool, i) => (
          <button
            key={tool.label}
            type="button"
            title={tool.label}
            aria-label={tool.label}
            aria-pressed={active[i]}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => tool.run(editor.chain().focus()).run()}
            className={`btn-icon ${active[i] ? 'bg-pen-soft text-pen' : ''}`}
          >
            <tool.icon size={18} />
          </button>
        ))}
      </div>
      <EditorContent editor={editor} className="px-4 py-5 text-lg sm:px-6" />
    </div>
  );
}
