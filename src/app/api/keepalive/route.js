import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

/**
 * Called once a day by Vercel Cron (see vercel.json). A small real database read counts as activity,
 * so Supabase's free plan does not pause the project after 7 quiet days.
 */
export const dynamic = 'force-dynamic';

export async function GET(request) {
  const secret = process.env.CRON_SECRET;
  if (secret && request.headers.get('authorization') !== `Bearer ${secret}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return NextResponse.json({ ok: false, reason: 'Supabase is not configured' });
  const db = createClient(url, key, { auth: { persistSession: false } });
  const { error } = await db.from('news').select('id').limit(1);
  if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 502 });
  return NextResponse.json({ ok: true, at: new Date().toISOString() });
}
