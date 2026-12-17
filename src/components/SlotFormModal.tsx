import { menus } from '@/pages/Manage';
import { useEffect, useRef, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Modal } from '@/components/ui/Modal';
import { Spinner } from '@/components/ui/Spinner';
import { api, ApiError, type OwnerSlot } from '@/lib/api';
import { cn, ymd, relativeDayLabel } from '@/lib/utils';
import { useAuth } from '@/app/auth';
import { track } from '@/lib/analytics';

const TIMES = Array.from({ length: 15 }, (_, i) => `${String(9 + i).padStart(2, '0')}:00`); // 09:00~23:00
const SERVICES = ['젤네일', '원컬러', '프렌치', '이달아트', '네일아트', '페디', '기타'];

interface Props {
  open: boolean;
  onClose: () => void;
  /** 있으면 수정 모드 */
  slot?: OwnerSlot | null;
}

export function SlotFormModal({ open, onClose, slot }: Props) {
  const qc = useQueryClient();
  const shop = useQuery({ queryKey: ['shop'], queryFn: api.shop.get, enabled: open });
  const prices = useQuery({queryKey:['prices'],queryFn:menus,enabled:open});
  const configured = shop.data?.serviceItems ?? [];
  const choices = configured.length ? configured : shop.data?.category === '헤어'
    ? ['커트','펌','염색','클리닉'] : shop.data?.category === '반영구'
    ? ['눈썹','아이라인','입술'] : shop.data?.category === '네일' ? SERVICES : [];
  const services = [...new Set([...(prices.data??[]).map(p=>p.name), ...choices, ...(slot?.serviceItems ?? []), '기타'])];
  const editing = !!slot;
  const { me } = useAuth();
  const shopId = slot?.shopId ?? me?.shopId ?? null;

  // slot_register_start — 신규 등록 모달이 열릴 때. 모달은 열릴 때마다 새로 마운트되므로(부모가 조건부 렌더)
  // 중복 방지: opened ref로 마운트(열림)당 1회. StrictMode effect 이중 실행에도 ref 유지. 수정 모드는 제외.
  const opened = useRef(false);
  useEffect(() => {
    if (opened.current || editing || !open) return;
    opened.current = true;
    track('slot_register_start', { shop_id: shopId });
  }, [editing, open, shopId]);

  const [date, setDate] = useState<string>(slot?.date ?? ymd(0));
  const [start, setStart] = useState<string>(slot?.startTime ?? '');
  const [end, setEnd] = useState<string | null>(slot?.endTime ?? null);
  const [items, setItems] = useState<string[]>(slot?.serviceItems ?? []);
  const [err, setErr] = useState<string | null>(null);

  const dayOptions = [0, 1, 2] as const;

  function pickTime(t: string) {
    // 시작 없거나 이미 범위 완성 → 시작 재설정
    if (!start || (start && end)) { setStart(t); setEnd(null); return; }
    if (t <= start) { setStart(t); setEnd(null); return; }
    setEnd(t);
  }
  function toggleItem(s: string) {
    setItems((cur) => cur.includes(s) ? cur.filter(x => x !== s) : [...cur, s]);
  }

  const [discountPct,setDiscount]=useState(slot?.discountPct??0);
  const servicePrice=items.length===1 ? prices.data?.find(p=>p.name===items[0])?.price ?? (items[0]===slot?.serviceItems[0]?slot?.servicePrice:null) ?? null : null;
  const valid = date && start && items.length > 0 && (!end||end>start) && Number.isInteger(discountPct) && discountPct>=0 && discountPct<=99 && (!discountPct||!!servicePrice);


  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ['dashboard'] });
    qc.invalidateQueries({ queryKey: ['slots'] });
    qc.invalidateQueries({ queryKey: ['owner-notifications'] });
  };

  const save = useMutation({
    mutationFn: async () => {
      if (editing) return api.slots.update(slot!.id, { date, startTime: start, endTime: end, serviceItems: items,servicePrice,discountPct });
      return api.slots.create({ date, startTime: start, endTime: end, serviceItems: items,servicePrice,discountPct, notify: true });
    },
    // 중복 방지: mutation onSuccess = 서버 성공 응답 1건당 1회(진행 중엔 버튼 disabled).
    onSuccess: (saved) => {
      if (editing) track('slot_register_edit', { shop_id: shopId, slot_id: slot!.id });
      else track('slot_register_complete', { shop_id: saved.shopId ?? shopId, slot_id: saved.id });
      invalidate(); onClose();
    },
    onError: (e) => setErr(e instanceof ApiError ? e.message : '저장에 실패했어요'),
  });

  const del = useMutation({
    mutationFn: () => api.slots.remove(slot!.id),
    // 중복 방지: DELETE 성공 응답 1건당 1회.
    onSuccess: () => {
      track('slot_register_delete', { shop_id: shopId, slot_id: slot!.id });
      invalidate(); onClose();
    },
    onError: (e) => setErr(e instanceof ApiError ? e.message : '삭제에 실패했어요'),
  });

  const busy = save.isPending || del.isPending;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editing ? '빈자리 수정' : '빈자리 등록'}
      footer={
        <div className="flex items-center gap-2">
          {editing && (
            <button className="btn-ghost !px-3 text-brand-600" onClick={() => del.mutate()} disabled={busy} aria-label="삭제">
              <Trash2 className="h-4 w-4" />
            </button>
          )}
          <button className="btn-ghost flex-1" onClick={onClose} disabled={busy}>취소</button>
          <button className="btn-primary flex-1" onClick={() => { setErr(null); save.mutate(); }} disabled={!valid || busy}>
            {busy ? <Spinner className="h-4 w-4" /> : editing ? '수정' : '등록하고 알림 보내기'}
          </button>
        </div>
      }
    >
      <div className="space-y-5">
        {/* 날짜 */}
        <div>
          <label className="field-label">날짜 <span className="text-brand-500">*</span></label>
          <div className="grid grid-cols-3 gap-2">
            {dayOptions.map((off) => {
              const d = ymd(off);
              return (
                <button key={off} type="button" onClick={() => setDate(d)}
                  className={cn('rounded-xl border py-2.5 text-center transition-colors',
                    date === d ? 'border-brand-500 bg-brand-50' : 'border-line bg-white hover:border-brand-300')}>
                  <div className={cn('text-sm font-semibold', date === d ? 'text-brand-600' : 'text-ink')}>{relativeDayLabel(off)}</div>
                  <div className="text-xs text-faint">{d.slice(5).replace('-', '/')}</div>
                </button>
              );
            })}
          </div>
        </div>

        {/* 시간대 */}
        <div>
          <label className="field-label">빈 시간대 <span className="text-brand-500">*</span></label>
          <div className="mb-2 grid grid-cols-2 gap-2">
            <div className="rounded-xl border border-line bg-zinc-50 px-3 py-2 text-sm">
              <span className="text-faint">시작</span> <span className="font-semibold text-ink">{start || '—'}</span>
            </div>
            <div className="rounded-xl border border-line bg-zinc-50 px-3 py-2 text-sm">
              <span className="text-faint">종료</span> <span className="font-semibold text-ink">{end || '—'}</span>
            </div>
          </div>
          <div className="grid grid-cols-5 gap-1.5">
            {TIMES.map((t) => {
              const inRange = start && end && t >= start && t <= end;
              const isEdge = t === start || t === end;
              return (
                <button key={t} type="button" onClick={() => pickTime(t)}
                  className={cn('rounded-lg border py-1.5 text-xs transition-colors',
                    isEdge ? 'border-brand-500 bg-brand-500 text-white font-semibold'
                    : inRange ? 'border-brand-200 bg-brand-50 text-brand-600'
                    : 'border-line bg-white text-muted hover:border-brand-300')}>
                  {t}
                </button>
              );
            })}
          </div>
        </div>

        {/* 시술 항목 */}
        <div>
          <label className="field-label">시술 항목 <span className="text-brand-500">*</span></label>
          <div className="flex flex-wrap gap-2">
            {services.map((s) => (
              <button key={s} type="button" className={cn('chip', items.includes(s) && 'on')} onClick={() => toggleItem(s)}>
                {s}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="field-label">핫딜 할인율 (%) · 0이면 일반 빈자리
            <input type="number" min={0} max={99} value={discountPct||''} placeholder="0" onChange={e=>setDiscount(Number(e.target.value))} className="mt-2 w-full rounded-xl border bg-transparent p-3"/>
          </label>
          {servicePrice?<div className="mt-2 font-semibold">{servicePrice.toLocaleString()}원 → {Math.round(servicePrice*(100-discountPct)/100).toLocaleString()}원</div>:<div className="mt-2 text-xs">할인은 가격을 등록한 시술 한 개를 선택하면 적용할 수 있어요.</div>}
          {discountPct>0&&<div className="mt-2 text-xs">해당 날짜에 시작 시간 전까지 파트너샵의 공개 사진과 함께 표시돼요. 네이버 예약 가격도 확인해 주세요.</div>}
        </div>
        {err && <p className="text-sm text-brand-600">{err}</p>}
      </div>
    </Modal>
  );
}
