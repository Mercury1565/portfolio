import { useState } from 'react';
import { api, type GitStatus } from '../api';
import { useToast } from '../components/Toast';

const codeLabel: Record<string, string> = { M: 'Changed', A: 'Added', D: 'Deleted', R: 'Renamed', '??': 'New' };

export function PublishView({ git, onDone }: { git: GitStatus; onDone: () => void }) {
  const toast = useToast();
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [log, setLog] = useState('');
  const pending = git.changes.length > 0 || (git.unpushed ?? 0) > 0;

  const publish = async () => {
    setBusy(true);
    setLog('');
    try {
      const res = await api.publish(message.trim() || 'Update site content');
      setLog(res.log);
      if (res.ok) {
        toast('Published. The live site updates in about a minute.');
        setMessage('');
      } else toast('Publishing failed. See the log below.', 'error');
      onDone();
    } catch (e: any) {
      toast(e.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="view">
      <header className="view-head">
        <div>
          <h1>Publish</h1>
          <p className="muted">
            Saving changes your local files and the preview. Publishing commits them and pushes to GitHub, which rebuilds{' '}
            <a href={__SITE_LIVE__} target="_blank" rel="noreferrer">your live site</a> in about a minute.
          </p>
        </div>
      </header>

      <section className="panel">
        <h2>Ready to publish</h2>
        {!pending && <p className="muted">Everything is published. Branch: <code>{git.branch}</code></p>}
        {git.changes.length > 0 && (
          <ul className="changes" role="list">
            {git.changes.map((c) => (
              <li key={c.file}><span className={`code c-${c.code.replace('?', 'q')}`}>{codeLabel[c.code] ?? c.code}</span><code>{c.file}</code></li>
            ))}
          </ul>
        )}
        {(git.unpushed ?? 0) > 0 && <p className="muted small">{git.unpushed} saved commit(s) not pushed yet.</p>}
        {pending && (
          <div className="publish-row">
            <input className="input" placeholder="What changed? (e.g. Add MICRO paper)" value={message} onChange={(e) => setMessage(e.target.value)} aria-label="Change description" />
            <button className="btn primary" disabled={busy} onClick={publish}>{busy ? 'Publishing…' : 'Publish'}</button>
          </div>
        )}
        {log && <pre className="log">{log}</pre>}
      </section>

      <section className="panel">
        <h2>UMich copy (public.websites.umich.edu/~hermong)</h2>
        <p className="muted small">
          The UMich server needs you to log in with your uniqname and UMich password (plus Okta Verify if asked), so it can't update on its own. After publishing, run this in a terminal in
          the project folder:
        </p>
        <pre className="log">npm run deploy:umich</pre>
      </section>
    </div>
  );
}
