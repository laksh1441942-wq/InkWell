import { useEffect, useMemo, useState } from 'react';
import { api } from './api.js';
import { Icon } from './icons.jsx';

const moods = [
  { value: 'joyful', label: 'Joyful', emoji: '☀️' },
  { value: 'calm', label: 'Calm', emoji: '🌿' },
  { value: 'reflective', label: 'Reflective', emoji: '🌙' },
  { value: 'heavy', label: 'Heavy', emoji: '🌧️' },
  { value: 'inspired', label: 'Inspired', emoji: '✨' },
];

function formatDate(value, long = false) {
  return new Intl.DateTimeFormat('en', long
    ? { dateStyle: 'long', timeStyle: 'short' }
    : { month: 'short', day: 'numeric', year: 'numeric' }
  ).format(new Date(value));
}

function AuthPage({ onAuthenticated }) {
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ username: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setLoading(true);
    setError('');
    try {
      const data = await api(`/auth/${mode}`, { method: 'POST', body: JSON.stringify(form) });
      onAuthenticated(data.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function switchMode(next) {
    setMode(next);
    setError('');
  }

  return (
    <main className="auth-page">
      <section className="auth-story">
        <div className="brand"><span className="brand-mark"><Icon name="feather" size={22} /></span> Inkwell</div>
        <div className="story-copy">
          <p className="eyebrow">Your private corner</p>
          <h1>Make space for<br/><em>what matters.</em></h1>
          <p>A quiet, personal place to capture the days, hold onto small moments, and hear yourself think.</p>
        </div>
        <blockquote>“Fill your paper with the breathings of your heart.”<cite>— William Wordsworth</cite></blockquote>
      </section>
      <section className="auth-panel">
        <div className="auth-card">
          <div className="mobile-brand"><span className="brand-mark"><Icon name="feather" size={20} /></span> Inkwell</div>
          <p className="eyebrow">{mode === 'login' ? 'Welcome back' : 'Begin your journal'}</p>
          <h2>{mode === 'login' ? 'Return to your pages' : 'Create your account'}</h2>
          <p className="muted">{mode === 'login' ? 'Your thoughts have been waiting for you.' : 'A private space for your thoughts, big and small.'}</p>
          <form onSubmit={submit}>
            <label>Username<input autoFocus autoComplete="username" value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} placeholder="Your username" required /></label>
            <label>Password<input type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="At least 4 characters" required /></label>
            {error && <div className="form-error" role="alert">{error}</div>}
            <button className="primary full" disabled={loading}>{loading ? 'Opening…' : mode === 'login' ? 'Open my diary' : 'Create my diary'} <span>→</span></button>
          </form>
          <p className="switch-copy">{mode === 'login' ? 'New to Inkwell?' : 'Already have an account?'} <button className="text-button" onClick={() => switchMode(mode === 'login' ? 'register' : 'login')}>{mode === 'login' ? 'Create an account' : 'Log in'}</button></p>
        </div>
      </section>
    </main>
  );
}

function EntryModal({ entry, onClose, onSave }) {
  const [form, setForm] = useState({ title: entry?.title || '', content: entry?.content || '', mood: entry?.mood || 'reflective' });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const close = (event) => event.key === 'Escape' && onClose();
    window.addEventListener('keydown', close);
    return () => window.removeEventListener('keydown', close);
  }, [onClose]);

  async function submit(event) {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      await onSave(form);
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  }

  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <section className="entry-modal" role="dialog" aria-modal="true" aria-labelledby="entry-title">
        <header><div><p className="eyebrow">{entry ? 'Revisit a page' : 'A fresh page'}</p><h2 id="entry-title">{entry ? 'Edit entry' : 'What’s on your mind?'}</h2></div><button className="icon-button" onClick={onClose} aria-label="Close"><Icon name="close" /></button></header>
        <form onSubmit={submit}>
          <input className="title-input" maxLength="120" autoFocus value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Give this moment a title…" required />
          <textarea maxLength="20000" rows="10" value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} placeholder="Write freely. This page is only yours…" required />
          <div className="mood-field"><span>How does this moment feel?</span><div className="mood-list">{moods.map((mood) => <button type="button" key={mood.value} className={form.mood === mood.value ? 'selected' : ''} onClick={() => setForm({ ...form, mood: mood.value })}><span>{mood.emoji}</span>{mood.label}</button>)}</div></div>
          {error && <div className="form-error" role="alert">{error}</div>}
          <footer><button type="button" className="secondary" onClick={onClose}>Cancel</button><button className="primary" disabled={saving}>{saving ? 'Saving…' : entry ? 'Save changes' : 'Keep this entry'}</button></footer>
        </form>
      </section>
    </div>
  );
}

function DeleteModal({ entry, onClose, onConfirm }) {
  const [deleting, setDeleting] = useState(false);
  async function remove() {
    setDeleting(true);
    await onConfirm();
  }
  return <div className="modal-backdrop"><section className="confirm-modal"><div className="danger-icon"><Icon name="trash" /></div><h2>Let this page go?</h2><p>“{entry.title}” will be permanently deleted. This can’t be undone.</p><div><button className="secondary" onClick={onClose}>Keep it</button><button className="danger" disabled={deleting} onClick={remove}>{deleting ? 'Deleting…' : 'Delete entry'}</button></div></section></div>;
}

function DiaryPage({ user, onLogout }) {
  const [entries, setEntries] = useState([]);
  const [query, setQuery] = useState('');
  const [editor, setEditor] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api('/entries').then((data) => setEntries(data.entries)).catch((err) => setError(err.message)).finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    const needle = query.toLowerCase().trim();
    return needle ? entries.filter((entry) => `${entry.title} ${entry.content}`.toLowerCase().includes(needle)) : entries;
  }, [entries, query]);

  async function saveEntry(form) {
    const editing = editor !== 'new';
    const data = await api(editing ? `/entries/${editor.id}` : '/entries', {
      method: editing ? 'PUT' : 'POST',
      body: JSON.stringify(form),
    });
    setEntries((current) => editing
      ? current.map((item) => item.id === data.entry.id ? data.entry : item).sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt))
      : [data.entry, ...current]);
    setEditor(null);
  }

  async function deleteEntry() {
    await api(`/entries/${deleting.id}`, { method: 'DELETE' });
    setEntries((current) => current.filter((entry) => entry.id !== deleting.id));
    setDeleting(null);
  }

  async function logout() {
    await api('/auth/logout', { method: 'POST' });
    onLogout();
  }

  const firstName = user.username.split(/[_.-]/)[0];
  return (
    <div className="app-shell">
      <header className="topbar"><div className="brand"><span className="brand-mark"><Icon name="feather" size={21} /></span> Inkwell</div><div className="user-actions"><span className="avatar">{user.username.charAt(0).toUpperCase()}</span><span>{user.username}</span><button className="icon-button" onClick={logout} aria-label="Log out" title="Log out"><Icon name="logout" /></button></div></header>
      <main className="diary-main">
        <section className="welcome"><div><p className="eyebrow">Your personal journal</p><h1>Good to see you, <em>{firstName}.</em></h1><p>{entries.length ? `You’ve kept ${entries.length} ${entries.length === 1 ? 'memory' : 'memories'} here. What would you like to remember today?` : 'Your pages are waiting. Begin with whatever is on your mind.'}</p></div><button className="primary compose" onClick={() => setEditor('new')}><Icon name="plus" size={18} /> New entry</button></section>
        <section className="journal-section"><div className="section-heading"><div><h2>Your journal</h2><span>{entries.length} {entries.length === 1 ? 'entry' : 'entries'}</span></div>{entries.length > 0 && <label className="search"><Icon name="search" size={18}/><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search your thoughts…" /></label>}</div>
          {error && <div className="page-error">{error}</div>}
          {loading ? <div className="loading"><span></span><p>Turning the pages…</p></div> : !entries.length ? <div className="empty-state"><div className="empty-illustration"><Icon name="book" size={38}/><span>✦</span></div><h3>Your story starts here</h3><p>Write about your day, a passing thought, or something you never want to forget.</p><button className="secondary" onClick={() => setEditor('new')}><Icon name="plus" size={17}/> Write your first entry</button></div> : !filtered.length ? <div className="empty-state compact"><h3>No pages found</h3><p>Try a different word or phrase.</p></div> : <div className="entry-grid">{filtered.map((entry) => { const mood = moods.find((item) => item.value === entry.mood) || moods[2]; return <article className="entry-card" key={entry.id}><div className="entry-meta"><span className={`mood ${entry.mood}`}>{mood.emoji} {mood.label}</span><time>{formatDate(entry.createdAt)}</time></div><h3>{entry.title}</h3><p>{entry.content}</p><footer><span>{entry.updatedAt !== entry.createdAt ? `Edited ${formatDate(entry.updatedAt)}` : formatDate(entry.createdAt, true)}</span><div><button className="icon-button" onClick={() => setEditor(entry)} aria-label={`Edit ${entry.title}`}><Icon name="edit" size={18}/></button><button className="icon-button delete" onClick={() => setDeleting(entry)} aria-label={`Delete ${entry.title}`}><Icon name="trash" size={18}/></button></div></footer></article>; })}</div>}
        </section>
      </main>
      <footer className="site-footer">Private by design · Written by you</footer>
      {editor && <EntryModal entry={editor === 'new' ? null : editor} onClose={() => setEditor(null)} onSave={saveEntry} />}
      {deleting && <DeleteModal entry={deleting} onClose={() => setDeleting(null)} onConfirm={deleteEntry} />}
    </div>
  );
}

export default function App() {
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(true);
  useEffect(() => { api('/auth/me').then((data) => setUser(data.user)).catch(() => undefined).finally(() => setChecking(false)); }, []);
  if (checking) return <div className="splash"><span className="brand-mark"><Icon name="feather" size={28}/></span><p>Inkwell</p></div>;
  return user ? <DiaryPage user={user} onLogout={() => setUser(null)} /> : <AuthPage onAuthenticated={setUser} />;
}
