'use client';
import Link from 'next/link';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import Icon from '../Icons';
import { shrinkPhoto } from '@/lib/shrinkPhoto';
import { isLive, DEMO_ADMIN, signIn, signOut, getUser, getMyRole, listTable, updateRow, listNews, createNews, updateNews, deleteNews, getFileUrl, uploadNewsImage, listJobs, createJob, updateJob, deleteJob, listTestimonials, createTestimonial, updateTestimonial, deleteTestimonial, staffApi } from '@/lib/store';

async function openFile(bucket, path) {
  if (!path) return;
  const url = await getFileUrl(bucket, path);
  if (url) {
    window.open(url, '_blank', 'noopener,noreferrer');
  } else {
    alert(isLive ? 'Could not generate download link for file.' : 'Demo mode: file is stored as placeholder reference (' + path + '). Live storage requires Supabase keys.');
  }
}

const STATUSES = ['New', 'Called', 'Visit booked', 'Admitted', 'Closed'];
const ROLE_LABEL = { principal: 'Principal', office: 'Office / admissions', teacher: 'Teacher' };
const ROLE_HELP = {
  principal: 'Everything, including adding and removing staff',
  office: 'Admissions, messages, job applications, notices, open roles and parent testimonials',
  teacher: 'Notices only',
};
const statusClass = (s) => 's-' + (s || 'New').split(' ')[0];
const ago = (iso) => {
  const m = Math.round((Date.now() - new Date(iso)) / 60000);
  if (m < 1) return 'just now'; if (m < 60) return m + ' min ago';
  const h = Math.round(m / 60); if (h < 24) return h + ' h ago';
  return new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
};
const stdLabel = (e) => (e.standard ? (typeof e.standard === 'number' ? 'Std ' + e.standard : e.standard) + (e.stream ? ' · ' + e.stream : '') : '—');

function toCSV(rows) {
  if (!rows.length) return '';
  const cols = Object.keys(rows[0]).filter((k) => typeof rows[0][k] !== 'object' || rows[0][k] === null);
  const esc = (v) => '"' + String(v ?? '').replace(/"/g, '""') + '"';
  return [cols.join(','), ...rows.map((r) => cols.map((c) => esc(r[c])).join(','))].join('\n');
}

export default function AdminApp() {
  const [user, setUser] = useState(undefined);
  const [role, setRole] = useState(undefined);
  useEffect(() => { getUser().then((u) => setUser(u ?? null)); }, []);
  useEffect(() => {
    if (!user) { setRole(user === null ? null : undefined); return; }
    setRole(undefined);
    getMyRole(user).then(setRole).catch(() => setRole(null));
  }, [user]);
  const out = async () => { await signOut(); setUser(null); };
  if (user === undefined || (user && role === undefined)) {
    return (
      <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', background: 'var(--ink)', color: '#fff', fontSize: 16 }}>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
          <img src="/images/logo.png" alt="Safal Vidyalaya" style={{ height: 48, width: 'auto', opacity: 0.9 }} />
          <span style={{ opacity: 0.7 }}>Loading admin portal…</span>
        </div>
      </div>
    );
  }
  if (!user) return <Login onIn={setUser} />;
  if (!role) return <NoAccess email={user.email} onOut={out} />;
  return <Dashboard user={user} role={role} onOut={out} />;
}

function NoAccess({ email, onOut }) {
  return (
    <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', background: 'var(--ink)', padding: 16 }}>
      <div className="card" style={{ width: '100%', maxWidth: 440, padding: 32, display: 'grid', gap: 14 }}>
        <h1 className="display h3" style={{ margin: 0 }}>No access yet</h1>
        <p style={{ margin: 0 }}>You are signed in as <b>{email}</b>, but this account has not been given a role, or it has been switched off.</p>
        <p className="muted" style={{ margin: 0 }}>Ask the principal to give you access from Staff accounts.</p>
        <button className="btn btn-dark" onClick={onOut}>Sign out</button>
        <Link href="/" style={{ fontSize: 15 }}>← Back to website</Link>
      </div>
    </div>
  );
}

function Login({ onIn }) {
  const [email, setEmail] = useState(isLive ? '' : DEMO_ADMIN.email);
  const [password, setPassword] = useState(isLive ? '' : DEMO_ADMIN.password);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault(); setErr(''); setBusy(true);
    try { onIn(await signIn(email, password)); } catch (e2) { setErr(e2.message || 'Could not sign in.'); } finally { setBusy(false); }
  }
  return (
    <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', background: 'var(--ink)', padding: 16 }}>
      <motion.form onSubmit={submit} className="card" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} style={{ width: '100%', maxWidth: 420, padding: 32, display: 'grid', gap: 16 }}>
        <img src="/images/logo.png" alt="Safal Vidyalaya" style={{ height: 56, width: 'auto', justifySelf: 'start' }} />
        <h1 className="display h3" style={{ margin: 0 }}>Staff sign in</h1>
        {!isLive && <p className="demo-banner" style={{ margin: 0, borderRadius: 10, textAlign: 'left' }}>Demo mode — sign in with <b>{DEMO_ADMIN.email}</b> / <b>{DEMO_ADMIN.password}</b>. Data is saved in this browser only.</p>}
        <label className="field">Email<input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" required /></label>
        <label className="field">Password<input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required /></label>
        {err && <p className="form-error" role="alert">{err}</p>}
        <button className="btn btn-dark btn-lg" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
        <Link href="/" style={{ fontSize: 15 }}>← Back to website</Link>
      </motion.form>
    </div>
  );
}

function Dashboard({ user, role, onOut }) {
  const office = role === 'principal' || role === 'office';
  const [tab, setTab] = useState(office ? 'enquiries' : 'news');
  const [data, setData] = useState({ enquiries: [], messages: [], applications: [] });
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!office) { setLoading(false); return; }
    setLoading(true);
    const [enquiries, messages, applications] = await Promise.all(['enquiries', 'messages', 'applications'].map((t) => listTable(t).catch(() => [])));
    setData({ enquiries, messages, applications });
    setLoading(false);
  }, [office]);
  useEffect(() => { load(); }, [load]);

  const newCount = data.enquiries.filter((e) => e.status === 'New').length;
  const tabs = [
    office && ['enquiries', 'Enquiries', newCount],
    office && ['messages', 'Messages', data.messages.filter((m) => !m.handled).length],
    office && ['applications', 'Job applications', data.applications.filter((a) => a.status === 'New').length],
    ['news', 'Notice board', 0],
    office && ['jobs', 'Open roles (Careers)', 0],
    office && ['testimonials', 'Parent testimonials', 0],
    role === 'principal' && ['staff', 'Staff accounts', 0],
  ].filter(Boolean);

  return (
    <>
      {!isLive && <div className="demo-banner">Demo mode: data lives in this browser. Add Supabase keys to go live.</div>}
      <div className="admin">
        <aside className="admin-side">
          <b className="display" style={{ color: '#fff', fontSize: 20, padding: '4px 10px 20px', width: '100%' }}>Safal Admin</b>
          {tabs.map(([k, label, n]) => (
            <button key={k} aria-current={tab === k} onClick={() => setTab(k)}>
              {label}{n > 0 && <span style={{ background: 'var(--saffron)', color: '#fff', borderRadius: 999, padding: '0 8px', fontSize: 13 }}>{n}</span>}
            </button>
          ))}
          <div style={{ marginTop: 'auto', padding: 10, fontSize: 13, display: 'grid', gap: 8 }}>
            <span style={{ overflowWrap: 'anywhere' }}>{user.email}<br /><b style={{ color: '#fff' }}>{ROLE_LABEL[role]}</b></span>
            <Link href="/" style={{ color: '#C9CEE6' }}>View website ↗</Link>
            <button onClick={onOut} style={{ padding: 0, display: 'flex', gap: 6, alignItems: 'center', justifyContent: 'flex-start' }}><Icon name="logout" size={16} />Sign out</button>
          </div>
        </aside>
        <div className="admin-main">
          <AnimatePresence mode="wait">
            <motion.div key={tab} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
              {office && tab === 'enquiries' && <Enquiries rows={data.enquiries} loading={loading} reload={load} />}
              {office && tab === 'messages' && <Messages rows={data.messages} reload={load} />}
              {office && tab === 'applications' && <Applications rows={data.applications} reload={load} />}
              {tab === 'news' && <NewsAdmin />}
              {office && tab === 'jobs' && <JobsAdmin />}
              {office && tab === 'testimonials' && <TestimonialsAdmin />}
              {role === 'principal' && tab === 'staff' && <StaffAdmin currentId={user.id} />}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </>
  );
}

function Head({ title, sub, children }) {
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: 20 }}>
      <div><h1 className="display" style={{ fontSize: 30 }}>{title}</h1>{sub && <span className="muted">{sub}</span>}</div>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>{children}</div>
    </div>
  );
}

function download(name, rows) {
  const blob = new Blob([toCSV(rows)], { type: 'text/csv' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = name; a.click();
  URL.revokeObjectURL(a.href);
}

function Enquiries({ rows, loading, reload }) {
  const [filter, setFilter] = useState('All');
  const [q, setQ] = useState('');
  const [selId, setSelId] = useState(null);
  const sel = rows.find((r) => r.id === selId);
  const shown = useMemo(() => rows.filter((r) => (filter === 'All' || r.status === filter) && (!q || JSON.stringify(r).toLowerCase().includes(q.toLowerCase()))), [rows, filter, q]);
  const count = (s) => rows.filter((r) => r.status === s).length;

  async function move(status) { await updateRow('enquiries', sel.id, { status }); reload(); }

  return (
    <>
      <Head title="Admission enquiries" sub="Session 2026–27 · newest first">
        <button className="btn btn-ghost" onClick={() => download('enquiries.csv', rows)} disabled={!rows.length}>Export CSV</button>
        <button className="btn btn-ghost" onClick={reload}>Refresh</button>
      </Head>
      <div className="kpis">
        {[['New', count('New')], ['Called', count('Called')], ['Visits booked', count('Visit booked')], ['Admitted', count('Admitted')]].map(([l, v]) => (
          <div key={l} className="kpi"><span className="muted" style={{ fontSize: 14 }}>{l}</span><b>{v}</b></div>
        ))}
      </div>
      <div className="card" style={{ borderRadius: 16, overflow: 'hidden' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, padding: 12, borderBottom: '1px solid var(--line)', alignItems: 'center' }}>
          {['All', ...STATUSES].map((s) => <button key={s} className="chip" style={{ minHeight: 36, padding: '4px 14px' }} aria-pressed={filter === s} onClick={() => setFilter(s)}>{s}</button>)}
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name or phone" aria-label="Search enquiries" style={{ marginLeft: 'auto', padding: '8px 12px', border: '1.5px solid var(--line-2)', borderRadius: 10, minWidth: 200 }} />
        </div>
        <div className="table-wrap">
          <table className="data">
            <thead><tr><th>Student</th><th>Standard</th><th>Medium</th><th>Campus</th><th>Source</th><th>Received</th><th>Status</th></tr></thead>
            <tbody>
              {shown.map((r) => (
                <tr key={r.id} className="clickable" onClick={() => setSelId(r.id)}>
                  <td><b>{r.student_name || r.parent_name}</b><span className="muted" style={{ display: 'block', fontSize: 13 }}>{r.student_name ? r.parent_name + ' · ' : ''}{r.phone}</span></td>
                  <td>{stdLabel(r)}</td><td>{r.medium}</td><td>{r.campus}</td>
                  <td className="muted">{r.source === 'website' ? 'Online form' : r.source === 'callback' || r.source === 'home-v3' ? 'Callback' : r.source || '—'}</td>
                  <td className="muted">{ago(r.created_at)}</td>
                  <td><span className={'status ' + statusClass(r.status)}>{r.status}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
          {!loading && !shown.length && <p className="muted" style={{ padding: 24, margin: 0 }}>{rows.length ? 'No enquiries match.' : 'No enquiries yet. Submit one from the website’s Admissions page or callback form — it appears here.'}</p>}
        </div>
      </div>

      <AnimatePresence>
        {sel && (
          <>
            <motion.div className="drawer-backdrop" style={{ zIndex: 69 }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setSelId(null)} />
            <motion.aside className="panel" initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }} transition={{ type: 'spring', stiffness: 380, damping: 38 }} aria-label="Enquiry details">
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
                <div>
                  <span className="muted" style={{ fontSize: 13 }}>{sel.ref}</span>
                  <h2 className="display" style={{ fontSize: 24 }}>{sel.student_name || sel.parent_name}</h2>
                  <span className="muted">{stdLabel(sel)} · {sel.medium} · {sel.campus}</span>
                </div>
                <button className="burger" style={{ display: 'inline-flex' }} onClick={() => setSelId(null)} aria-label="Close"><Icon name="close" size={18} /></button>
              </div>
              <dl style={{ margin: '20px 0', display: 'grid', gap: 12 }}>
                {[['Parent', sel.parent_name + (sel.relation ? ` (${sel.relation})` : '')], ['Mobile', sel.phone], ['Email', sel.email], ['Date of birth', sel.dob], ['Received', new Date(sel.created_at).toLocaleString('en-IN')]]
                  .filter(([, v]) => v).map(([k, v]) => <div key={k}><dt className="muted" style={{ fontSize: 13 }}>{k}</dt><dd style={{ margin: 0, fontWeight: 600, overflowWrap: 'anywhere' }}>{v}</dd></div>)}
                <div>
                  <dt className="muted" style={{ fontSize: 13, marginBottom: 4 }}>Documents</dt>
                  <dd style={{ margin: 0 }}>
                    {sel.docs && Object.keys(sel.docs).length > 0 ? (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                        {Object.entries(sel.docs).map(([docType, filePath]) => (
                          <button
                            key={docType}
                            type="button"
                            className="btn btn-ghost"
                            style={{ minHeight: 32, padding: '4px 10px', fontSize: 13 }}
                            onClick={() => openFile('admission-docs', filePath)}
                            title={`Open ${filePath}`}
                          >
                            📄 {docType.replace(/_/g, ' ')} ↗
                          </button>
                        ))}
                      </div>
                    ) : (
                      <span className="muted" style={{ fontSize: 13 }}>None yet</span>
                    )}
                  </dd>
                </div>
              </dl>
              <p style={{ fontWeight: 700, margin: '0 0 8px' }}>Move to</p>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0,1fr))', gap: 8 }}>
                {STATUSES.map((s) => <button key={s} className="choice" aria-pressed={sel.status === s} onClick={() => move(s)}>{s}</button>)}
              </div>
              <div style={{ display: 'grid', gap: 8, marginTop: 20 }}>
                <a className="btn btn-dark" href={`tel:${sel.phone}`}><Icon name="phone" />Call parent</a>
                <a className="btn btn-primary" style={{ background: 'var(--green)' }} target="_blank" rel="noopener noreferrer"
                  href={`https://wa.me/${String(sel.phone).replace(/\D/g, '').replace(/^(?!91)(\d{10})$/, '91$1')}?text=${encodeURIComponent(`Namaste ${sel.parent_name}, this is Safal Vidyalaya admissions regarding your enquiry${sel.ref ? ' ' + sel.ref : ''}.`)}`}>
                  <Icon name="whatsapp" />WhatsApp parent
                </a>
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
}

function Messages({ rows, reload }) {
  return (
    <>
      <Head title="Contact messages"><button className="btn btn-ghost" onClick={() => download('messages.csv', rows)} disabled={!rows.length}>Export CSV</button></Head>
      <div style={{ display: 'grid', gap: 12 }}>
        {rows.map((m) => (
          <div key={m.id} className="card" style={{ padding: 20, borderRadius: 16, opacity: m.handled ? 0.6 : 1 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
              <div><b>{m.name}</b> <span className="muted">· {m.phone}{m.email ? ' · ' + m.email : ''} · {ago(m.created_at)}</span></div>
              <button className="btn btn-ghost" style={{ minHeight: 36, padding: '4px 14px' }} onClick={async () => { await updateRow('messages', m.id, { handled: !m.handled }); reload(); }}>{m.handled ? 'Mark unread' : 'Mark handled'}</button>
            </div>
            <p style={{ margin: '10px 0 0', whiteSpace: 'pre-line' }}>{m.message}</p>
          </div>
        ))}
        {!rows.length && <p className="muted">No messages yet.</p>}
      </div>
    </>
  );
}

function Applications({ rows, reload }) {
  return (
    <>
      <Head title="Job applications"><button className="btn btn-ghost" onClick={() => download('applications.csv', rows)} disabled={!rows.length}>Export CSV</button></Head>
      <div className="card" style={{ borderRadius: 16, overflow: 'hidden' }}>
        <div className="table-wrap">
          <table className="data">
            <thead><tr><th>Name</th><th>Subject / role</th><th>Experience</th><th>Qualification</th><th>CV</th><th>Received</th><th>Status</th></tr></thead>
            <tbody>
              {rows.map((a) => (
                <tr key={a.id}>
                  <td><b>{a.name}</b><span className="muted" style={{ display: 'block', fontSize: 13 }}>{a.phone} · {a.email}</span></td>
                  <td>{a.subject}</td><td>{a.experience}</td><td>{a.qualification}</td>
                  <td style={{ maxWidth: 160 }}>
                    {a.resume_path ? (
                      <button
                        type="button"
                        className="btn btn-ghost"
                        style={{ minHeight: 30, padding: '2px 10px', fontSize: 13 }}
                        onClick={() => openFile('resumes', a.resume_path)}
                        title={a.resume_path}
                      >
                        📄 View CV ↗
                      </button>
                    ) : (
                      <span className="muted">—</span>
                    )}
                  </td>
                  <td className="muted">{ago(a.created_at)}</td>
                  <td>
                    <select value={a.status} aria-label="Status" onChange={async (e) => { await updateRow('applications', a.id, { status: e.target.value }); reload(); }} style={{ padding: '6px 8px', borderRadius: 8, border: '1.5px solid var(--line-2)' }}>
                      {['New', 'Shortlisted', 'Interview', 'Hired', 'Rejected'].map((s) => <option key={s}>{s}</option>)}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!rows.length && <p className="muted" style={{ padding: 24, margin: 0 }}>No applications yet.</p>}
        </div>
      </div>
    </>
  );
}

const emptyNews = { title: '', tag: 'Announcement', type: 'photo', date: new Date().toISOString().slice(0, 10), image_url: '', video_url: '', body: '', published: true };

function NewsAdmin() {
  const [items, setItems] = useState([]);
  const [form, setForm] = useState(null);
  const [busy, setBusy] = useState(false);
  const load = useCallback(() => listNews({ includeDrafts: true }).then(setItems).catch(() => setItems([])), []);
  useEffect(() => { load(); }, [load]);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  const [err, setErr] = useState('');
  async function save(e) {
    e.preventDefault();
    if (!form.title.trim()) return;
    setBusy(true); setErr('');
    const { id, created_at, ...row } = form;
    try { if (id) await updateNews(id, row); else await createNews(row); setForm(null); await load(); }
    catch (e2) { setErr(e2.message || 'Could not save.'); } finally { setBusy(false); }
  }
  async function pickPhoto(picked) {
    if (!picked) return;
    const file = await shrinkPhoto(picked); // phone photos are often over 5 MB
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) { setErr('Use a JPG, PNG or WebP photo.'); return; }
    if (file.size > 5 * 1024 * 1024) { setErr('That photo is over 5 MB. Please use a smaller one.'); return; }
    setBusy(true); setErr('');
    try { const url = await uploadNewsImage(file); setForm((f) => ({ ...f, image_url: url })); }
    catch (e2) { setErr(e2.message || 'Could not upload the photo.'); } finally { setBusy(false); }
  }
  async function act(fn) { setErr(''); try { await fn(); await load(); } catch (e2) { setErr(e2.message || 'Could not save.'); } }

  return (
    <>
      <Head title="Notice board" sub="Published notices appear on the website's notice board (Life at Safal page)">
        <button className="btn btn-dark" onClick={() => setForm({ ...emptyNews })}><Icon name="plus" size={18} />New post</button>
      </Head>
      <AnimatePresence>
        {form && (
          <motion.form onSubmit={save} className="card" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} style={{ overflow: 'hidden', borderRadius: 16, marginBottom: 16 }}>
            <div style={{ padding: 20, display: 'grid', gap: 14 }}>
              <label className="field">Title<input value={form.title} onChange={set('title')} required /></label>
              <div className="grid-2">
                <label className="field">Tag<input value={form.tag} onChange={set('tag')} /></label>
                <label className="field">Type<select value={form.type} onChange={set('type')}><option value="photo">Photo / post</option><option value="video">Video</option></select></label>
                <label className="field">Date<input type="date" value={form.date} onChange={set('date')} /></label>
              </div>
              <div className="field">Photo (optional)
                <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
                  {form.image_url && <img src={form.image_url} alt="" style={{ width: 96, height: 72, objectFit: 'cover', borderRadius: 8 }} />}
                  <label className="btn btn-ghost" style={{ cursor: 'pointer' }}>{form.image_url ? 'Change photo' : 'Upload photo'}
                    <input type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(e) => pickPhoto(e.target.files?.[0])} />
                  </label>
                  {form.image_url && <button type="button" className="btn btn-ghost" onClick={() => setForm({ ...form, image_url: '' })}>Remove photo</button>}
                  <span className="muted" style={{ fontSize: 13 }}>JPG, PNG or WebP, up to 5 MB</span>
                </div>
              </div>
              {form.type === 'video' && <label className="field">YouTube link<input value={form.video_url} onChange={set('video_url')} placeholder="https://youtube.com/…" /></label>}
              <label className="field">Text<textarea value={form.body} onChange={set('body')} /></label>
              <label style={{ display: 'flex', gap: 10, alignItems: 'center', fontWeight: 600 }}><input type="checkbox" checked={form.published} onChange={set('published')} style={{ width: 18, height: 18 }} />Published</label>
              {err && <p className="form-error" role="alert" style={{ margin: 0 }}>{err}</p>}
              <div style={{ display: 'flex', gap: 8 }}>
                <button className="btn btn-primary" disabled={busy}>{busy ? 'Please wait…' : form.id ? 'Save changes' : 'Publish post'}</button>
                <button type="button" className="btn btn-ghost" onClick={() => setForm(null)}>Cancel</button>
              </div>
            </div>
          </motion.form>
        )}
      </AnimatePresence>
      {err && !form && <p className="form-error" role="alert">{err}</p>}
      <div style={{ display: 'grid', gap: 10 }}>
        <AnimatePresence>
          {items.map((n) => (
            <motion.div key={n.id} layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, x: 40 }} className="card" style={{ padding: 16, borderRadius: 14, display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
              <span className={'status ' + (n.published ? 's-Admitted' : 's-Closed')}>{n.published ? 'Live' : 'Draft'}</span>
              <span style={{ flex: '1 1 260px', minWidth: 0 }}><b>{n.title}</b><span className="muted" style={{ display: 'block', fontSize: 13 }}>{n.tag} · {n.type} · {n.date}</span></span>
              <button className="btn btn-ghost" style={{ minHeight: 36, padding: '4px 12px' }} onClick={() => act(() => updateNews(n.id, { published: !n.published }))}>{n.published ? 'Unpublish' : 'Publish'}</button>
              <button className="btn btn-ghost" style={{ minHeight: 36, padding: '4px 12px' }} onClick={() => setForm({ ...emptyNews, ...n })}>Edit</button>
              <button className="btn btn-ghost" style={{ minHeight: 36, padding: '4px 12px', color: '#B42318' }} aria-label={'Delete ' + n.title} onClick={() => window.confirm('Delete this notice? This cannot be undone.') && act(() => deleteNews(n.id))}><Icon name="trash" size={18} /></button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </>
  );
}

const emptyJob = { title: '', title_gu: '', title_hi: '', level: '', level_gu: '', level_hi: '', medium: '', medium_gu: '', medium_hi: '', body: '', body_gu: '', body_hi: '', campus: 'gandhinagar', type: 'teaching', sort: 0, published: true };

/** Open roles shown on the Careers page. English is required; Gujarati and Hindi fall back to English when empty. */
function JobsAdmin() {
  const [items, setItems] = useState([]);
  const [form, setForm] = useState(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const load = useCallback(() => listJobs({ includeDrafts: true }).then(setItems).catch((e) => { setItems([]); setErr(e.message); }), []);
  useEffect(() => { load(); }, [load]);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  async function save(e) {
    e.preventDefault();
    if (!form.title.trim()) return;
    setBusy(true); setErr('');
    const { id, created_at, ...row } = form;
    // Empty translations are saved as null so the site shows the English text instead.
    for (const k of Object.keys(row)) if (row[k] === '') row[k] = null;
    row.sort = Number(row.sort) || 0;
    try { if (id) await updateJob(id, row); else await createJob(row); setForm(null); await load(); }
    catch (e2) { setErr(e2.message || 'Could not save.'); } finally { setBusy(false); }
  }
  async function act(fn) { setErr(''); try { await fn(); await load(); } catch (e2) { setErr(e2.message || 'Could not save.'); } }
  const trio = (k, label, area) => (
    <div className="grid-2" style={{ gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' }}>
      {[['', 'English'], ['_gu', 'ગુજરાતી'], ['_hi', 'हिन्दी']].map(([sfx, lang]) => {
        const Tag = area ? 'textarea' : 'input';
        return <label key={sfx} className="field">{label} · {lang}<Tag value={form[k + sfx] || ''} onChange={set(k + sfx)} required={k === 'title' && !sfx} rows={area ? 3 : undefined} /></label>;
      })}
    </div>
  );

  return (
    <>
      <Head title="Open roles (Careers)" sub="Published roles appear on the Careers page; applicants pick one in the form">
        <button className="btn btn-dark" onClick={() => setForm({ ...emptyJob, sort: items.length + 1 })}><Icon name="plus" size={18} />New role</button>
      </Head>
      {err && <p className="form-error" role="alert">{err}</p>}
      <AnimatePresence>
        {form && (
          <motion.form onSubmit={save} className="card" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} style={{ overflow: 'hidden', borderRadius: 16, marginBottom: 16 }}>
            <div style={{ padding: 20, display: 'grid', gap: 14 }}>
              <p className="muted" style={{ margin: 0, fontSize: 14 }}>English is required. Leave Gujarati or Hindi empty to show the English text in that language.</p>
              {trio('title', 'Role title')}
              {trio('level', 'Standards / desk (e.g. Std 9–10)')}
              {trio('medium', 'Medium / languages')}
              {trio('body', 'One-line description', true)}
              <div className="grid-2" style={{ gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' }}>
                <label className="field">Type<select value={form.type} onChange={set('type')}><option value="teaching">Teaching</option><option value="staff">Non-teaching</option></select></label>
                <label className="field">Campus<select value={form.campus} onChange={set('campus')}><option value="gandhinagar">Gandhinagar</option><option value="ahmedabad">Ahmedabad</option></select></label>
                <label className="field">Order on page<input type="number" value={form.sort} onChange={set('sort')} /></label>
              </div>
              <label style={{ display: 'flex', gap: 10, alignItems: 'center', fontWeight: 600 }}><input type="checkbox" checked={form.published} onChange={set('published')} style={{ width: 18, height: 18 }} />Show on the website</label>
              <div style={{ display: 'flex', gap: 8 }}>
                <button className="btn btn-primary" disabled={busy}>{busy ? 'Saving…' : form.id ? 'Save changes' : 'Add role'}</button>
                <button type="button" className="btn btn-ghost" onClick={() => setForm(null)}>Cancel</button>
              </div>
            </div>
          </motion.form>
        )}
      </AnimatePresence>
      <div style={{ display: 'grid', gap: 10 }}>
        {items.map((j) => (
          <div key={j.id} className="card" style={{ padding: 16, borderRadius: 14, display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
            <span className={'status ' + (j.published ? 's-Admitted' : 's-Closed')}>{j.published ? 'Live' : 'Hidden'}</span>
            <span style={{ flex: '1 1 260px', minWidth: 0 }}><b>{j.title}</b><span className="muted" style={{ display: 'block', fontSize: 13 }}>{[j.level, j.medium, j.campus === 'ahmedabad' ? 'Ahmedabad' : 'Gandhinagar', j.type === 'staff' ? 'Non-teaching' : 'Teaching'].filter(Boolean).join(' · ')}</span></span>
            <button className="btn btn-ghost" style={{ minHeight: 36, padding: '4px 12px' }} onClick={() => act(() => updateJob(j.id, { published: !j.published }))}>{j.published ? 'Hide' : 'Show'}</button>
            <button className="btn btn-ghost" style={{ minHeight: 36, padding: '4px 12px' }} onClick={() => setForm({ ...emptyJob, ...j })}>Edit</button>
            <button className="btn btn-ghost" style={{ minHeight: 36, padding: '4px 12px', color: '#B42318' }} aria-label={'Delete ' + j.title} onClick={() => window.confirm(`Delete "${j.title}"? This cannot be undone.`) && act(() => deleteJob(j.id))}><Icon name="trash" size={18} /></button>
          </div>
        ))}
        {!items.length && !err && <p className="muted">No roles yet. When none are shown, the Careers page asks people to send their CV anyway.</p>}
      </div>
    </>
  );
}

/** Principal only: add, invite, re-role, switch off, reset the password of, or remove staff logins. */
function StaffAdmin({ currentId }) {
  const [list, setList] = useState(null);
  const [form, setForm] = useState({ name: '', email: '', role: 'teacher', password: '' });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [copied, setCopied] = useState(false);
  const adminUrl = typeof window !== 'undefined' ? `${window.location.origin}/admin` : '/admin';

  const load = useCallback(async () => {
    try { setList((await staffApi('GET')).users); } catch (e) { setErr(e.message); setList([]); }
  }, []);
  useEffect(() => { load(); }, [load]);

  async function run(body, after) {
    setBusy(true); setMsg(''); setErr('');
    try { const d = await staffApi('POST', body); setMsg(d.message || 'Done.'); after?.(); await load(); }
    catch (e) { setErr(e.message); } finally { setBusy(false); }
  }
  const add = (action) => (e) => {
    e?.preventDefault();
    run({ action, ...form }, () => setForm({ name: '', email: '', role: 'teacher', password: '' }));
  };
  const setF = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const resetPassword = (u) => {
    const p = window.prompt(`New password for ${u.email} (at least 8 characters):`);
    if (p) run({ action: 'password', user_id: u.id, password: p });
  };
  const remove = (u) => window.confirm(`Remove ${u.email}? They will no longer be able to sign in. This cannot be undone.`) && run({ action: 'remove', user_id: u.id });

  return (
    <>
      <Head title="Staff accounts" sub="Only the principal sees this page" />

      <div className="card" style={{ padding: 22, borderRadius: 16, marginBottom: 20, display: 'grid', gap: 8 }}>
        <h3 style={{ margin: 0, fontSize: 18 }}>What each role can do</h3>
        {Object.entries(ROLE_LABEL).map(([k, label]) => <p key={k} style={{ margin: 0, fontSize: 14 }}><b>{label}:</b> {ROLE_HELP[k]}</p>)}
      </div>

      <div className="card" style={{ padding: 22, borderRadius: 16, marginBottom: 20 }}>
        <h3 style={{ margin: '0 0 12px', fontSize: 18 }}>Add a staff member</h3>
        <form onSubmit={add('create')} style={{ display: 'grid', gap: 14, maxWidth: 560 }}>
          <div className="grid-2">
            <label className="field">Name<input value={form.name} onChange={setF('name')} placeholder="e.g. Meera Patel" /></label>
            <label className="field">Email<input type="email" value={form.email} onChange={setF('email')} required /></label>
            <label className="field">Role<select value={form.role} onChange={setF('role')}>{Object.entries(ROLE_LABEL).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
            <label className="field">First password<input type="text" value={form.password} onChange={setF('password')} placeholder="At least 8 characters" autoComplete="off" /></label>
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button className="btn btn-dark" disabled={busy || form.password.length < 8}>Create account</button>
            <button type="button" className="btn btn-ghost" disabled={busy || !form.email} onClick={add('invite')}>Email them an invite instead</button>
          </div>
        </form>
      </div>

      {msg && <p style={{ color: 'var(--green)', fontWeight: 600 }}>{msg}</p>}
      {err && <p className="form-error" role="alert">{err}</p>}

      <div className="card" style={{ borderRadius: 16, overflow: 'hidden', marginBottom: 20 }}>
        <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--line)', fontWeight: 700 }}>Everyone who can sign in {list && `(${list.length})`}</div>
        <div className="table-wrap">
          <table className="data">
            <thead><tr><th>Person</th><th>Role</th><th>Access</th><th>Last sign-in</th><th /></tr></thead>
            <tbody>
              {(list || []).map((u) => {
                const me = u.id === currentId;
                return (
                  <tr key={u.id}>
                    <td><b>{u.name || u.email}</b>{me && <span className="muted"> (you)</span>}{u.name && <span className="muted" style={{ display: 'block', fontSize: 13 }}>{u.email}</span>}</td>
                    <td>
                      <select value={u.role || ''} disabled={busy || me} aria-label={'Role for ' + u.email} onChange={(e) => run({ action: 'update', user_id: u.id, role: e.target.value, active: true })} style={{ padding: '6px 8px', borderRadius: 8, border: '1.5px solid var(--line-2)' }}>
                        {!u.role && <option value="">No access</option>}
                        {Object.entries(ROLE_LABEL).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
                      </select>
                    </td>
                    <td>
                      {u.role ? (
                        <button className="btn btn-ghost" style={{ minHeight: 32, padding: '2px 10px', fontSize: 13 }} disabled={busy || me} onClick={() => run({ action: 'update', user_id: u.id, active: !u.active })}>{u.active ? 'On · switch off' : 'Off · switch on'}</button>
                      ) : <span className="muted" style={{ fontSize: 13 }}>Pick a role to give access</span>}
                    </td>
                    <td className="muted">{u.last_sign_in_at ? ago(u.last_sign_in_at) : u.confirmed ? 'Not yet' : 'Invite not accepted'}</td>
                    <td style={{ whiteSpace: 'nowrap' }}>
                      <button className="btn btn-ghost" style={{ minHeight: 32, padding: '2px 10px', fontSize: 13 }} disabled={busy} onClick={() => resetPassword(u)}>Set password</button>
                      {!me && <button className="btn btn-ghost" style={{ minHeight: 32, padding: '2px 10px', fontSize: 13, color: '#B42318' }} disabled={busy} onClick={() => remove(u)}>Remove</button>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {list === null && <p className="muted" style={{ padding: 20, margin: 0 }}>Loading…</p>}
        </div>
      </div>

      <div className="card" style={{ padding: 22, borderRadius: 16 }}>
        <h3 style={{ margin: '0 0 8px', fontSize: 18 }}>Staff sign-in link</h3>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          <input readOnly value={adminUrl} style={{ flex: '1 1 280px', padding: '10px 14px', borderRadius: 10, border: '1.5px solid var(--line-2)', background: 'var(--mist)' }} />
          <button type="button" className="btn btn-dark" onClick={() => { navigator.clipboard?.writeText(adminUrl); setCopied(true); setTimeout(() => setCopied(false), 2500); }}>{copied ? '✓ Copied' : 'Copy link'}</button>
          <a className="btn btn-primary" style={{ background: 'var(--green)' }} href={`https://wa.me/?text=${encodeURIComponent(`Namaste! Sign in to the Safal Vidyalaya staff portal here: ${adminUrl}`)}`} target="_blank" rel="noopener noreferrer"><Icon name="whatsapp" />Share on WhatsApp</a>
        </div>
      </div>
    </>
  );
}

const emptyQuote = { quote: '', quote_gu: '', quote_hi: '', name: '', name_gu: '', name_hi: '', permission: false, published: false, sort: 0 };

/** Parent testimonials for "Parents speak". Only quotes from parents who agreed to be featured can go live. */
function TestimonialsAdmin() {
  const [items, setItems] = useState([]);
  const [form, setForm] = useState(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const load = useCallback(() => listTestimonials({ includeDrafts: true }).then(setItems).catch((e) => { setItems([]); setErr(e.message); }), []);
  useEffect(() => { load(); }, [load]);
  const set = (k) => (e) => {
    const val = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    // Untick permission and the quote can no longer be live.
    setForm((f) => ({ ...f, [k]: val, ...(k === 'permission' && !val ? { published: false } : {}) }));
  };

  async function save(e) {
    e.preventDefault();
    if (!form.quote.trim() || !form.name.trim()) return;
    setBusy(true); setErr('');
    const { id, created_at, ...row } = form;
    for (const k of Object.keys(row)) if (row[k] === '') row[k] = null;
    row.sort = Number(row.sort) || 0;
    try { if (id) await updateTestimonial(id, row); else await createTestimonial(row); setForm(null); await load(); }
    catch (e2) { setErr(e2.message || 'Could not save.'); } finally { setBusy(false); }
  }
  async function act(fn) { setErr(''); try { await fn(); await load(); } catch (e2) { setErr(e2.message || 'Could not save.'); } }
  const trio = (k, label, area) => (
    <div className="grid-2" style={{ gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' }}>
      {[['', 'English'], ['_gu', 'ગુજરાતી'], ['_hi', 'हिन्दी']].map(([sfx, lang]) => {
        const Tag = area ? 'textarea' : 'input';
        return <label key={sfx} className="field">{label} · {lang}<Tag value={form[k + sfx] || ''} onChange={set(k + sfx)} required={!sfx} rows={area ? 4 : undefined} /></label>;
      })}
    </div>
  );

  return (
    <>
      <Head title="Parent testimonials" sub="Published quotes appear in “Parents speak” on the Home and Life pages">
        <button className="btn btn-dark" onClick={() => setForm({ ...emptyQuote, sort: items.length + 1 })}><Icon name="plus" size={18} />New testimonial</button>
      </Head>
      <div className="card" style={{ padding: 16, borderRadius: 14, marginBottom: 16, fontSize: 14 }}>
        Only add a quote if the parent has agreed to have it on the website. Write their name the way they are happy to be shown,
        for example “Parent of a Std 5 student” or “Meera P., parent”. Leave Gujarati or Hindi empty to show the English text.
      </div>
      {err && <p className="form-error" role="alert">{err}</p>}
      <AnimatePresence>
        {form && (
          <motion.form onSubmit={save} className="card" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} style={{ overflow: 'hidden', borderRadius: 16, marginBottom: 16 }}>
            <div style={{ padding: 20, display: 'grid', gap: 14 }}>
              {trio('quote', 'What they said', true)}
              {trio('name', 'Shown as')}
              <label className="field" style={{ maxWidth: 200 }}>Order on page<input type="number" value={form.sort} onChange={set('sort')} /></label>
              <label style={{ display: 'flex', gap: 10, alignItems: 'center', fontWeight: 600 }}><input type="checkbox" checked={form.permission} onChange={set('permission')} style={{ width: 18, height: 18 }} />The parent agreed to be quoted on the website</label>
              <label style={{ display: 'flex', gap: 10, alignItems: 'center', fontWeight: 600, opacity: form.permission ? 1 : 0.5 }}><input type="checkbox" checked={form.published} disabled={!form.permission} onChange={set('published')} style={{ width: 18, height: 18 }} />Show on the website</label>
              <div style={{ display: 'flex', gap: 8 }}>
                <button className="btn btn-primary" disabled={busy}>{busy ? 'Saving…' : form.id ? 'Save changes' : 'Add testimonial'}</button>
                <button type="button" className="btn btn-ghost" onClick={() => setForm(null)}>Cancel</button>
              </div>
            </div>
          </motion.form>
        )}
      </AnimatePresence>
      <div style={{ display: 'grid', gap: 10 }}>
        {items.map((q) => (
          <div key={q.id} className="card" style={{ padding: 16, borderRadius: 14, display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
            <span className={'status ' + (q.published ? 's-Admitted' : 's-Closed')}>{q.published ? 'Live' : 'Hidden'}</span>
            <span style={{ flex: '1 1 260px', minWidth: 0 }}><b>“{q.quote.length > 90 ? q.quote.slice(0, 90) + '…' : q.quote}”</b><span className="muted" style={{ display: 'block', fontSize: 13 }}>{q.name}{q.permission ? '' : ' · no permission recorded'}</span></span>
            <button className="btn btn-ghost" style={{ minHeight: 36, padding: '4px 12px' }} disabled={!q.permission} title={q.permission ? '' : 'Tick permission first (Edit)'} onClick={() => act(() => updateTestimonial(q.id, { published: !q.published }))}>{q.published ? 'Hide' : 'Show'}</button>
            <button className="btn btn-ghost" style={{ minHeight: 36, padding: '4px 12px' }} onClick={() => setForm({ ...emptyQuote, ...q })}>Edit</button>
            <button className="btn btn-ghost" style={{ minHeight: 36, padding: '4px 12px', color: '#B42318' }} aria-label="Delete testimonial" onClick={() => window.confirm('Delete this testimonial? This cannot be undone.') && act(() => deleteTestimonial(q.id))}><Icon name="trash" size={18} /></button>
          </div>
        ))}
        {!items.length && !err && <p className="muted">No testimonials yet. Until there are some, “Parents speak” shows only the link to the school’s Google reviews.</p>}
      </div>
    </>
  );
}
