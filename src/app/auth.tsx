import { createContext, useContext, type ReactNode } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Navigate, useLocation } from 'react-router-dom';
import { api, memberMode, type OwnerMe } from '@/lib/api';
import { FullSpinner } from '@/components/ui/Spinner';

interface AuthState {
  me: OwnerMe | null;
  isAuthed: boolean;
  shopLinked: boolean;
  loading: boolean;
  refresh: () => Promise<void>;
  logout: () => Promise<void>;
}

const ownerKey = ['me'] as const;
const Ctx = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ownerKey,
    queryFn: async () => {
      const before = qc.getQueryData<OwnerMe | null>(ownerKey);
      const current = await api.auth.me().catch(() => null);
      if (
        before &&
        (before.id !== current?.id || before.shopId !== current?.shopId)
      ) {
        qc.removeQueries({ predicate: (q) => q.queryKey[0] !== ownerKey[0] });
        if (before.id !== current?.id && current) {
          location.replace('/dashboard');
          return null;
        }
      }
      if (!current && memberMode) {
        sessionStorage.removeItem('syak.owner.mode');
        location.replace('/login');
      }
      return current;
    }, // 401 → 미로그인(null)
    retry: false,
    staleTime: 0,
    refetchOnWindowFocus: 'always',
    refetchInterval: 30000,
  });

  const me = data ?? null;
  const value: AuthState = {
    me,
    isAuthed: !!me,
    shopLinked: !!me?.shopId,
    loading: isLoading,
    refresh: async () => {
      await qc.invalidateQueries({ queryKey: ownerKey });
    },
    logout: async () => {
      await api.auth.logout().catch(() => {});
      if (memberMode) {
        location.replace('/login');
        return;
      }
      qc.clear();
      qc.setQueryData(ownerKey, null);
      await qc.invalidateQueries();
    },
  };

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth(): AuthState {
  const v = useContext(Ctx);
  if (!v) throw new Error('useAuth must be used within AuthProvider');
  return v;
}

/** 로그인 필요 — 미로그인 시 /login. 샵 미연동인데 연동 필요한 화면이면 /link로. */
export function RequireAuth({
  children,
  needShop = false,
}: {
  children: ReactNode;
  needShop?: boolean;
}) {
  const { isAuthed, shopLinked, loading } = useAuth();
  const loc = useLocation();
  if (loading) return <FullSpinner />;
  if (!isAuthed)
    return <Navigate to="/login" replace state={{ from: loc.pathname }} />;
  if (needShop && !shopLinked) return <Navigate to="/link" replace />;
  return <>{children}</>;
}

/** 이미 로그인+연동된 사용자가 온보딩 페이지에 오면 대시보드로 */
export function RedirectIfReady({ children }: { children: ReactNode }) {
  const { isAuthed, shopLinked, loading } = useAuth();
  if (loading) return <FullSpinner />;
  if (isAuthed && shopLinked) return <Navigate to="/dashboard" replace />;
  return <>{children}</>;
}
