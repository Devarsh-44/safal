import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

/**
 * Staff accounts. Only an active principal may use this route: the caller sends their Supabase
 * access token, we check it and their role, and only then use the service-role key.
 */
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const ROLES = ['principal', 'office', 'teacher'];

const fail = (error, status) => NextResponse.json({ error }, { status });
const admin = () => createClient(url, serviceKey, { auth: { autoRefreshToken: false, persistSession: false } });

/** Returns { db, me } for an active principal, or a NextResponse to send back. */
async function principalOnly(request) {
  if (!url || !serviceKey) return fail('Staff management is not set up on this server (missing SUPABASE_SERVICE_ROLE_KEY).', 503);
  const token = (request.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  if (!token) return fail('Please sign in.', 401);
  const db = admin();
  const { data: auth, error } = await db.auth.getUser(token);
  if (error || !auth?.user) return fail('Your session has expired. Please sign in again.', 401);
  const { data: me } = await db.from('staff').select('user_id, role, active').eq('user_id', auth.user.id).maybeSingle();
  if (!me || !me.active || me.role !== 'principal') return fail('Only the principal can manage staff accounts.', 403);
  return { db, me };
}

/** How many active principals there would be if `userId` became `next` (role/active). */
async function principalsAfter(db, userId, next) {
  const { data } = await db.from('staff').select('user_id, role, active');
  return (data || []).filter((s) => {
    const row = s.user_id === userId ? { ...s, ...next } : s;
    return row.active && row.role === 'principal';
  }).length;
}

export async function GET(request) {
  const gate = await principalOnly(request);
  if (gate instanceof NextResponse) return gate;
  const { db } = gate;
  const [{ data: list, error }, { data: rows }] = await Promise.all([
    db.auth.admin.listUsers({ perPage: 1000 }),
    db.from('staff').select('*'),
  ]);
  if (error) return fail(error.message, 500);
  const byId = Object.fromEntries((rows || []).map((r) => [r.user_id, r]));
  const users = (list?.users || []).map((u) => ({
    id: u.id,
    email: u.email,
    name: byId[u.id]?.name || '',
    role: byId[u.id]?.role || null, // null: a login with no access (for example someone who signed up on their own)
    active: byId[u.id]?.active ?? false,
    created_at: u.created_at,
    last_sign_in_at: u.last_sign_in_at,
    confirmed: Boolean(u.email_confirmed_at),
  }));
  return NextResponse.json({ users });
}

export async function POST(request) {
  const gate = await principalOnly(request);
  if (gate instanceof NextResponse) return gate;
  const { db, me } = gate;

  let body;
  try { body = await request.json(); } catch { return fail('Bad request.', 400); }
  const { action } = body;
  const email = String(body.email || '').trim().toLowerCase();
  const name = String(body.name || '').trim() || null;
  const role = body.role;
  const userId = body.user_id;

  try {
    if (action === 'create' || action === 'invite') {
      if (!/^\S+@\S+\.\S+$/.test(email)) return fail('Enter a valid email address.', 400);
      if (!ROLES.includes(role)) return fail('Choose a role.', 400);
      let user;
      if (action === 'create') {
        if (String(body.password || '').length < 8) return fail('The password must be at least 8 characters.', 400);
        const { data, error } = await db.auth.admin.createUser({ email, password: body.password, email_confirm: true });
        if (error) return fail(error.message, 400);
        user = data.user;
      } else {
        const { data, error } = await db.auth.admin.inviteUserByEmail(email, { redirectTo: `${new URL(request.url).origin}/admin` });
        if (error) return fail(error.message, 400);
        user = data.user;
      }
      const { error } = await db.from('staff').upsert({ user_id: user.id, email, name, role, active: true });
      if (error) return fail(error.message, 500);
      return NextResponse.json({ ok: true, message: action === 'create' ? `Account created for ${email}.` : `Invitation sent to ${email}.` });
    }

    if (!userId) return fail('Missing staff member.', 400);

    if (action === 'update') {
      // Also used to give access to a login that has no role yet.
      const next = {};
      if (role !== undefined) { if (!ROLES.includes(role)) return fail('Unknown role.', 400); next.role = role; }
      if (body.active !== undefined) next.active = Boolean(body.active);
      if (body.name !== undefined) next.name = name;
      if (userId === me.user_id && (next.role && next.role !== 'principal' || next.active === false)) {
        return fail('You cannot lower or switch off your own access. Ask another principal to do it.', 400);
      }
      if (await principalsAfter(db, userId, next) < 1) return fail('There must always be at least one active principal.', 400);
      const { data: existing } = await db.from('staff').select('user_id').eq('user_id', userId).maybeSingle();
      if (existing) {
        const { error } = await db.from('staff').update(next).eq('user_id', userId);
        if (error) return fail(error.message, 500);
      } else {
        const { data: u, error: ue } = await db.auth.admin.getUserById(userId);
        if (ue || !u?.user) return fail('That login no longer exists.', 404);
        const { error } = await db.from('staff').insert({ user_id: userId, email: u.user.email, role: 'teacher', active: true, ...next });
        if (error) return fail(error.message, 500);
      }
      return NextResponse.json({ ok: true, message: 'Saved.' });
    }

    if (action === 'password') {
      if (String(body.password || '').length < 8) return fail('The new password must be at least 8 characters.', 400);
      const { error } = await db.auth.admin.updateUserById(userId, { password: body.password });
      if (error) return fail(error.message, 400);
      return NextResponse.json({ ok: true, message: 'Password changed. Share it with them privately.' });
    }

    if (action === 'remove') {
      if (userId === me.user_id) return fail('You cannot remove your own account.', 400);
      if (await principalsAfter(db, userId, { active: false }) < 1) return fail('There must always be at least one active principal.', 400);
      const { error } = await db.auth.admin.deleteUser(userId); // the staff row goes with it (on delete cascade)
      if (error) return fail(error.message, 400);
      return NextResponse.json({ ok: true, message: 'Account removed.' });
    }

    return fail('Unknown action.', 400);
  } catch (err) {
    return fail(err.message || 'Something went wrong.', 500);
  }
}
