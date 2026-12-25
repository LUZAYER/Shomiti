import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import type { Session, User } from '@supabase/supabase-js';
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
  isReadOnly: boolean;
  isPending: boolean;
  isInactive: boolean;
  signIn: (phoneOrId: string, password: string, mode: 'staff' | 'member') => Promise<void>;
  signUp: (params: {
    phone: string;
    password: string;
    fullName: string;
    memberCode?: string;
  }) => Promise<{ pendingApproval: boolean }>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function normalizePhoneOrId(input: string, mode: 'staff' | 'member'): string {
  const trimmed = input.trim();
  // Preserve direct synthetic or legacy email if already contains '@'
  if (trimmed.includes('@')) return trimmed.toLowerCase();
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
    async (phoneOrId: string, password: string, mode: 'staff' | 'member') => {
      const authId = normalizePhoneOrId(phoneOrId, mode);
      const { error } = await supabase.auth.signInWithPassword({
        email: authId,
        password,
      });
      if (error) throw error;
    },
    []
  );

  const signUp = useCallback(
    async (params: {
      phone: string;
      password: string;
      fullName: string;
      memberCode?: string;
    }) => {
      const cleanPhone = params.phone.replace(/[^0-9]/g, '');
      if (cleanPhone.length < 6) {
        throw new Error('Please enter a valid mobile number');
      }
      const authId = `member.${cleanPhone}@somitihisab.app`;
      const { error } = await supabase.auth.signUp({
        email: authId,
        password: params.password,
        options: {
          data: {
            full_name: params.fullName.trim(),
            phone: cleanPhone,
            role: 'member',
            member_code: params.memberCode?.trim() || null,
          },
        },
      });
      if (error) throw error;
      // Sign out immediately so unapproved member waits for admin approval
      await supabase.auth.signOut();
      return { pendingApproval: true };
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

  const role = profile?.role ?? 'member';
  const isStaff = ['super_admin', 'admin', 'accountant', 'collection_officer', 'employee', 'viewer'].includes(role);
  const isAdmin = ['super_admin', 'admin'].includes(role);
  const isReadOnly = role === 'viewer';
  const isPending = profile?.status === 'pending';
  const isInactive = profile?.status === 'inactive' || profile?.status === 'suspended';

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
        isReadOnly,
        isPending,
        isInactive,
        signIn,
        signUp,
        signOut,
        refreshProfile,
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
