"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState
} from "react";
import { usePathname, useRouter } from "next/navigation";
import type { Session, User } from "@supabase/supabase-js";
import { getSupabaseClient } from "@/lib/supabase";
import {
  ensureProfile,
  fetchGroups,
  fetchProfile
} from "@/lib/data";
import type { GroupSummary, Profile } from "@/lib/types";
import { LoadingScreen } from "@/components/loading-screen";
import { SetupRequired } from "@/components/setup-required";

type AppContextValue = {
  session: Session;
  user: User;
  profile: Profile;
  groups: GroupSummary[];
  activeGroup: GroupSummary | null;
  activeGroupId: string | null;
  setActiveGroupId: (groupId: string) => void;
  refreshGroups: () => Promise<void>;
  refreshAll: () => Promise<void>;
  setProfileState: (profile: Profile) => void;
};

const AppContext = createContext<AppContextValue | null>(null);

const ACTIVE_GROUP_KEY = "five-years-diary:active-group";

export function AppProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [groups, setGroups] = useState<GroupSummary[]>([]);
  const [activeGroupId, setActiveGroupIdState] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const supabase = getSupabaseClient();

  const setActiveGroupId = useCallback((groupId: string) => {
    localStorage.setItem(ACTIVE_GROUP_KEY, groupId);
    setActiveGroupIdState(groupId);
  }, []);

  const loadGroups = useCallback(
    async (userId: string) => {
      const nextGroups = await fetchGroups(userId);
      setGroups(nextGroups);

      const savedGroupId = localStorage.getItem(ACTIVE_GROUP_KEY);
      const nextActiveGroup =
        nextGroups.find((group) => group.id === activeGroupId) ||
        nextGroups.find((group) => group.id === savedGroupId) ||
        nextGroups[0] ||
        null;

      setActiveGroupIdState(nextActiveGroup?.id ?? null);
      if (nextActiveGroup) {
        localStorage.setItem(ACTIVE_GROUP_KEY, nextActiveGroup.id);
      } else {
        localStorage.removeItem(ACTIVE_GROUP_KEY);
      }
    },
    [activeGroupId]
  );

  const refreshAll = useCallback(async () => {
    if (!supabase) {
      setLoading(false);
      return;
    }

    setLoading(true);
    const {
      data: { session: currentSession }
    } = await supabase.auth.getSession();

    if (!currentSession) {
      setSession(null);
      setLoading(false);
      router.replace(`/auth?next=${encodeURIComponent(pathname)}`);
      return;
    }

    setSession(currentSession);
    let currentProfile = await fetchProfile(currentSession.user.id);
    if (!currentProfile) {
      await ensureProfile(currentSession.user);
      currentProfile = await fetchProfile(currentSession.user.id);
    }

    setProfile(currentProfile);
    await loadGroups(currentSession.user.id);
    setLoading(false);
  }, [loadGroups, pathname, router, supabase]);

  const refreshGroups = useCallback(async () => {
    if (!session) {
      return;
    }
    await loadGroups(session.user.id);
  }, [loadGroups, session]);

  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      return;
    }

    void refreshAll();
    const {
      data: { subscription }
    } = supabase.auth.onAuthStateChange(() => {
      void refreshAll();
    });

    return () => subscription.unsubscribe();
  }, [refreshAll, supabase]);

  const activeGroup = useMemo(
    () => groups.find((group) => group.id === activeGroupId) ?? null,
    [activeGroupId, groups]
  );

  const value = useMemo(() => {
    if (!session || !profile) {
      return null;
    }

    return {
      session,
      user: session.user,
      profile,
      groups,
      activeGroup,
      activeGroupId,
      setActiveGroupId,
      refreshGroups,
      refreshAll,
      setProfileState: setProfile
    };
  }, [
    activeGroup,
    activeGroupId,
    groups,
    profile,
    refreshAll,
    refreshGroups,
    session,
    setActiveGroupId
  ]);

  if (!supabase) {
    return <SetupRequired />;
  }

  if (loading || !value) {
    return <LoadingScreen />;
  }

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error("useApp must be used within AppProvider");
  }
  return context;
}
