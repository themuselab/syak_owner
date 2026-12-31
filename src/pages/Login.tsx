import { PartnerAuthPage } from '@/components/layout/PartnerPage';
import { SocialLoginButtons } from '@/components/SocialLoginButtons';
import { openInquiryForm } from '@/lib/inquiry';

export function Login() {
  return (
    <PartnerAuthPage>
      <h1 className="text-2xl">사장님 로그인</h1>
      <div className="hint mt-2 text-sm">로그인하고 매장 사진과 빈자리를 관리하세요.</div>
      <SocialLoginButtons />
      <div className="hint mt-7 text-center text-sm">
        매장 인증 코드를 잃어버리셨나요?{' '}
        <button className="help font-semibold" onClick={() => openInquiryForm('login_lost_code')}>구글폼으로 문의하기</button>
      </div>
    </PartnerAuthPage>
  );
}
