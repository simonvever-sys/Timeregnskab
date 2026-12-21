import {
  createContext,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import type { Profile, Workplace } from '../types';
import {
  listWorkplaces,
  pickActiveWorkplace,
  profileForWorkplace,
  readStoredActiveId,
  storeActiveId,
} from '../services/workplaceService';
import { applyAppearance, saveAppearance } from '../utils/appearance';

interface AuthContextValue {
  session: Session | null;
  user: User | null;
  /** Personal settings, with the active job's settings merged in. */
  profile: Profile | null;
  workplaces: Workplace[];
  activeWorkplace: Workplace | null;
  setActiveWorkplace: (id: string) => void;
  loading: boolean;
  configured: boolean;
  refreshProfile: () => Promise<void>;
  signOut: () => Promise<void>;
}
const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [rawProfile, setProfile] = useState<Profile | null>(null);
  const [workplaces, setWorkplaces] = useState<Workplace[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  // True once the profile for the current user has been fetched (or failed). Without this, route guards
  // run while profile is still null and bounce deep links (e.g. /register from a notification) to /setup and then /.
  const [profileReady, setProfileReady] = useState(false);

  const refreshProfile = async () => {
    if (!supabase || !session?.user) {
      setProfile(null);
      setWorkplaces([]);
      return;
    }
    const uid = session.user.id;
    const [{ data }, jobs] = await Promise.all([
      supabase.from('profiles').select('*').eq('id', uid).maybeSingle(),
      listWorkplaces(uid).catch(() => [] as Workplace[]),
    ]);
    setProfile(data as Profile | null);
    setWorkplaces(jobs);
    setActiveId((current) => pickActiveWorkplace(jobs, current ?? readStoredActiveId(uid))?.id ?? null);
  };

  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      return;
    }
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      if (!nextSession) {
        setProfile(null);
        setWorkplaces([]);
        setActiveId(null);
      }
      setLoading(false);
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  // Depend on the user id, not the session object: Supabase issues a new session object on every token refresh / tab focus.
  const userId = session?.user.id;
  useEffect(() => {
    if (!userId) {
      setProfileReady(false);
      return;
    }
    let cancelled = false;
    setProfileReady(false);
    refreshProfile()
      .catch(() => undefined)
      .finally(() => {
        if (!cancelled) setProfileReady(true);
      });
    return () => {
      cancelled = true;
    };
  }, [userId]);
  const activeWorkplace = useMemo(
    () => workplaces.find((w) => w.id === activeId) ?? workplaces[0] ?? null,
    [workplaces, activeId],
  );
  const profile = useMemo(
    () => (rawProfile ? profileForWorkplace(rawProfile, activeWorkplace) : null),
    [rawProfile, activeWorkplace],
  );
  const setActiveWorkplace = (id: string) => {
    if (userId) storeActiveId(userId, id);
    setActiveId(id);
  };
  useLayoutEffect(() => {
    if (!profile) return;
    const appearance = { theme: profile.theme, accentColor: profile.accent_color };
    applyAppearance(appearance);
    saveAppearance(appearance);
  }, [profile]);
  const isLoading = loading || (Boolean(session) && !profileReady);
  const value = useMemo(
    () => ({
      session,
      user: session?.user ?? null,
      profile,
      workplaces,
      activeWorkplace,
      setActiveWorkplace,
      loading: isLoading,
      configured: Boolean(supabase),
      refreshProfile,
      signOut: async () => {
        if (supabase) await supabase.auth.signOut();
      },
    }),
    [session, profile, workplaces, activeWorkplace, isLoading],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth skal bruges inde i AuthProvider');
  return value;
}
