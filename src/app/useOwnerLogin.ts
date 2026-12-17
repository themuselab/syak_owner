import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import { startLogin } from '@/lib/social';
import { useAuth } from '@/app/auth';
import { api, ApiError, providers, type Provider } from '@/lib/api';
import { redirectUriFor, consumeNaverState } from '@/lib/social';
import { track } from '@/lib/analytics';



/**
 * 소셜 로그인 콜백 — provider 인가 페이지에서 `/oauth/:provider?code=…` 로 복귀.
 * code를 백엔드(POST /owner/auth/:provider { code, redirect_uri })로 보내 세션(쿠키)을 받고,
 * 샵 연동 여부에 따라 /dashboard 또는 /link 로 이동.
 */
export function useOwnerLogin() {
  const login = useMutation({ mutationFn: startLogin, retry: false });
  useEffect(() => {
    // 외부 인증에서 뒤로 돌아오면 브라우저가 이전 페이지 상태를 복원할 수 있다.
    const reset = () => login.reset();
    window.addEventListener('pageshow', reset);
    return () => window.removeEventListener('pageshow', reset);
  }, [login.reset]);
  return login;
}

export function useOwnerCallback() {
  const nav = useNavigate();
  const { refresh } = useAuth();
  const { provider } = useParams<{ provider: string }>();
  const [params] = useSearchParams();
  const [err, setErr] = useState<string | null>(null);
  const ran = useRef(false);

  useEffect(() => {
    if (ran.current) return; // StrictMode 이중 실행/재렌더 방지 (code는 1회용)
    ran.current = true;
    const p = provider as Provider;
    const code = params.get('code');
    const state = params.get('state');
    const oauthErr = params.get('error');
    void (async () => {
      if (!providers.includes(p)) { setErr('지원하지 않는 로그인입니다'); return; }
      if (oauthErr || !code) { setErr('로그인이 취소되었어요'); return; }
      // 네이버: CSRF state 검증 (저장한 값과 콜백 state 일치)
      if (p === 'naver') {
        const saved = consumeNaverState();
        if (!state || state !== saved) { setErr('보안 검증에 실패했어요. 다시 시도해주세요.'); return; }
      }
      try {
        const res = await api.auth.socialCode(p, code, redirectUriFor(p), state ?? undefined);
        // 중복 방지: 이 effect는 ran ref로 1회만 실행되고, 인가 code는 1회용이라 재방문 시 백엔드가 거절 → 로그인 성공 1건당 정확히 1회.
        track(res.isNewOwner ? 'owner_signup' : 'owner_login', { owner_id: res.owner.id, method: p });
        await refresh();
        nav(res.shopLinked ? '/dashboard' : '/link', { replace: true });
      } catch (e) {
        setErr(e instanceof ApiError ? e.message : '로그인에 실패했어요. 다시 시도해주세요.');
      }
    })();
  }, [provider, params, refresh, nav]);

  return err;
}
