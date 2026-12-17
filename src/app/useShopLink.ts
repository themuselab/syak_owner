import { useEffect, useRef, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { CODE_LENGTH } from '@/components/CodeInput';
import { useAuth } from '@/app/auth';
import { api, ApiError } from '@/lib/api';
import { track } from '@/lib/analytics';

export function useShopLink() {
  const nav = useNavigate();
  const { me, refresh, logout } = useAuth();
  const [code, setCode] = useState('');


  // 이 제품에선 8자리 파트너 코드 = 매장 연동 그 자체 → verification_* 와 shop_connect_* 를 같은 시점에 함께 전송.
  // 중복 방지: started ref로 마운트(방문)당 1회. StrictMode의 effect 이중 실행에서도 ref는 유지되므로 1회.
  const started = useRef(false);
  useEffect(() => {
    if (started.current || !me || me.shopId) return; // 이미 연동된 계정이 /link에 들어온 경우는 제외
    started.current = true;
    track('verification_start', { owner_id: me.id });
    track('shop_connect_start', { owner_id: me.id });
  }, [me]);

  const link = useMutation({
    mutationFn: (value: string) => api.auth.linkByCode(value),
    retry: false,
    onSuccess: async ({ shopId }) => {
      const p = { owner_id: me?.id, shop_id: shopId };
      track('verification_complete', p);
      track('shop_connect_complete', p);
      await refresh();
      nav('/dashboard', { replace: true });
    },
  });
  const busy = link.isPending || link.isSuccess;
  const err = link.error instanceof ApiError ? link.error.message
    : link.error ? '코드 연동에 실패했어요. 다시 시도해주세요.' : null;

  function submit(value = code) {
    if (!busy && value.length === CODE_LENGTH && !value.includes(' ')) link.mutate(value);
  }

  function changeCode(value: string) {
    setCode(value);
    if (link.isError) link.reset();
  }

  async function otherAccount() {
    await logout();
    nav('/login', { replace: true });
  }

  return { code, changeCode, submit, busy, err, otherAccount };
}
