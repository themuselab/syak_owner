import { consumerProviders, type ConsumerProvider } from '@/shared/consumer/socialProviders';
if (location.pathname === '/dashboard' && new URLSearchParams(location.search).get('mode')==='member') {
  sessionStorage.setItem('syak.owner.mode','member');
  history.replaceState(history.state,'',location.pathname);
}
export const memberMode=sessionStorage.getItem('syak.owner.mode')==='member';
const BASE = memberMode ? 'https://api.themuselab.kr/api/v1' : '/api/v1';
let refreshing: Promise<boolean> | undefined;
// 이 탭이 보고 있는 매장. 다른 탭에서 매장을 바꿔도 이 탭의 요청은 화면에 보이는 매장으로 간다.
let activeShop: string | null = null;
export function setActiveShop(shopId: string | null) { activeShop = shopId; }


export class ApiError extends Error {
  constructor(public status: number, public code: string, message: string, public details?: unknown) {
    super(message);
  }
}

export async function request<T>(path: string, init?: RequestInit,retry=true): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    ...init,
    credentials: 'include', // 인증은 HttpOnly 쿠키(syak_owner_*)
    headers: { 'Content-Type': 'application/json', ...(memberMode?{'X-Syak-Member':'1'}:{}), ...(activeShop?{'X-Syak-Shop':activeShop}:{}), ...init?.headers },
  });
  // OAuth authorization codes are single-use. Only retry protected requests.
  if (res.status === 401 && retry && path.startsWith('/owner/') &&
      !path.startsWith('/owner/auth/token') && !providers.some(id => path === `/owner/auth/${id}`)) {
    refreshing ??= fetch(BASE + (memberMode ? '/auth/token/refresh' : '/owner/auth/token/refresh'), {
      credentials: 'include', method: 'POST',
    }).then(response => {
      if (!response.ok && ![401, 403].includes(response.status)) {
        throw new ApiError(response.status, 'REFRESH_UNAVAILABLE', '로그인 상태를 확인할 수 없어요.');
      }
      return response.ok;
    }).finally(() => { refreshing = undefined; });
    if (await refreshing) return request(path, init, false);
  }
  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { code?: string; message?: string; details?: unknown };
    throw new ApiError(res.status, body.code ?? 'UNKNOWN', body.message ?? '오류가 발생했습니다', body.details);
  }
  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

export const providers = consumerProviders.map(provider => provider.id);
export type Provider = ConsumerProvider;

export const api = {
  auth: {
    social: (provider: Provider, accessToken: string) =>
      request<LoginRes>(`/owner/auth/${provider}`, {
        method: 'POST', body: JSON.stringify({ access_token: accessToken }),
      }),
    // 웹 authorize 콜백: 인가 code(+redirect_uri, 네이버는 state)를 백엔드가 access_token으로 교환.
    socialCode: (provider: Provider, code: string, redirectUri: string, state?: string) =>
      request<LoginRes>(`/owner/auth/${provider}`, {
        method: 'POST',
        body: JSON.stringify({ code, redirect_uri: redirectUri, ...(state ? { state } : {}) }),
      }),
    me: () => memberMode ? request<OwnerMe>('/owner/auth/member',{method:'POST'}) : request<OwnerMe>('/owner/auth/me'),
    logout: () => memberMode ? Promise.resolve(sessionStorage.removeItem('syak.owner.mode')) : request<void>('/owner/auth/sign-out', { method: 'POST' }),
    linkByCode: (code: string) =>
      request<LinkedShop>('/owner/auth/code', {
        method: 'POST', body: JSON.stringify({ code: code.trim().toUpperCase() }),
      }),
  },

  inquiry: {
    submit: (input: InquiryInput) =>
      request<{ ok: true }>('/inquiries', { method: 'POST', body: JSON.stringify(input) }),
  },

  shops: {
    list: () => request<{ shops: OwnerShop[]; currentShopId: string | null }>('/owner/shops'),
    select: (shopId: string) =>
      request<{ shopId: string }>(`/owner/shops/${encodeURIComponent(shopId)}/select`, { method: 'POST' }),
  },

  dashboard: {
    get: async () => {
      const result = await request<DashboardRes>('/owner/dashboard');
      if (!result?.today || !result.week || !Array.isArray(result.views?.daily) ||
          !Array.isArray(result.favorites?.recent) || !Array.isArray(result.recent)) {
        throw new Error('매장 리포트 일부가 누락됐어요.');
      }
      return result;
    },
  },

  slots: {
    list: async () => {
      const result = await request<{ slots: OwnerSlot[] }>('/owner/slots');
      if (!Array.isArray(result?.slots)) throw new Error('빈자리 내역을 확인할 수 없어요.');
      return result;
    },
    create: (input: CreateSlotInput) =>
      request<OwnerSlot>('/owner/slots', { method: 'POST', body: JSON.stringify(input) }),
    update: (slotId: number, patch: UpdateSlotInput) =>
      request<OwnerSlot>(`/owner/slots/${slotId}`, { method: 'PATCH', body: JSON.stringify(patch) }),
    remove: (slotId: number) =>
      request<void>(`/owner/slots/${slotId}`, { method: 'DELETE' }),
    reserve: (slotId: number, input: { amount?: number | null; customer?: string | null }) =>
      request<OwnerSlot>(`/owner/slots/${slotId}/reserve`, { method: 'POST', body: JSON.stringify(input) }),
  },

  notifications: {
    list: () => request<{ notifications: OwnerNotif[]; unread: number }>('/owner/notifications'),
    markRead: (id: string) =>
      request<void>(`/owner/notifications/${id}/read`, { method: 'PATCH' }),
  },

  profile: {
    get: () => request<OwnerProfile>('/owner/profile'),
    update: (patch: Partial<Pick<OwnerProfile, 'name' | 'phone' | 'email'>>) =>
      request<OwnerProfile>('/owner/profile', { method: 'PATCH', body: JSON.stringify(patch) }),
  },

  shop: {
    get: () => request<ShopInfo>('/owner/shop'),
    update: (patch: Partial<Pick<ShopInfo, 'name' | 'address' | 'serviceItems'>>) =>
      request<ShopInfo>('/owner/shop', { method: 'PATCH', body: JSON.stringify(patch) }),
  },
};

// ── Types ────────────────────────────────────────────────────────
export interface OwnerMe { id: string; shopId: string | null; }
export interface LinkedShop { shopId: string; name: string; address: string | null; }
export interface OwnerShop extends LinkedShop { imageUrl: string | null; }
export interface LoginRes {
  owner: { id: string; nickname: string | null; shopId: string | null };
  shopLinked: boolean;
  isNewOwner: boolean;
}
export interface InquiryInput {
  shopName: string; contact: string; gu: string; category: string; note?: string;
}

export type SlotStatus = 'waiting' | 'notified' | 'reserved' | 'expired';
export interface OwnerSlot {
  servicePrice?:number|null; discountPct?:number;
  id: number;
  shopId: string;
  date: string;
  startTime: string;
  endTime: string | null;
  serviceItems: string[];
  status: SlotStatus;
  recipientCount: number;
  reservedAmount: number | null;
  reservedCustomer: string | null;
  source: 'owner';
  ownerId: string;
  createdAt: string;
}
export interface CreateSlotInput {
  servicePrice?:number|null; discountPct?:number;
  date: string; startTime: string; endTime?: string | null; serviceItems?: string[]; notify?: boolean;
}
export interface UpdateSlotInput {
  servicePrice?:number|null; discountPct?:number;
  date?: string; startTime?: string; endTime?: string | null; serviceItems?: string[];
}

export interface FavoriteCustomer { id: string; nickname: string | null; profileImage: string | null; }
export interface DashboardRes {
  shopCategory: string | null;
  today: { registered: number; notificationsSent: number };
  week: { reservedCount: number; reservedDelta: number; recoveredRevenue: number };
  views: { total: number; today: number; deltaVsPrev: number; daily: { date: string; value: number }[] };
  favorites: { count: number; deltaWeek: number; recent: FavoriteCustomer[] };
  recent: OwnerSlot[];
}

export type OwnerNotifKind = 'dispatched' | 'reserved' | 'expired';
export interface OwnerNotif {
  id: string; shopId: string; shopName: string | null; kind: OwnerNotifKind; title: string; body: string;
  readAt: string | null; createdAt: string;
}

export interface OwnerProfile {
  id: string; name: string | null; phone: string | null; email: string | null;
  nickname: string | null; profileImage: string | null;
}
export interface ShopInfo {
  shopId: string; name: string; address: string; category: string | null; serviceItems: string[];
}
