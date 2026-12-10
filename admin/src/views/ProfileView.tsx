import { useEffect, useMemo, useRef, useState } from 'react';
import { api, ApiError } from '../api';
import { FieldView, type Errors } from '../components/Fields';
import { useToast } from '../components/Toast';
import { profileSections } from '../fields';
import { useSaveShortcut } from './shared';

type Props = {
  profile: Record<string, any>;
  onSaved: () => void;
  onDirty: (dirty: boolean) => void;
  onPreview: (path: string) => void;
};

export function ProfileView({ profile, onSaved, onDirty, onPreview }: Props) {
  const toast = useToast();
  const [draft, setDraft] = useState(() => structuredClone(profile));
  const [errors, setErrors] = useState<Errors>({});
  const [saving, setSaving] = useState(false);
  const justSaved = useRef(false);
  // After saving, adopt the file as written (empty fields are dropped on save).
  useEffect(() => {
    if (justSaved.current) {
      justSaved.current = false;
      setDraft(structuredClone(profile));
    }
  }, [profile]);
  const dirty = useMemo(() => JSON.stringify(draft) !== JSON.stringify(profile), [draft, profile]);

  useEffect(() => onDirty(dirty), [dirty, onDirty]);
  useEffect(() => {
    const onCv = (e: Event) => setDraft((d: any) => ({ ...d, cvUpdated: (e as CustomEvent).detail }));
    window.addEventListener('cv-uploaded', onCv);
    return () => window.removeEventListener('cv-uploaded', onCv);
  }, []);

  const save = async () => {
    setSaving(true);
    try {
      await api.saveProfile(draft);
      justSaved.current = true;
      setErrors({});
      toast('Profile saved');
      onSaved();
      onPreview('/');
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

  return (
    <div className="view">
      <header className="view-head">
        <div>
          <h1>Profile</h1>
          <p className="muted">Your name, bio, photo, CV, links and background.</p>
        </div>
        <div className="head-actions">
          {dirty && <span className="dirty-dot">Unsaved changes</span>}
          <button className="btn ghost" disabled={!dirty || saving} onClick={() => { setDraft(structuredClone(profile)); setErrors({}); }}>Discard</button>
          <button className="btn primary" disabled={!dirty || saving} onClick={save}>{saving ? 'Saving…' : 'Save'}</button>
        </div>
      </header>
      {profileSections.map((section) => (
        <section key={section.title} className="panel">
          <h2>{section.title}</h2>
          {section.description && <p className="muted small">{section.description}</p>}
          <div className="grid">
            {section.fields.map((f) => (
              <FieldView key={f.key} field={f} value={draft[f.key]} errors={errors} path={f.key}
                onChange={(v) => setDraft((d: any) => ({ ...d, [f.key]: v }))} />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
