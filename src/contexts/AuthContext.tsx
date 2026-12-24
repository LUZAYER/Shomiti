import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { Capacitor } from '@capacitor/core';
import { supabase } from '@/lib/supabase/client';
import type { Organization, Profile } from '@/types/database';

interface AuthContextValue {
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  org: Organization | null;
  loading: boolean;
  isStaff: boolean;
  isAdmin: boolean;
  signIn: (emailOrId: string, password: string, mode: 'staff' | 'member') => Promise<void>;
  signUp: (params: {
    email: string;
    password: string;
    fullName: string;
    phone: string;
    memberCode?: string;
  }) => Promise<{ needsConfirmation: boolean }>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function normalizeIdentifierToEmail(input: string, mode: 'staff' | 'member'): string {
  const trimmed = input.trim();
  if (trimmed.includes('@')) return trimmed;
  const clean = trimmed.replace(/[^a-zA-Z0-9_-]/g, '');
  return mode === 'staff'
    ? `staff.${clean}@somitihisab.app`
    : `member.${clean.toLowerCase()}@somitihisab.app`;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [org, setOrg] = useState<Organization | null>(null);
  const [loading, setLoading] = useState(true);

  const loadProfile = useCallback(async (uid: string) => {
    const { data: prof } = await supabase
      .from('sh_profiles')
      .select('*')
      .eq('id', uid)
      .maybeSingle();

    if (prof) {
      setProfile(prof as Profile);
      const { data: orgData } = await supabase
        .from('sh_organizations')
        .select('*')
        .eq('id', prof.org_id)
        .maybeSingle();
      if (orgData) setOrg(orgData as Organization);
    } else {
      setProfile(null);
      setOrg(null);
    }
  }, []);

  useEffect(() => {
    let mounted = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      setSession(data.session);
      setUser(data.session?.user ?? null);
      if (data.session?.user) {
        loadProfile(data.session.user.id).finally(() => {
          if (mounted) setLoading(false);
        });
      } else {
        setLoading(false);
      }
    });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setUser(nextSession?.user ?? null);
      if (nextSession?.user) {
        loadProfile(nextSession.user.id);
      } else {
        setProfile(null);
        setOrg(null);
      }
    });

    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
    };
  }, [loadProfile]);

  const signIn = useCallback(
    async (emailOrId: string, password: string, mode: 'staff' | 'member') => {
      const email = normalizeIdentifierToEmail(emailOrId, mode);
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
    },
    []
  );

  const signUp = useCallback(
    async (params: {
      email: string;
      password: string;
      fullName: string;
      phone: string;
      memberCode?: string;
    }) => {
      const redirectUrl = Capacitor.isNativePlatform()
        ? 'somitihisab://login'
        : `${window.location.origin}/login`;
      const { data, error } = await supabase.auth.signUp({
        email: params.email.trim(),
        password: params.password,
        options: {
          emailRedirectTo: redirectUrl,
          data: {
            full_name: params.fullName,
            phone: params.phone,
            role: 'member',
            member_code: params.memberCode || null,
          },
        },
      });
      if (error) throw error;
      return { needsConfirmation: !data.session };
    },
    []
  );

  const signOut = useCallback(async () => {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
    setProfile(null);
    setOrg(null);
  }, []);

  const refreshProfile = useCallback(async () => {
    if (user) await loadProfile(user.id);
  }, [user, loadProfile]);

  const resetPassword = useCallback(async (email: string) => {
    const redirectUrl = Capacitor.isNativePlatform()
      ? 'somitihisab://login'
      : `${window.location.origin}/login`;
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: redirectUrl,
    });
    if (error) throw error;
  }, []);

  const role = profile?.role ?? 'member';
  const isStaff = ['super_admin', 'admin', 'accountant', 'collection_officer', 'employee'].includes(role);
  const isAdmin = ['super_admin', 'admin'].includes(role);

  return (
    <AuthContext.Provider
      value={{
        session,
        user,
        profile,
        org,
        loading,
        isStaff,
        isAdmin,
        signIn,
        signUp,
        signOut,
        refreshProfile,
        resetPassword,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
