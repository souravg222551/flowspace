import { Plus } from 'lucide-react';
import { useWorkspace } from '../context/useWorkspace';

export default function NeedWorkspace({ title, text }) {
  const { newWorkspace } = useWorkspace();
  return (
    <div className="max-w-prose py-10">
      <h1 className="text-3xl font-bold">{title}</h1>
      <p className="mt-3 text-lg text-muted">{text}</p>
      <button onClick={newWorkspace} className="btn mt-6"><Plus size={18} /> Create workspace</button>
    </div>
  );
}
