import { useId, useRef, useState, type ReactNode } from 'react';
import { api } from '../api';
import type { Field } from '../fields';
import { useToast } from './Toast';

export type Errors = Record<string, string>;

type Props = {
  field: Field;
  value: any;
  onChange: (v: any) => void;
  errors: Errors;
  path: string;
};

const asArray = (v: unknown) => (Array.isArray(v) ? v : []);

export function FieldView({ field, value, onChange, errors, path }: Props) {
  const id = useId();
  const error = errors[path];
  const control = renderControl(field, value, onChange, errors, path, id);
  if (field.kind === 'checkbox') {
    return (
      <div className={`field checkbox ${field.wide ? 'wide' : ''}`}>
        <label className="check">
          <input id={id} type="checkbox" checked={!!value} onChange={(e) => onChange(e.target.checked)} />
          <span className="switch" aria-hidden="true" />
          <span>{field.label}</span>
        </label>
        {field.help && <p className="help">{field.help}</p>}
      </div>
    );
  }
  return (
    <div className={`field ${field.wide || ['group', 'list', 'links', 'paragraphs'].includes(field.kind) ? 'wide' : ''} ${error ? 'has-error' : ''}`}>
      {field.label && (
        <label className="label" htmlFor={id}>
          {field.label}
          {field.required && <span className="req" aria-label="required"> *</span>}
        </label>
      )}
      {control}
      {error && <p className="error" role="alert">{error}</p>}
      {field.help && <p className="help">{field.help}</p>}
    </div>
  );
}

function renderControl(field: Field, value: any, onChange: (v: any) => void, errors: Errors, path: string, id: string): ReactNode {
  switch (field.kind) {
    case 'text':
    case 'url':
    case 'email':
      return (
        <input id={id} className="input" type={field.kind === 'text' ? 'text' : field.kind} value={value ?? ''}
          placeholder={field.placeholder} onChange={(e) => onChange(e.target.value)} spellCheck={field.kind === 'text'} />
      );
    case 'number':
      return (
        <input id={id} className="input" type="number" value={value ?? ''} placeholder={field.placeholder}
          onChange={(e) => onChange(e.target.value === '' ? undefined : Number(e.target.value))} />
      );
    case 'date':
      return <input id={id} className="input" type="date" value={value ?? ''} onChange={(e) => onChange(e.target.value)} />;
    case 'textarea':
      return (
        <textarea id={id} className="input" rows={field.rows ?? 3} value={value ?? ''} placeholder={field.placeholder}
          onChange={(e) => onChange(e.target.value)} />
      );
    case 'select':
      return (
        <select id={id} className="input" value={value ?? ''} onChange={(e) => onChange(e.target.value)}>
          {field.options?.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      );
    case 'tags':
      return <TagsInput id={id} value={asArray(value)} onChange={onChange} placeholder={field.placeholder} />;
    case 'lines':
      return <LinesInput id={id} rows={field.rows} value={asArray(value)} onChange={onChange} />;
    case 'paragraphs':
      return <Paragraphs value={asArray(value)} onChange={onChange} />;
    case 'links':
      return <LinksInput value={asArray(value)} onChange={onChange} uploadDir={field.uploadDir ?? ''} errors={errors} path={path} />;
    case 'image':
    case 'file':
      return <UploadInput id={id} field={field} value={value ?? ''} onChange={onChange} />;
    case 'group':
      return (
        <div className="group">
          {field.fields!.map((f) => (
            <FieldView key={f.key} field={f} value={value?.[f.key]} errors={errors} path={`${path}.${f.key}`}
              onChange={(v) => onChange({ ...(value ?? {}), [f.key]: v })} />
          ))}
        </div>
      );
    case 'list':
      return <ListInput field={field} value={asArray(value)} onChange={onChange} errors={errors} path={path} />;
    default:
      return null;
  }
}

/** Comma-separated list that keeps the raw text while you type. */
function TagsInput({ id, value, onChange, placeholder }: { id: string; value: string[]; onChange: (v: string[]) => void; placeholder?: string }) {
  const [text, setText] = useState(value.join(', '));
  const last = useRef(value);
  if (last.current !== value && value.join(', ') !== text.split(',').map((s) => s.trim()).filter(Boolean).join(', ')) {
    last.current = value;
    setText(value.join(', '));
  }
  return (
    <>
      <input id={id} className="input" value={text} placeholder={placeholder ?? 'e.g. Python, PyTorch, LiDAR'}
        onChange={(e) => {
          setText(e.target.value);
          const next = e.target.value.split(',').map((s) => s.trim()).filter(Boolean);
          last.current = next;
          onChange(next);
        }} />
      {value.length > 0 && <div className="chips">{value.map((t) => <span key={t} className="chip">{t}</span>)}</div>}
    </>
  );
}

function LinesInput({ id, value, onChange, rows }: { id: string; value: string[]; onChange: (v: string[]) => void; rows?: number }) {
  const [text, setText] = useState(value.join('\n'));
  const last = useRef(value);
  if (last.current !== value && value.join('\n') !== text.split('\n').map((s) => s.trim()).filter(Boolean).join('\n')) {
    last.current = value;
    setText(value.join('\n'));
  }
  return (
    <textarea id={id} className="input" rows={rows ?? 4} value={text}
      onChange={(e) => {
        setText(e.target.value);
        const next = e.target.value.split('\n').map((s) => s.trim()).filter(Boolean);
        last.current = next;
        onChange(next);
      }} />
  );
}

function move<T>(arr: T[], from: number, to: number) {
  if (to < 0 || to >= arr.length) return arr;
  const next = [...arr];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}

function RowTools({ index, length, onMove, onRemove, removeLabel }: { index: number; length: number; onMove: (to: number) => void; onRemove: () => void; removeLabel: string }) {
  return (
    <div className="row-tools">
      <button type="button" className="icon" disabled={index === 0} onClick={() => onMove(index - 1)} aria-label="Move up">↑</button>
      <button type="button" className="icon" disabled={index === length - 1} onClick={() => onMove(index + 1)} aria-label="Move down">↓</button>
      <button type="button" className="icon danger" onClick={onRemove} aria-label={removeLabel}>✕</button>
    </div>
  );
}

function Paragraphs({ value, onChange }: { value: string[]; onChange: (v: string[]) => void }) {
  return (
    <div className="stack">
      {value.map((p, i) => (
        <div key={i} className="para-row">
          <textarea className="input" rows={6} value={p} aria-label={`Paragraph ${i + 1}`}
            onChange={(e) => onChange(value.map((x, j) => (j === i ? e.target.value : x)))} />
          <RowTools index={i} length={value.length} onMove={(to) => onChange(move(value, i, to))}
            onRemove={() => onChange(value.filter((_, j) => j !== i))} removeLabel={`Remove paragraph ${i + 1}`} />
        </div>
      ))}
      <button type="button" className="btn ghost small" onClick={() => onChange([...value, ''])}>+ Add paragraph</button>
    </div>
  );
}

function LinksInput({ value, onChange, uploadDir, errors, path }: { value: { label: string; url: string }[]; onChange: (v: any[]) => void; uploadDir: string; errors: Errors; path: string }) {
  const toast = useToast();
  const update = (i: number, patch: Partial<{ label: string; url: string }>) => onChange(value.map((l, j) => (j === i ? { ...l, ...patch } : l)));
  return (
    <div className="stack">
      {value.map((l, i) => (
        <div key={i} className="link-row">
          <input className="input" placeholder="Label (e.g. PDF)" value={l.label ?? ''} aria-label="Link label" onChange={(e) => update(i, { label: e.target.value })} />
          <input className="input" placeholder="https://… or upload →" value={l.url ?? ''} aria-label="Link URL" onChange={(e) => update(i, { url: e.target.value })} />
          <label className="btn ghost small file-btn">
            Upload
            <input type="file" hidden onChange={async (e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              try {
                const { path: p } = await api.upload(file, uploadDir);
                update(i, { url: p, label: l.label || (file.type === 'application/pdf' ? 'PDF' : file.name) });
                toast(`Uploaded ${file.name}`);
              } catch (err: any) {
                toast(err.message, 'error');
              }
              e.target.value = '';
            }} />
          </label>
          <RowTools index={i} length={value.length} onMove={(to) => onChange(move(value, i, to))}
            onRemove={() => onChange(value.filter((_, j) => j !== i))} removeLabel={`Remove link ${l.label || i + 1}`} />
          {(errors[`${path}.${i}.label`] || errors[`${path}.${i}.url`]) && (
            <p className="error">{errors[`${path}.${i}.label`] ?? errors[`${path}.${i}.url`]}</p>
          )}
        </div>
      ))}
      <button type="button" className="btn ghost small" onClick={() => onChange([...value, { label: '', url: '' }])}>+ Add link</button>
    </div>
  );
}

function ListInput({ field, value, onChange, errors, path }: { field: Field; value: any[]; onChange: (v: any[]) => void; errors: Errors; path: string }) {
  const [open, setOpen] = useState<number | null>(null);
  return (
    <div className="stack">
      {value.map((item, i) => (
        <div key={i} className={`list-item ${open === i ? 'open' : ''}`}>
          <div className="list-head">
            <button type="button" className="list-toggle" aria-expanded={open === i} onClick={() => setOpen(open === i ? null : i)}>
              <span className="chev" aria-hidden="true">›</span>
              {field.itemTitle?.(item) ?? `Item ${i + 1}`}
            </button>
            <RowTools index={i} length={value.length} onMove={(to) => { onChange(move(value, i, to)); setOpen(to); }}
              onRemove={() => { if (confirm('Remove this item?')) onChange(value.filter((_, j) => j !== i)); }} removeLabel="Remove" />
          </div>
          {open === i && (
            <div className="group">
              {field.fields!.map((f) => (
                <FieldView key={f.key} field={f} value={item?.[f.key]} errors={errors} path={`${path}.${i}.${f.key}`}
                  onChange={(v) => onChange(value.map((x, j) => (j === i ? { ...x, [f.key]: v } : x)))} />
              ))}
            </div>
          )}
        </div>
      ))}
      <button type="button" className="btn ghost small" onClick={() => { onChange([...value, {}]); setOpen(value.length); }}>
        + Add {field.label ? field.label.toLowerCase() : 'item'}
      </button>
    </div>
  );
}

const monthYear = () => new Date().toLocaleString('en-US', { month: 'short', year: 'numeric' });

function UploadInput({ id, field, value, onChange }: { id: string; field: Field; value: string; onChange: (v: any, extra?: Record<string, any>) => void }) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [bust, setBust] = useState(0);
  const isImage = field.kind === 'image';
  const choose = async (file: File | undefined) => {
    if (!file) return;
    if (isImage && !file.type.startsWith('image/')) return toast('Please choose an image file', 'error');
    if (field.accept === 'application/pdf' && file.type !== 'application/pdf') return toast('Please choose a PDF', 'error');
    setBusy(true);
    try {
      const ext = file.name.includes('.') ? file.name.slice(file.name.lastIndexOf('.')).toLowerCase() : '';
      const name = field.fixedName ? (field.fixedName.includes('.') ? field.fixedName : `${field.fixedName}${ext}`) : file.name;
      const { path } = await api.upload(file, field.uploadDir ?? '', name);
      onChange(path);
      if (field.key === 'cv') window.dispatchEvent(new CustomEvent('cv-uploaded', { detail: monthYear() }));
      setBust(Date.now());
      toast(`Uploaded ${file.name}. Save to keep the change.`);
    } catch (err: any) {
      toast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };
  return (
    <div
      className={`upload ${isImage ? 'is-image' : ''}`}
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => { e.preventDefault(); choose(e.dataTransfer.files[0]); }}
    >
      {isImage && (
        <div className="thumb">{value ? <img src={`${value}?v=${bust}`} alt="" /> : <span>No image</span>}</div>
      )}
      <div className="upload-body">
        <input id={id} className="input mono" value={value} placeholder={isImage ? '/uploads/…' : 'No file yet'} onChange={(e) => onChange(e.target.value)} />
        <div className="upload-actions">
          <label className={`btn small ${busy ? 'busy' : ''}`}>
            {busy ? 'Uploading…' : value ? 'Replace…' : 'Upload…'}
            <input type="file" hidden accept={field.accept ?? (isImage ? 'image/*' : undefined)} onChange={(e) => { choose(e.target.files?.[0]); e.target.value = ''; }} />
          </label>
          {value && !isImage && <a className="btn ghost small" href={value} target="_blank" rel="noreferrer">Open</a>}
          {value && <button type="button" className="btn ghost small" onClick={() => onChange('')}>Remove</button>}
          <span className="help">or drop a file here</span>
        </div>
      </div>
    </div>
  );
}
