import { Link } from 'react-router-dom';
import { PartnerAuthPage } from '@/components/layout/PartnerPage';
import { Spinner } from '@/components/ui/Spinner';
import { useOwnerCallback } from '@/app/useOwnerLogin';

export function OAuthCallback() {
  const err = useOwnerCallback();
  return (
    <PartnerAuthPage>
      <div className="text-center" role="status">
        {err ? (
          <>
            <p>{err}</p>
            <Link className="help font-semibold" to="/login" replace>로그인으로 돌아가기</Link>
          </>
        ) : (
          <>
            <Spinner className="mx-auto" />
            <div className="mt-3 hint">로그인 중…</div>
          </>
        )}
      </div>
    </PartnerAuthPage>
  );
}
