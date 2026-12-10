import { useEffect, useMemo, useRef, useState } from 'react';
import { api, ApiError, type Entry } from '../api';
import { bibtexToPublication } from '../bibtex';
import { FieldView, type Errors } from '../components/Fields';
import { useToast } from '../components/Toast';
import type { CollectionConfig } from '../fields';
import { slugify } from '../fields';
import { useSaveShortcut } from './shared';

export function CollectionList({ config, entries, onOpen, onNew }: {
  config: CollectionConfig;
  entries: Entry[];
  onOpen: (slug: string) => void;
  onNew: () => void;
}) {
  const sorted = [...entries].sort(config.sort);
  return (
    <div className="view">
      <header className="view-head">
        <div>
          <h1>{config.label}</h1>
          <p className="muted">{config.description}</p>
        </div>
        <div className="head-actions">
          <button className="btn primary" onClick={onNew}>+ New {config.singular}</button>
        </div>
      </header>
      {sorted.length === 0 ? (
        <div className="empty panel">
          <p>No {config.label.toLowerCase()} yet.</p>
          <button className="btn primary" onClick={onNew}>Add the first {config.singular}</button>
        </div>
      ) : (
        <ul className="entry-list" role="list">
          {sorted.map((e) => (
            <li key={e.slug}>
              <button className="entry-row" onClick={() => onOpen(e.slug)}>
                <span className="entry-title">{config.titleOf(e.data, e.body)}</span>
                {config.subtitleOf && <span className="entry-sub">{config.subtitleOf(e.data)}</span>}
                <span className="chev" aria-hidden="true">›</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

type EditorProps = {
  config: CollectionConfig;
  entry: Entry | null;
  onBack: () => void;
  onSaved: (slug: string) => void;
  onDeleted: () => void;
  onDirty: (dirty: boolean) => void;
  onPreview: (path: string) => void;
};

export function EntryEditor({ config, entry, onBack, onSaved, onDeleted, onDirty, onPreview }: EditorProps) {
  const toast = useToast();
  const initial = useMemo(
    () => ({ data: entry ? structuredClone(entry.data) : config.defaults(), body: entry?.body ?? '', slug: entry?.slug ?? '' }),
    [entry, config],
  );
  const [data, setData] = useState<Record<string, any>>(initial.data);
  const [body, setBody] = useState(initial.body);
  const [slug, setSlug] = useState(initial.slug);
  const [slugTouched, setSlugTouched] = useState(!!entry);
  const [errors, setErrors] = useState<Errors>({});
  const [saving, setSaving] = useState(false);
  const justSaved = useRef(false);

  // Re-sync with the file on disk after a save (the server drops empty fields).
  useEffect(() => {
    if (justSaved.current || !entry) {
      justSaved.current = false;
      setData(initial.data);
      setBody(initial.body);
      setSlug(initial.slug);
    }
  }, [initial]); // eslint-disable-line react-hooks/exhaustive-deps

  const autoSlug = config.slugOf(data, body);
  const effectiveSlug = slugTouched ? slug : autoSlug;
  const dirty = entry
    ? JSON.stringify([data, body, effectiveSlug]) !== JSON.stringify([initial.data, initial.body, initial.slug])
    : JSON.stringify(data) !== JSON.stringify(initial.data) || body.trim() !== '';
  useEffect(() => onDirty(dirty), [dirty, onDirty]);

  const set = (key: string, v: any) => setData((d) => ({ ...d, [key]: v }));

  const save = async () => {
    if (!effectiveSlug) {
      setErrors({ slug: 'Add a title first (or type a URL name)' });
      return;
    }
    setSaving(true);
    try {
      const res = await api.saveEntry(config.name, effectiveSlug, { data, body, previousSlug: entry?.slug });
      justSaved.current = true;
      setErrors({});
      toast(`Saved ${config.singular}`);
      onSaved(res.slug);
      onPreview(config.previewPath(res.slug));
    } catch (e) {
      if (e instanceof ApiError) {
        setErrors(Object.fromEntries(e.issues.map((i) => [i.path, i.message])));
        toast(e.message, 'error');
      }
    } finally {
      setSaving(false);
    }
  };
  useSaveShortcut(save, dirty && !saving);

  const remove = async () => {
    if (!entry || !confirm(`Delete "${config.titleOf(entry.data, entry.body)}"? You can still undo this until you publish.`)) return;
    await api.deleteEntry(config.name, entry.slug);
    toast('Deleted');
    onDeleted();
  };

  return (
    <div className="view">
      <header className="view-head sticky">
        <div>
          <button className="back" onClick={onBack}>‹ {config.label}</button>
          <h1>{entry ? config.titleOf(data, body) : `New ${config.singular}`}</h1>
        </div>
        <div className="head-actions">
          {dirty && <span className="dirty-dot">Unsaved changes</span>}
          {entry && <button className="btn ghost" onClick={() => onPreview(config.previewPath(entry.slug))}>Preview</button>}
          {entry && <button className="btn ghost danger" onClick={remove}>Delete</button>}
          <button className="btn primary" disabled={!dirty || saving} onClick={save}>{saving ? 'Saving…' : 'Save'}</button>
        </div>
      </header>

      {config.githubImport && <GithubImport mode={config.githubImport} data={data} setData={setData} />}
      {config.bibtexImport && <BibtexImport onParsed={(pub) => { setData((d) => ({ ...d, ...pub })); }} />}

      <section className="panel">
        <div className="grid">
          {config.fields.map((f) => (
            <FieldView key={f.key} field={f} value={data[f.key]} errors={errors} path={f.key} onChange={(v) => set(f.key, v)} />
          ))}
          <div className={`field ${errors.slug ? 'has-error' : ''}`}>
            <label className="label" htmlFor="slug">Page address</label>
            <div className="slug-input">
              <span className="muted mono">{config.previewPath('').replace(/\/$/, '').replace(/#.*/, '') || '/'}/</span>
              <input id="slug" className="input mono" value={effectiveSlug}
                onChange={(e) => { setSlugTouched(true); setSlug(slugify(e.target.value) || e.target.value.toLowerCase()); }} />
            </div>
            {errors.slug && <p className="error">{errors.slug}</p>}
            <p className="help">Also the file name. Changing it moves the page.</p>
          </div>
        </div>
      </section>

      {config.body && (
        <section className="panel">
          <label className="label" htmlFor="body">{config.body.label}</label>
          <textarea id="body" className="input mono body" rows={config.body.rows ?? 12} value={body} onChange={(e) => setBody(e.target.value)} />
          {config.body.help && <p className="help">{config.body.help}</p>}
        </section>
      )}
    </div>
  );
}

function GithubImport({ mode, data, setData }: { mode: 'project' | 'research'; data: Record<string, any>; setData: (fn: (d: any) => any) => void }) {
  const toast = useToast();
  const [url, setUrl] = useState('');
  const [busy, setBusy] = useState(false);
  const run = async () => {
    setBusy(true);
    try {
      const info = await api.github(url.trim());
      if (mode === 'project') {
        // Fill in only what's empty, so your own wording is never overwritten.
        setData((d) => ({
          ...d,
          title: d.title || info.title,
          summary: d.summary || info.summary,
          tech: d.tech?.length ? d.tech : info.tech,
          repo: d.repo || info.repo,
          demo: d.demo || info.demo || undefined,
          year: d.year || info.year,
        }));
      } else {
        setData((d) => ({
          ...d,
          title: d.title || info.title,
          summary: d.summary || info.summary,
          tags: d.tags?.length ? d.tags : info.tech,
          links: [...(d.links ?? []).filter((l: any) => l.url !== info.repo), { label: 'Code', url: info.repo }],
        }));
      }
      toast(`Imported ${info.title} from GitHub`);
      setUrl('');
    } catch (e: any) {
      toast(e.message, 'error');
    } finally {
      setBusy(false);
    }
  };
  return (
    <section className="panel import">
      <div>
        <h2>Import from GitHub</h2>
        <p className="muted small">Fills in empty fields from a public repository: name, description, languages and topics.</p>
      </div>
      <form className="import-row" onSubmit={(e) => { e.preventDefault(); if (url.trim()) run(); }}>
        <input className="input" placeholder="https://github.com/Mercury1565/…" value={url} onChange={(e) => setUrl(e.target.value)} aria-label="GitHub repository URL" />
        <button className="btn" disabled={!url.trim() || busy}>{busy ? 'Importing…' : 'Import'}</button>
      </form>
      {data.repo && mode === 'project' && <p className="help">Linked to {data.repo}</p>}
    </section>
  );
}

function BibtexImport({ onParsed }: { onParsed: (pub: Record<string, any>) => void }) {
  const toast = useToast();
  const [text, setText] = useState('');
  const [open, setOpen] = useState(false);
  const run = () => {
    try {
      const pub = bibtexToPublication(text);
      onParsed(Object.fromEntries(Object.entries(pub).filter(([, v]) => v !== '' && !(Array.isArray(v) && v.length === 0))));
      toast('Filled in from BibTeX. Check the status and links.');
      setText('');
      setOpen(false);
    } catch (e: any) {
      toast(e.message, 'error');
    }
  };
  return (
    <section className="panel import">
      <div className="import-head">
        <div>
          <h2>Paste BibTeX</h2>
          <p className="muted small">From Google Scholar, DBLP, ACM or IEEE ("Cite → BibTeX"). Fills in title, authors, venue, year, DOI and links.</p>
        </div>
        {!open && <button className="btn" onClick={() => setOpen(true)}>Paste BibTeX…</button>}
      </div>
      {open && (
        <>
          <textarea className="input mono" rows={8} value={text} autoFocus placeholder="@inproceedings{abdissa2027, title={…}, author={…}, …}" onChange={(e) => setText(e.target.value)} />
          <div className="import-row end">
            <button className="btn ghost" onClick={() => setOpen(false)}>Cancel</button>
            <button className="btn primary" disabled={!text.trim()} onClick={run}>Fill in</button>
          </div>
        </>
      )}
    </section>
  );
}
