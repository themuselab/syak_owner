import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '@/app/auth';
import { ArrowLeft } from 'lucide-react';
import { openInquiryForm } from '@/lib/inquiry';
import { PartnerAuthPage } from '@/components/layout/PartnerPage';
import { CODE_LENGTH, CodeInput } from '@/components/CodeInput';
import { Spinner } from '@/components/ui/Spinner';
import { useShopLink } from '@/app/useShopLink';

export function LinkCode() {
  const nav = useNavigate();
  const { shopLinked } = useAuth();
  const { code, changeCode, submit, busy, locked, err, otherAccount } = useShopLink();

  if (shopLinked) return <Navigate to="/dashboard" replace />;

  return (
    <PartnerAuthPage>
      <button onClick={otherAccount} className="mb-5 flex items-center gap-1 text-xs hint">
        <ArrowLeft className="h-3.5 w-3.5" /> 다른 계정으로
      </button>

      <h1 className="text-lg font-extrabold">매장 인증 코드를 입력해주세요</h1>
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
          {err.message}
          {err.action && <> <button type="button" onClick={() => openInquiryForm('link_code_error')} className="underline">{err.action}</button></>}
        </div>
      ) : (
        <div className="mt-3 text-center text-xs hint">
          전달받은 코드가 없나요? <button onClick={() => openInquiryForm('link_code')} className="font-semibold help hover:underline">구글폼으로 문의하기</button>
        </div>
      )}

      <button type="button" onClick={() => nav('/apply')} className="mt-5 w-full rounded-xl outline-action p-3">코드 없이 파트너샵 신청하기</button>
      <button className="primary flex justify-center disabled:opacity-50" onClick={() => submit()} disabled={code.length !== CODE_LENGTH || code.includes(' ') || busy || locked}>
        {busy ? <Spinner className="h-4 w-4" /> : '연동하기'}
      </button>
    </PartnerAuthPage>
  );
}
