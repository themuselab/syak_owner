import { useState } from 'react';
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft } from 'lucide-react';
import { useAuth } from '@/app/auth';
import { api } from '@/lib/api';
import { openInquiryForm } from '@/lib/inquiry';
import { PartnerAuthPage } from '@/components/layout/PartnerPage';
import { CODE_LENGTH, CodeInput } from '@/components/CodeInput';
import { Spinner } from '@/components/ui/Spinner';
import { useShopLink } from '@/app/useShopLink';

export function LinkCode() {
  const nav = useNavigate();
  const [params] = useSearchParams();
  const { shopLinked, logout } = useAuth();
  const adding = shopLinked && params.has('add');
  const link = useShopLink();
  const profile = useQuery({ queryKey: ['profile'], queryFn: api.profile.get });

  if (link.linked) return (
    <PartnerAuthPage>
      <h1 className="text-lg font-extrabold">매장 연동이 끝났어요</h1>
      <section>
        <strong>{link.linked.name}</strong>
        {link.linked.address && <small>{link.linked.address}</small>}
      </section>
      <button type="button" className="primary" onClick={() => nav('/dashboard', { replace: true })}>매장 관리 시작하기</button>
    </PartnerAuthPage>
  );
  if (shopLinked && !adding) return <Navigate to="/dashboard" replace />;

  return (
    <PartnerAuthPage>
      <button type="button" onClick={() => adding ? nav('/dashboard') : void logout()} className="mb-5 flex items-center gap-1 text-xs hint">
        <ArrowLeft className="h-3.5 w-3.5" /> {adding ? '돌아가기' : '다른 계정으로'}
      </button>
      {profile.isLoading ? <Spinner className="mx-auto" />
        : profile.data && !profile.data.name ? <NameForm />
        : <CodeForm link={link} adding={adding} />}
    </PartnerAuthPage>
  );
}

/** 운영팀이 계정을 알아볼 수 있도록 연동 전에 이름을 받는다. */
function NameForm() {
  const qc = useQueryClient();
  const [name, setName] = useState('');
  const save = useMutation({
    mutationFn: () => api.profile.update({ name: name.trim() }),
    onSuccess: (profile) => qc.setQueryData(['profile'], profile),
  });
  return (
    <form onSubmit={(e) => { e.preventDefault(); if (name.trim() && !save.isPending) save.mutate(); }}>
      <h1 className="text-lg font-extrabold">사장님 이름을 알려주세요</h1>
      <div className="mt-1.5 text-sm hint">매장 연동을 확인할 때 사용해요.</div>
      <label>이름
        <input value={name} onChange={(e) => setName(e.target.value)} maxLength={30} autoComplete="name" autoFocus required />
      </label>
      {save.isError && <div role="alert" className="mt-3 text-xs font-medium help">저장하지 못했어요. 다시 시도해 주세요.</div>}
      <button className="primary flex justify-center disabled:opacity-50" disabled={!name.trim() || save.isPending}>
        {save.isPending ? <Spinner className="h-4 w-4" /> : '다음'}
      </button>
    </form>
  );
}

function CodeForm({ link, adding }: { link: ReturnType<typeof useShopLink>; adding: boolean }) {
  const nav = useNavigate();
  const { openShop } = useAuth();
  const { code, changeCode, submit, busy, locked, err } = link;
  const move = useMutation({
    mutationFn: openShop, retry: false,
    onSuccess: () => nav('/dashboard', { replace: true }),
  });
  return (
    <>
      <h1 className="text-lg font-extrabold">{adding ? '추가할 매장의 인증 코드를 입력해주세요' : '매장 인증 코드를 입력해주세요'}</h1>
      <div className="mt-1.5 text-sm hint">전달받은 {CODE_LENGTH}자리 코드를 입력하면 계정과 매장이 연동돼요.</div>

      <div className="mt-6">
        <CodeInput
          value={code}
          onChange={changeCode}
          onComplete={(v) => submit(v)}
          error={!!err}
          disabled={busy || locked}
        />
      </div>

      {err ? (
        <div role="alert" className="mt-3 text-center text-xs font-medium help">
          {move.isError ? '매장을 바꾸지 못했어요. 다시 시도해 주세요.' : err.message}
          {err.shopId
            ? <> <button type="button" onClick={() => move.mutate(err.shopId!)} disabled={move.isPending} className="underline">이 매장으로 이동</button></>
            : err.action && <> <button type="button" onClick={() => openInquiryForm('link_code_error')} className="underline">{err.action}</button></>}
        </div>
      ) : (
        <div className="mt-3 text-center text-xs hint">
          전달받은 코드가 없나요? <button type="button" onClick={() => openInquiryForm(adding ? 'add_shop' : 'link_code')} className="font-semibold help hover:underline">구글폼으로 문의하기</button>
        </div>
      )}

      {!adding && <button type="button" onClick={() => nav('/apply')} className="mt-5 w-full rounded-xl outline-action p-3">코드 없이 파트너샵 신청하기</button>}
      <button type="button" className="primary flex justify-center disabled:opacity-50" onClick={() => submit()} disabled={code.length !== CODE_LENGTH || code.includes(' ') || busy || locked}>
        {busy ? <Spinner className="h-4 w-4" /> : '연동하기'}
      </button>
    </>
  );
}
