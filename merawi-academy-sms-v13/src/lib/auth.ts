import { useEffect, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase } from './supabase';
import { isRole, type Role } from './permissions';

export interface Profile {
  id: string;
  role: Role;
  teacherId: string | null;
  studentId: string | null;
  name: string;
}

export function useAuth() {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      if (!data.session) setLoading(false);
    });
    const { data } = supabase.auth.onAuthStateChange((_e, s) => {
      setSession(s);
      if (!s) { setProfile(null); setLoading(false); }
    });
    return () => data.subscription.unsubscribe();
  }, []);

  // Load the role, then re-check it every minute and whenever the tab regains focus, so an
  // administrator changing or deactivating an account takes effect without waiting for a sign-out.
  useEffect(() => {
    if (!session) return;
    let off = false;
    const fetchProfile = async (first: boolean) => {
      if (first) setLoading(true);
      const { data, error } = await supabase.rpc('my_profile');
      if (off) return;
      if (error && !first) return; // transient network problem: keep the current view
      const p = Array.isArray(data) ? data[0] : null;
      const next: Profile | null = p && isRole(p.role)
        ? { id: p.id, role: p.role, teacherId: p.teacher_id, studentId: p.student_id, name: p.full_name }
        : null;
      setProfile((prev) => (prev && next && prev.id === next.id && prev.role === next.role && prev.teacherId === next.teacherId && prev.studentId === next.studentId ? prev : next));
      if (first) setLoading(false);
    };
    fetchProfile(true);
    const timer = setInterval(() => fetchProfile(false), 60_000);
    const onVisible = () => { if (document.visibilityState === 'visible') fetchProfile(false); };
    document.addEventListener('visibilitychange', onVisible);
    return () => { off = true; clearInterval(timer); document.removeEventListener('visibilitychange', onVisible); };
  }, [session]);

  return { session, profile, loading };
}
