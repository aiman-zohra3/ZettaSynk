'use client';

import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import { hasPermission } from '@/lib/roles';
import { logActivity } from '@/lib/activityLogger';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser]       = useState(null);   // supabase auth user
  const [profile, setProfile] = useState(null);   // row from public.profiles
  const [loading, setLoading] = useState(true);

  // Load profile row (role + full_name) for a given auth user id
  const loadProfile = useCallback(async (authUser) => {
    if (!authUser) { setProfile(null); return; }
    const { data, error } = await supabase
      .from('profiles')
      .select('id, full_name, role, company')
      .eq('id', authUser.id)
      .single();
    if (!error && data) setProfile(data);
    else setProfile({ id: authUser.id, full_name: authUser.email, role: 'viewer', company: '' });
  }, []);

  useEffect(() => {
    // Initial session check
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      loadProfile(session?.user ?? null).finally(() => setLoading(false));
    });

    // Listen for auth state changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      const authUser = session?.user ?? null;
      setUser(authUser);
      loadProfile(authUser);
    });

    return () => subscription.unsubscribe();
  }, [loadProfile]);

  // ── Auth actions ──────────────────────────────────────────────────────────
  const signIn = async (email, password) => {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
    // Log after successful sign-in
    await logActivity({
      level: 'INFO',
      category: 'auth',
      action: 'login',
      description: `User signed in: ${email}`,
    });
    return data;
  };

  const signUp = async ({ email, password, fullName, company }) => {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { full_name: fullName, company } },
    });
    if (error) throw error;
    await logActivity({
      level: 'INFO',
      category: 'auth',
      action: 'signup',
      description: `New account created: ${email}`,
      metadata: { full_name: fullName, company },
    });
    return data;
  };

  const signOut = async () => {
    // Log before clearing session
    await logActivity({
      level: 'INFO',
      category: 'auth',
      action: 'logout',
      description: `User signed out: ${user?.email ?? 'unknown'}`,
    });
    await supabase.auth.signOut();
    setUser(null);
    setProfile(null);
  };

  // ── Permission helper exposed to all consumers ────────────────────────────
  const can = (permission) => hasPermission(profile?.role, permission);

  const value = {
    user,
    profile,
    loading,
    signIn,
    signUp,
    signOut,
    can,
    role: profile?.role ?? null,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
