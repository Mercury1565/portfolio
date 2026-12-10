import { useState } from 'react';
import { api, type State } from '../api';
import { useToast } from '../components/Toast';
import { fmtSize } from './shared';

const folders = [
  { value: '', label: 'General' },
  { value: 'papers', label: 'Papers' },
  { value: 'projects', label: 'Projects' },
  { value: 'research', label: 'Research' },
  { value: 'images', label: 'Images' },
  { value: 'notes', label: 'Notes' },
];

/** Every place a path is referenced, so we can warn before deleting a file that is in use. */
function usages(state: State, path: string) {
  const hay = JSON.stringify(state.profile) + JSON.stringify(state.collections);
  return hay.includes(path);
}

export function FilesView({ state, onChanged }: { state: State; onChanged: () => void }) {
  const toast = useToast();
  const [dir, setDir] = useState('');
  const [busy, setBusy] = useState(false);

  const upload = async (files: FileList | null) => {
    if (!files?.length) return;
    setBusy(true);
    try {
      for (const f of Array.from(files)) await api.upload(f, dir);
      toast(`Uploaded ${files.length} file${files.length > 1 ? 's' : ''}`);
      onChanged();
    } catch (e: any) {
      toast(e.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  const remove = async (path: string) => {
    const used = usages(state, path);
    if (!confirm(used ? `${path} is used on your site. Delete it anyway? (Links to it will break.)` : `Delete ${path}?`)) return;
    await api.deleteUpload(path);
    toast('Deleted');
    onChanged();
  };

  const files = state.uploads.filter((u) => !u.path.endsWith('.gitkeep'));

  return (
    <div className="view">
      <header className="view-head">
        <div>
          <h1>Files</h1>
          <p className="muted">Images, PDFs and other files hosted with your site, under /uploads.</p>
        </div>
      </header>
      <section
        className="panel dropzone"
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => { e.preventDefault(); upload(e.dataTransfer.files); }}
      >
        <p><strong>Drop files here</strong> or</p>
        <label className="btn primary">
          {busy ? 'Uploading…' : 'Choose files…'}
          <input type="file" multiple hidden onChange={(e) => { upload(e.target.files); e.target.value = ''; }} />
        </label>
        <label className="inline">
          into
          <select className="input" value={dir} onChange={(e) => setDir(e.target.value)}>
            {folders.map((f) => <option key={f.value} value={f.value}>{f.label}</option>)}
          </select>
        </label>
      </section>
      <ul className="file-grid" role="list">
        {files.map((f) => (
          <li key={f.path} className="file-card">
            <div className="file-thumb">
              {/\.(png|jpe?g|gif|webp|avif|svg)$/i.test(f.path) ? <img src={`${f.path}?v=${f.updated}`} alt="" loading="lazy" /> : <span>{f.path.split('.').pop()?.toUpperCase()}</span>}
            </div>
            <div className="file-meta">
              <code title={f.path}>{f.path}</code>
              <span className="muted small">{fmtSize(f.size)}{usages(state, f.path) ? ' · in use' : ''}</span>
            </div>
            <div className="file-actions">
              <button className="btn ghost small" onClick={() => { navigator.clipboard.writeText(f.path); toast('Path copied'); }}>Copy path</button>
              <a className="btn ghost small" href={f.path} target="_blank" rel="noreferrer">Open</a>
              <button className="btn ghost small danger" onClick={() => remove(f.path)}>Delete</button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
