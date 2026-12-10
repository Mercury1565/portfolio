import { useCallback, useEffect, useRef, useState } from 'react';
import { api, type State } from './api';
import { collections } from './fields';
import { ProfileView } from './views/ProfileView';
import { CollectionList, EntryEditor } from './views/CollectionView';
import { FilesView } from './views/FilesView';
import { PublishView } from './views/PublishView';

type View =
  | { kind: 'profile' }
  | { kind: 'list'; name: string }
  | { kind: 'entry'; name: string; slug: string | null }
  | { kind: 'files' }
  | { kind: 'publish' };

const icons: Record<string, string> = {
  profile: '◉', research: '◈', publications: '❡', projects: '▦', news: '✦', notes: '✎', files: '⌸', publish: '⇪',
};

function fromHash(): View {
  const [a, b] = location.hash.replace(/^#\/?/, '').split('/').map(decodeURIComponent);
  if (a === 'files') return { kind: 'files' };
  if (a === 'publish') return { kind: 'publish' };
  if (a && collections.some((c) => c.name === a)) {
    if (!b) return { kind: 'list', name: a };
    return { kind: 'entry', name: a, slug: b === 'new' ? null : b };
  }
  return { kind: 'profile' };
}

function toHash(v: View) {
  if (v.kind === 'list') return `#/${v.name}`;
  if (v.kind === 'entry') return `#/${v.name}/${v.slug ?? 'new'}`;
  return `#/${v.kind}`;
}

export function App() {
  const [state, setState] = useState<State | null>(null);
  const [loadError, setLoadError] = useState('');
  const [view, setView] = useState<View>(fromHash);
  // Keep the address in sync so a refresh keeps your place.
  useEffect(() => { history.replaceState(null, '', toHash(view)); }, [view]);
  const [preview, setPreview] = useState<string | null>(() => localStorage.getItem('preview') ?? '/');
  const [previewKey, setPreviewKey] = useState(0);
  const dirty = useRef(false);
  const onDirty = useCallback((d: boolean) => { dirty.current = d; }, []);

  const reload = useCallback(async () => {
    try {
      setState(await api.state());
      setLoadError('');
    } catch (e: any) {
      setLoadError(e.message);
    }
  }, []);
  useEffect(() => { reload(); }, [reload]);

  useEffect(() => {
    if (preview === null) localStorage.removeItem('preview');
    else localStorage.setItem('preview', preview);
  }, [preview]);

  // Warn before closing the tab with unsaved edits.
  useEffect(() => {
    const onUnload = (e: BeforeUnloadEvent) => { if (dirty.current) e.preventDefault(); };
    window.addEventListener('beforeunload', onUnload);
    return () => window.removeEventListener('beforeunload', onUnload);
  }, []);

  const go = (next: View) => {
    if (dirty.current && !confirm('You have unsaved changes. Leave without saving?')) return;
    dirty.current = false;
    setView(next);
  };

  const showPreview = (path: string) => {
    if (preview !== null) {
      setPreview(path);
      setTimeout(() => setPreviewKey((k) => k + 1), 700); // let the dev server pick up the file
    }
  };

  if (loadError) return <div className="boot error">Could not load your content: {loadError}</div>;
  if (!state) return <div className="boot">Loading…</div>;

  const changes = state.git.changes.length + (state.git.unpushed ? 1 : 0);
  const current = view.kind === 'list' || view.kind === 'entry' ? collections.find((c) => c.name === view.name)! : null;
  const navItem = (key: string, label: string, target: View, count?: number) => {
    const active =
      (target.kind === view.kind && !('name' in target)) ||
      ('name' in target && 'name' in view && target.name === view.name);
    return (
      <li key={key}>
        <button className={`nav-item ${active ? 'active' : ''}`} aria-current={active ? 'page' : undefined} onClick={() => go(target)}>
          <span className="nav-icon" aria-hidden="true">{icons[key]}</span>
          <span>{label}</span>
          {count !== undefined && count > 0 && <span className="count">{count}</span>}
        </button>
      </li>
    );
  };

  return (
    <div className={`app ${preview !== null ? 'with-preview' : ''}`}>
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-mark">HA</span>
          <div>
            <strong>Site manager</strong>
            <span className="muted small">Local · {state.git.branch}</span>
          </div>
        </div>
        <nav aria-label="Content">
          <ul role="list">
            {navItem('profile', 'Profile', { kind: 'profile' })}
          </ul>
          <p className="nav-label">Content</p>
          <ul role="list">
            {collections.map((c) => navItem(c.name, c.label, { kind: 'list', name: c.name }, state.collections[c.name]?.length))}
          </ul>
          <p className="nav-label">Site</p>
          <ul role="list">
            {navItem('files', 'Files', { kind: 'files' })}
            {navItem('publish', 'Publish', { kind: 'publish' }, changes)}
          </ul>
        </nav>
        <div className="sidebar-foot">
          <button className="btn small" onClick={() => setPreview(preview === null ? '/' : null)}>
            {preview === null ? 'Show preview' : 'Hide preview'}
          </button>
          <a className="btn ghost small" href={__SITE_LIVE__} target="_blank" rel="noreferrer">Live site ↗</a>
        </div>
      </aside>

      <main className="main">
        {view.kind === 'profile' && (
          <ProfileView profile={state.profile} onSaved={reload} onDirty={onDirty} onPreview={showPreview} />
        )}
        {view.kind === 'list' && current && (
          <CollectionList
            config={current}
            entries={state.collections[current.name] ?? []}
            onOpen={(slug) => { go({ kind: 'entry', name: current.name, slug }); showPreview(current.previewPath(slug)); }}
            onNew={() => go({ kind: 'entry', name: current.name, slug: null })}
          />
        )}
        {view.kind === 'entry' && current && (
          <EntryEditor
            key={`${current.name}/${view.slug ?? 'new'}`}
            config={current}
            entry={view.slug ? state.collections[current.name]?.find((e) => e.slug === view.slug) ?? null : null}
            onBack={() => go({ kind: 'list', name: current.name })}
            onSaved={async (slug) => { await reload(); dirty.current = false; setView({ kind: 'entry', name: current.name, slug }); }}
            onDeleted={async () => { await reload(); dirty.current = false; setView({ kind: 'list', name: current.name }); }}
            onDirty={onDirty}
            onPreview={showPreview}
          />
        )}
        {view.kind === 'files' && <FilesView state={state} onChanged={reload} />}
        {view.kind === 'publish' && <PublishView git={state.git} onDone={reload} />}
      </main>

      {preview !== null && (
        <section className="preview" aria-label="Site preview">
          <div className="preview-bar">
            <span className="dots" aria-hidden="true"><i /><i /><i /></span>
            <code className="preview-url">localhost:4321/portfolio{preview}</code>
            <button className="btn ghost small" onClick={() => setPreviewKey((k) => k + 1)} aria-label="Reload preview">↻</button>
            <a className="btn ghost small" href={`${__SITE_PREVIEW__}${preview}`} target="_blank" rel="noreferrer" aria-label="Open preview in a new tab">↗</a>
          </div>
          <iframe key={previewKey} title="Site preview" src={`${__SITE_PREVIEW__}${preview}`} />
        </section>
      )}
    </div>
  );
}
