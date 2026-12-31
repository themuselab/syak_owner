import { createContext, useContext, type ReactNode } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Navigate, useLocation } from 'react-router-dom';
import { api, ApiError, memberMode, setActiveShop, type OwnerMe } from '@/lib/api';
import { FullSpinner } from '@/components/ui/Spinner';

interface AuthState {
  me: OwnerMe | null;
  isAuthed: boolean;
  shopLinked: boolean;
  loading: boolean;
  refresh: () => Promise<void>;
  /** 다른 매장으로 전환하고 마지막으로 본 매장으로 저장한다. */
  openShop: (shopId: string) => Promise<void>;
  /** 서버에서 이미 전환된 매장(방금 연동한 매장)을 화면에 반영한다. */
  showShop: (shopId: string) => Promise<void>;
  logout: () => Promise<void>;
}

const ownerKey = ['me'] as const;
const Ctx = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const qc = useQueryClient();
  const { pathname } = useLocation();
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ownerKey,
    queryFn: async () => {
      const before = qc.getQueryData<OwnerMe | null>(ownerKey);
      const current = await api.auth.me().catch(error => {
        if (error instanceof ApiError && error.status === 401) return null;
        throw error;
      });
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
      setActiveShop(current?.shopId ?? null);
      return current;
    }, // 401 → 미로그인(null)
    retry: false,
    staleTime: 0,
    refetchOnWindowFocus: 'always',
    refetchInterval: 30000,
  });

  if (isError && data === undefined && pathname !== '/' && !pathname.startsWith('/oauth/')) {
    return <main className="partner flex min-h-screen flex-col items-center justify-center gap-4">
      <div role="alert">로그인 상태를 확인할 수 없어요.</div>
      <button type="button" className="underline" onClick={() => void refetch()}>다시 시도</button>
    </main>;
  }
  const me = data ?? null;
  // 이전 매장의 데이터를 지우고 화면을 새 매장으로 바꾼다. AppLayout은 매장이 바뀌면 새로 그린다.
  const showShop = async (shopId: string) => {
    await qc.cancelQueries();
    setActiveShop(shopId);
    qc.removeQueries({ predicate: (q) => q.queryKey[0] !== ownerKey[0] });
    qc.setQueryData<OwnerMe | null>(ownerKey, (prev) => prev && { ...prev, shopId });
  };
  const value: AuthState = {
    me,
    isAuthed: !!me,
    shopLinked: !!me?.shopId,
    loading: isLoading,
    showShop,
    openShop: async (shopId) => {
      await api.shops.select(shopId);
      await showShop(shopId);
    },
    refresh: async () => {
      // An anonymous lookup started before the OAuth callback may still be in flight.
      await qc.cancelQueries({ queryKey: ownerKey });
      await qc.invalidateQueries({ queryKey: ownerKey });
    },
    logout: async () => {
      try {
        await api.auth.logout();
      } catch (error) {
        if (!(error instanceof ApiError && error.status === 401)) {
          window.alert('로그아웃을 완료하지 못했어요. 연결을 확인하고 다시 시도해 주세요.');
          return;
        }
      }
      setActiveShop(null);
      qc.clear();
      location.replace('/login');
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
  if (isAuthed) return <Navigate to={shopLinked ? '/dashboard' : '/link'} replace />;
  return <>{children}</>;
}
