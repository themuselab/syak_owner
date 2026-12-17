import { isProviderVisible } from '@/lib/social';
import { Apple, MessageCircle } from 'lucide-react';
import { useOwnerLogin } from '@/app/useOwnerLogin';
import { providers } from '@/lib/api';
import { Spinner } from '@/components/ui/Spinner';

const buttons = {
  kakao: { name: '카카오', icon: <MessageCircle className="h-4 w-4 fill-current" /> },
  naver: { name: '네이버', icon: <span aria-hidden>N</span> },
  apple: { name: 'Apple', icon: <Apple className="h-4 w-4" /> },
};

export function SocialLoginButtons() {
  const login = useOwnerLogin();
  const busy = login.isPending || login.isSuccess;
  return (
    <div className="mt-8 space-y-3">
      {providers.filter(isProviderVisible).map(provider => (
        <button key={provider} className="social" data-provider={provider}
          disabled={busy} onClick={() => login.mutate(provider)}>
          {busy && login.variables === provider ? <Spinner /> : buttons[provider].icon}
          {buttons[provider].name}로 계속하기
        </button>
      ))}
      {login.error && <p role="alert">{login.error.message || '로그인을 다시 시도해주세요.'}</p>}
    </div>
  );
}
