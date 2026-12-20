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
import type { Profile } from '../types';
import { applyAppearance, saveAppearance } from '../utils/appearance';

interface AuthContextValue {
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  loading: boolean;
  configured: boolean;
  refreshProfile: () => Promise<void>;
  signOut: () => Promise<void>;
}
const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  // True once the profile for the current user has been fetched (or failed). Without this, route guards
  // run while profile is still null and bounce deep links (e.g. /register from a notification) to /setup and then /.
  const [profileReady, setProfileReady] = useState(false);

  const refreshProfile = async () => {
    if (!supabase || !session?.user) {
      setProfile(null);
      return;
    }
    const { data } = await supabase.from('profiles').select('*').eq('id', session.user.id).maybeSingle();
    setProfile(data as Profile | null);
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
      if (!nextSession) setProfile(null);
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
      loading: isLoading,
      configured: Boolean(supabase),
      refreshProfile,
      signOut: async () => {
        if (supabase) await supabase.auth.signOut();
      },
    }),
    [session, profile, isLoading],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth skal bruges inde i AuthProvider');
  return value;
}
