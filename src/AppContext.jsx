import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { supabase } from './supabase';

const Ctx = createContext(null);
export const useApp = () => useContext(Ctx);

export function AppProvider({ children }) {
  const [session, setSession] = useState(undefined);
  const [profile, setProfile] = useState(null);
  const [lookups, setLookups] = useState({ staff: [], kpis: [], agreements: [], activities: [] });

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => sub.subscription.unsubscribe();
  }, []);

  const loadProfile = useCallback(async () => {
    if (!session) { setProfile(null); return; }
    const { data } = await supabase.from('profiles').select('*').eq('id', session.user.id).maybeSingle();
    setProfile(data || { role: 'pending', email: session.user.email });
  }, [session]);
  useEffect(() => { loadProfile(); }, [loadProfile]);

  const refreshLookups = useCallback(async () => {
    const [s, k, a, ac] = await Promise.all([
      supabase.from('staff').select('*').order('created_at'),
      supabase.from('kpis').select('*').order('unit').order('seq'),
      supabase.from('intl_agreements').select('id,institution,agreement_type,status').order('institution'),
      supabase.from('intl_activities').select('id,title,activity_date').order('activity_date', { ascending: false }),
    ]);
    setLookups({ staff: s.data || [], kpis: k.data || [], agreements: a.data || [], activities: ac.data || [] });
  }, []);
  const member = profile && ['admin', 'comm', 'intl', 'viewer'].includes(profile.role);
  useEffect(() => { if (member) refreshLookups(); }, [member, refreshLookups]);

  const canWrite = (unit) => profile?.role === 'admin' || profile?.role === unit;

  return (
    <Ctx.Provider value={{ session, profile, member, lookups, refreshLookups, loadProfile, canWrite }}>
      {children}
    </Ctx.Provider>
  );
}
