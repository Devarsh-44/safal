'use client';
/**
 * Data layer. Every function works in two modes:
 *  - LIVE: Supabase (when NEXT_PUBLIC_SUPABASE_URL / ANON_KEY are set)
 *  - DEMO: browser localStorage, so the site is fully clickable with no backend.
 * Pages only import from here, so swapping modes never touches UI code.
 */
import { supabase, isLive } from './supabase';
import { seedNews } from './content';
import { v3Strings } from './v3Strings';

export { isLive };

export const DEMO_ADMIN = { email: 'admin@safal.demo', password: 'safal2026' };

const LS = {
  get(k, fallback) {
    try { const v = localStorage.getItem('sv_' + k); return v ? JSON.parse(v) : fallback; } catch { return fallback; }
  },
  set(k, v) { try { localStorage.setItem('sv_' + k, JSON.stringify(v)); } catch {} },
};

const uid = () => (globalThis.crypto?.randomUUID?.() ?? String(Date.now()) + Math.random().toString(16).slice(2));
const now = () => new Date().toISOString();
/** A short reference a parent can quote on the phone, e.g. SV-2026-K7Q3ZP. Six random characters, so two families never share one. */
export const makeRef = () => {
  const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // no 0/O or 1/I, which are easy to mix up when read aloud
  const bytes = globalThis.crypto?.getRandomValues?.(new Uint8Array(6)) ?? Array.from({ length: 6 }, () => Math.floor(Math.random() * 256));
  return 'SV-' + new Date().getFullYear() + '-' + Array.from(bytes, (b) => abc[b % abc.length]).join('');
};

/** True for a dropped or timed-out connection, as opposed to the database refusing the data. */
const isNetworkError = (e) => {
  const m = String(e?.message || e || '').toLowerCase();
  return e?.name === 'TypeError' || e?.name === 'StorageUnknownError' || /fetch|network|timed? ?out|econnreset|load failed|connection/.test(m) || (Number(e?.status) >= 500);
};

/**
 * Runs `fn`, retrying up to two more times if the connection drops (common on mobile data).
 * Callers make a retry safe: rows carry their own id and files their own path, so retrying
 * something that did arrive comes back as a duplicate, which counts as success.
 */
async function withRetry(fn, isDuplicate) {
  for (let attempt = 1; ; attempt++) {
    try { return await fn(); } catch (e) {
      if (attempt > 1 && isDuplicate?.(e)) return;
      if (attempt >= 3 || !isNetworkError(e)) throw e;
      await new Promise((r) => setTimeout(r, 700 * attempt));
    }
  }
}

function demoList(table) { return LS.get(table, []); }
function demoInsert(table, row) {
  const rows = demoList(table);
  const full = { id: uid(), created_at: now(), ...row };
  LS.set(table, [full, ...rows]);
  return full;
}
function demoUpdate(table, id, patch) {
  const rows = demoList(table).map((r) => (r.id === id ? { ...r, ...patch } : r));
  LS.set(table, rows);
}
function demoDelete(table, id) { LS.set(table, demoList(table).filter((r) => r.id !== id)); }

/** Longest text each field may hold (matches supabase/migrations/004_input_limits.sql). Longer text is trimmed, never refused. */
const LIMITS = {
  parent_name: 120, student_name: 120, name: 120, phone: 25, email: 200, standard: 60, stream: 40, medium: 40,
  campus: 60, relation: 40, subject: 200, address: 300, experience: 80, qualification: 300, message: 3990,
};
const clip = (row) => Object.fromEntries(Object.entries(row).map(([k, v]) => [k, typeof v === 'string' && LIMITS[k] ? v.slice(0, LIMITS[k]) : v]));

async function insert(table, raw) {
  const row = ['enquiries', 'messages', 'applications'].includes(table) ? clip(raw) : raw; // only the public forms
  if (!isLive) return demoInsert(table, row);
  // No .select(): anonymous visitors may insert but not read rows back (RLS).
  // The row gets its id here, so a retry after a dropped connection cannot save it twice.
  const id = globalThis.crypto?.randomUUID?.();
  const full = id ? { id, ...row } : row;
  await withRetry(async () => { const { error } = await supabase.from(table).insert(full); if (error) throw error; }, (e) => id && e?.code === '23505');
  return full;
}

/* ---------- Public forms ---------- */

export async function createEnquiry(enquiry) {
  const ref = makeRef();
  await insert('enquiries', { ref, status: 'New', ...enquiry });
  return { ref };
}

export async function createApplication(app) { return insert('applications', { status: 'New', ...app }); }

export async function createMessage(msg) { return insert('messages', { handled: false, ...msg }); }

/** Uploads a file to Supabase Storage (bucket must exist). In demo mode only the file name is kept. */
export async function uploadFile(bucket, file) {
  if (!file) return null;
  if (!isLive) return file.name;
  // A random part keeps two parents uploading "birth.pdf" at the same moment apart.
  const path = `${Date.now()}-${uid().slice(-8)}-${file.name.replace(/[^\w.-]+/g, '_').slice(-80)}`;
  await withRetry(async () => {
    const { error } = await supabase.storage.from(bucket).upload(path, file, { contentType: file.type || undefined });
    if (error) throw error;
  }, (e) => /exist|duplicate/i.test(e?.message || '') || String(e?.statusCode) === '409');
  return path;
}

/** Returns a temporary signed URL (valid 1 hour) to view/download private files from Supabase Storage. */
export async function getFileUrl(bucket, path) {
  if (!path) return null;
  if (!isLive) return null;
  const { data, error } = await supabase.storage.from(bucket).createSignedUrl(path, 3600);
  if (error) {
    console.error('Error getting signed url for ' + path, error);
    return null;
  }
  return data?.signedUrl || null;
}

/* ---------- News ---------- */

export async function listNews({ includeDrafts = false } = {}) {
  if (!isLive) {
    let rows = LS.get('news', null);
    if (!rows) { rows = seedNews.map((n) => ({ ...n, id: uid(), created_at: now() })); LS.set('news', rows); }
    return includeDrafts ? rows : rows.filter((r) => r.published);
  }
  let q = supabase.from('news').select('*').order('date', { ascending: false });
  if (!includeDrafts) q = q.eq('published', true);
  const { data, error } = await q;
  if (error) throw error;
  return data;
}

export async function createNews(item) { return insert('news', item); }
export async function updateNews(id, patch) {
  if (!isLive) return demoUpdate('news', id, patch);
  const { error } = await supabase.from('news').update(patch).eq('id', id);
  if (error) throw error;
}
export async function deleteNews(id) {
  if (!isLive) return demoDelete('news', id);
  const { error } = await supabase.from('news').delete().eq('id', id);
  if (error) throw error;
}

/** Uploads a notice photo to the public `news-images` bucket and returns its public URL. */
export async function uploadNewsImage(file) {
  if (!file) return null;
  if (!isLive) return URL.createObjectURL(file);
  const path = `${Date.now()}-${uid().slice(-8)}-${file.name.replace(/[^\w.-]+/g, '_').slice(-80)}`;
  const { error } = await supabase.storage.from('news-images').upload(path, file, { contentType: file.type });
  if (error) throw error;
  return supabase.storage.from('news-images').getPublicUrl(path).data.publicUrl;
}

/* ---------- Open roles (Careers) ---------- */

const JOB_META = [['gandhinagar', 'teaching'], ['gandhinagar', 'teaching'], ['ahmedabad', 'teaching'], ['gandhinagar', 'teaching'], ['gandhinagar', 'teaching'], ['gandhinagar', 'staff']];
function demoJobs() {
  let rows = LS.get('jobs', null);
  if (!rows) {
    const { en, gu, hi } = v3Strings;
    rows = en.cr.roles.items.map((r, i) => {
      const g = gu.cr.roles.items[i], h = hi.cr.roles.items[i];
      return { id: uid(), created_at: now(), title: r[0], title_gu: g[0], title_hi: h[0], level: r[1], level_gu: g[1], level_hi: h[1], medium: r[2], medium_gu: g[2], medium_hi: h[2], body: r[3], body_gu: g[3], body_hi: h[3], campus: JOB_META[i][0], type: JOB_META[i][1], sort: i + 1, published: true };
    });
    LS.set('jobs', rows);
  }
  return rows;
}

export async function listJobs({ includeDrafts = false } = {}) {
  if (!isLive) {
    const rows = [...demoJobs()].sort((a, b) => a.sort - b.sort);
    return includeDrafts ? rows : rows.filter((r) => r.published);
  }
  let q = supabase.from('jobs').select('*').order('sort').order('created_at');
  if (!includeDrafts) q = q.eq('published', true);
  const { data, error } = await q;
  if (error) throw error;
  return data;
}
export async function createJob(job) { if (!isLive) { demoJobs(); return demoInsert('jobs', job); } return insert('jobs', job); }
export async function updateJob(id, patch) { return updateRow('jobs', id, patch); }
export async function deleteJob(id) { return deleteRow('jobs', id); }

/* ---------- Parent testimonials ---------- */

export async function listTestimonials({ includeDrafts = false } = {}) {
  if (!isLive) {
    const rows = [...demoList('testimonials')].sort((x, y) => x.sort - y.sort);
    return includeDrafts ? rows : rows.filter((r) => r.published);
  }
  let q = supabase.from('testimonials').select('*').order('sort').order('created_at');
  if (!includeDrafts) q = q.eq('published', true);
  const { data, error } = await q;
  if (error) throw error;
  return data;
}
export async function createTestimonial(row) { return insert('testimonials', row); }
export async function updateTestimonial(id, patch) { return updateRow('testimonials', id, patch); }
export async function deleteTestimonial(id) { return deleteRow('testimonials', id); }

/* ---------- Admin (staff only) ---------- */

export async function deleteRow(table, id) {
  if (!isLive) return demoDelete(table, id);
  const { error } = await supabase.from(table).delete().eq('id', id);
  if (error) throw error;
}

/** The signed-in user's role: 'principal' | 'office' | 'teacher', or null for a login with no access. */
export async function getMyRole(user) {
  if (!isLive) return 'principal';
  if (!user) return null;
  const { data } = await supabase.from('staff').select('role, active').eq('user_id', user.id).maybeSingle();
  return data?.active ? data.role : null;
}

/** Calls the principal-only staff API with the signed-in user's token. */
export async function staffApi(method, body) {
  if (!isLive) throw new Error('Staff accounts need the live database.');
  const { data } = await supabase.auth.getSession();
  const res = await fetch('/api/admin/staff', {
    method,
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + (data.session?.access_token || '') },
    body: body ? JSON.stringify(body) : undefined,
  });
  const d = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(d.error || 'Something went wrong.');
  return d;
}

export async function listTable(table) {
  if (!isLive) return demoList(table);
  const { data, error } = await supabase.from(table).select('*').order('created_at', { ascending: false });
  if (error) throw error;
  return data;
}

export async function updateRow(table, id, patch) {
  if (!isLive) return demoUpdate(table, id, patch);
  const { error } = await supabase.from(table).update(patch).eq('id', id);
  if (error) throw error;
}

export async function signIn(email, password) {
  if (!isLive) {
    if (email.trim().toLowerCase() === DEMO_ADMIN.email && password === DEMO_ADMIN.password) {
      LS.set('session', { email: DEMO_ADMIN.email });
      return { email: DEMO_ADMIN.email };
    }
    throw new Error('Wrong email or password.');
  }
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
  return data.user;
}

export async function signOut() {
  if (!isLive) return LS.set('session', null);
  await supabase.auth.signOut();
}

export async function getUser() {
  if (!isLive) return LS.get('session', null);
  const { data } = await supabase.auth.getUser();
  return data.user;
}
