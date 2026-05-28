import { createContext, useContext, useEffect, useState, useCallback, ReactNode } from "react";
import { Session, User } from "@supabase/supabase-js";
import { MASTER_ROLES } from "@/lib/roleHelpers";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";

type Profile = Tables<"profiles">;
type School = Tables<"schools">;

interface AuthContextType {
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  school: School | null;
  loading: boolean;
  mustChangePassword: boolean;
  clearMustChangePassword: () => void;
  signOut: () => Promise<void>;
  simulatedRole: string | null;
  setSimulatedRole: (role: string | null) => void;
  effectiveRole: string;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  session: null,
  user: null,
  profile: null,
  school: null,
  loading: true,
  mustChangePassword: false,
  clearMustChangePassword: () => {},
  signOut: async () => {},
  simulatedRole: null,
  setSimulatedRole: () => {},
  effectiveRole: "professor",
  refreshProfile: async () => {},
});

export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [school, setSchool] = useState<School | null>(null);
  const [loading, setLoading] = useState(true);
  const [mustChangePassword, setMustChangePassword] = useState(false);
  const [simulatedRole, setSimulatedRoleInternal] = useState<string | null>(null);

  const setSimulatedRole = useCallback((role: string | null) => {
    // Only master roles can simulate other roles
    if (role !== null && !MASTER_ROLES.includes(profile?.role || "")) {
      console.warn("Role simulation restricted to admin roles");
      return;
    }
    setSimulatedRoleInternal(role);
  }, [profile?.role]);

  const effectiveRole = simulatedRole || profile?.role || "professor";

  const fetchProfile = async (userId: string) => {
    const { data } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", userId)
      .single();

    if (data) {
      setProfile(data);
      if (data.school_id) {
        const { data: schoolData } = await supabase
          .from("schools")
          .select("*")
          .eq("id", data.school_id)
          .single();
        setSchool(schoolData);
      }
    }
  };

  const refreshProfile = async () => {
    if (user?.id) {
      await fetchProfile(user.id);
    }
  };

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (_event, session) => {
        if (session) {
          setSession(session);
          setUser(session.user);
          setMustChangePassword(!!session.user.user_metadata?.must_change_password);
          setTimeout(() => fetchProfile(session.user.id), 0);
        } else {
          const mockRole = sessionStorage.getItem("sig_mock_role");
          if (mockRole) {
            const mockUser = { id: `mock-${mockRole}-id`, email: `${mockRole}@sigescolar.com` } as any;
            setSession({ user: mockUser } as any);
            setUser(mockUser);
            setProfile({ 
              id: `mock-${mockRole}-id`, 
              role: mockRole, 
              full_name: `Usuário ${mockRole.toUpperCase()} (Mock)`,
              email: `${mockRole}@sigescolar.com`,
              first_login: false
            } as any);
            setLoading(false);
          } else {
            setSession(null);
            setUser(null);
            setProfile(null);
            setSchool(null);
            setLoading(false);
          }
        }
      }
    );

    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) {
        setSession(session);
        setUser(session.user);
        setMustChangePassword(!!session.user.user_metadata?.must_change_password);
        fetchProfile(session.user.id);
        setLoading(false);
      } else {
        const mockRole = sessionStorage.getItem("sig_mock_role");
        if (mockRole) {
          const mockUser = { id: `mock-${mockRole}-id`, email: `${mockRole}@sigescolar.com` } as any;
          setSession({ user: mockUser } as any);
          setUser(mockUser);
          setProfile({ 
            id: `mock-${mockRole}-id`, 
            role: mockRole, 
            full_name: `Usuário ${mockRole.toUpperCase()} (Mock)`,
            email: `${mockRole}@sigescolar.com`,
            first_login: false
          } as any);
        }
        setLoading(false);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const clearMustChangePassword = () => setMustChangePassword(false);

  const signOut = async () => {
    // Se for sessão mock, limpamos manualmente
    const isMock = sessionStorage.getItem("sig_mock_role") !== null;
    if (isMock) {
      sessionStorage.removeItem("sig_mock_role");
      setSession(null);
      setUser(null);
      setProfile(null);
      setSchool(null);
      setSimulatedRole(null);
      return;
    }

    await supabase.auth.signOut();
    setProfile(null);
    setSchool(null);
    setSimulatedRole(null);
    // Garantir que limpa o estado mesmo se o listener falhar
    setSession(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ session, user, profile, school, loading, mustChangePassword, clearMustChangePassword, signOut, simulatedRole, setSimulatedRole, effectiveRole, refreshProfile }}>
      {children}
    </AuthContext.Provider>
  );
}
