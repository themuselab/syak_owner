import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Check, ChevronDown, Plus } from 'lucide-react';
import { useAuth } from '@/app/auth';
import { api } from '@/lib/api';

/** 상단 매장명. 누르면 연동한 매장 목록과 매장 추가가 나온다. 매장이 한 곳이어도 보인다. */
export function ShopSwitcher() {
  const nav = useNavigate();
  const { me, openShop } = useAuth();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const { data, isError, refetch } = useQuery({ queryKey: ['owner-shops'], queryFn: api.shops.list });
  const move = useMutation({ mutationFn: openShop, retry: false });
  const current = data?.shops.find((shop) => shop.shopId === me?.shopId);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey); };
  }, [open]);

  return (
    <div ref={ref} className="relative min-w-0">
      <button type="button" aria-expanded={open} aria-label={`매장 선택, 현재 ${current?.name ?? '내 매장'}`}
        onClick={() => setOpen(!open)} className="flex min-h-11 max-w-full items-center gap-1 font-bold">
        <span className="truncate">{current?.name ?? '내 매장'}</span>
        <ChevronDown aria-hidden className={`h-4 w-4 shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div className="absolute left-0 top-12 z-50 w-[min(80vw,300px)] overflow-hidden rounded-2xl border border-line bg-white text-sm text-ink shadow-pop">
          {isError ? (
            <button type="button" onClick={() => void refetch()} className="w-full px-4 py-3 text-left">매장 목록을 불러오지 못했어요. 다시 시도</button>
          ) : (
            <ul className="max-h-[50vh] overflow-y-auto">
              {data?.shops.map((shop) => {
                const active = shop.shopId === me?.shopId;
                return (
                  <li key={shop.shopId}>
                    <button type="button" aria-current={active || undefined} disabled={move.isPending}
                      onClick={() => active ? setOpen(false) : move.mutate(shop.shopId)}
                      className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-zinc-50 disabled:opacity-50">
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-semibold">{shop.name}</span>
                        {shop.address && <span className="block truncate text-xs text-muted">{shop.address}</span>}
                      </span>
                      {active && <Check aria-hidden className="h-4 w-4 shrink-0 text-brand-600" />}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
          {move.isError && <div role="alert" className="px-4 py-2 text-xs text-brand-600">매장을 바꾸지 못했어요. 다시 시도해 주세요.</div>}
          <button type="button" onClick={() => nav('/link?add=1')}
            className="flex w-full items-center gap-2 border-t border-line px-4 py-3 text-left font-semibold hover:bg-zinc-50">
            <Plus aria-hidden className="h-4 w-4" /> 매장 추가
          </button>
        </div>
      )}
    </div>
  );
}
