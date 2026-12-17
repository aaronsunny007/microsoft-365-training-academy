import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createContext, useCallback, useContext, useEffect, useMemo, type ReactNode } from "react";
import { ApiError, api } from "@/lib/api";
import type { Role, User } from "@/lib/types";

interface AuthValue { user: User | null; loading: boolean; login: (email: string, password: string) => Promise<User>; logout: () => Promise<void> }
const Ctx = createContext<AuthValue | null>(null);

export const homeFor = (role: Role) => (role === "admin" ? "/admin" : role === "trainer" ? "/trainer" : "/dashboard");

export function AuthProvider({ children }: { children: ReactNode }) {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ["me"], staleTime: 5 * 60_000, retry: false,
    queryFn: async () => { try { return await api.get<User>("/auth/me"); } catch (e) { if (e instanceof ApiError && e.status === 401) return null; throw e; } },
  });
  const login = useCallback(async (email: string, password: string) => {
    const u = await api.post<User>("/auth/login", { email, password });
    qc.removeQueries({ predicate: (q) => q.queryKey[0] !== "me" }); // keep the observed "me" query attached
    qc.setQueryData(["me"], u);
    return u;
  }, [qc]);
  const logout = useCallback(async () => {
    try { await api.post("/auth/logout"); } finally { qc.removeQueries({ predicate: (q) => q.queryKey[0] !== "me" }); qc.setQueryData(["me"], null); }
  }, [qc]);
  useEffect(() => {
    const expired = () => { qc.setQueryData(["me"], null); };
    window.addEventListener("auth:expired", expired);
    return () => window.removeEventListener("auth:expired", expired);
  }, [qc]);
  const value = useMemo(() => ({ user: data ?? null, loading: isLoading, login, logout }), [data, isLoading, login, logout]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth(): AuthValue {
  const v = useContext(Ctx);
  if (!v) throw new Error("useAuth must be used inside AuthProvider");
  return v;
}
